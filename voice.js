/* Petru est la seule voix du distributeur. Chaque réplique est un ou plusieurs
   extraits locaux de la même voix, y compris les commandes de deux boissons. */
(() => {
  const clips = window.BaristuClips || {};

  class BaristuVoice {
    constructor(notice) {
      this.notice = notice;
      this.player = new Audio();
      this.recent = [];
    }

    // Le navigateur peut livrer le texte d’un écho après la fin du MP3.
    audibleLines() {
      this.recent = this.recent.filter(clip => clip.until > performance.now());
      return this.recent.map(clip => clip.text);
    }

    duck(quiet) {
      this.player.volume = quiet ? 0.2 : 1;
    }

    play(text, done, parts) {
      this.stop();
      const lines = parts?.length ? parts : [text];
      const player = this.player;
      let index = 0;
      const next = (retry = false) => {
        if (index >= lines.length) return done();
        const clip = clips[lines[index]];
        if (!clip) {
          this.notice('Cette réplique de Petru est disponible en sous-titres uniquement.');
          return done();
        }

        let timer, audible;
        const release = () => {
          clearTimeout(timer);
          if (audible) audible.until = performance.now() + 1000;
          player.onended = player.onerror = player.onplaying = null;
          this.cancel = null;
          player.pause();
          this.duck(false);
        };
        const failed = (error) => {
          // Un rejet de play() peut arriver après un départ ou un changement de piste.
          if (this.cancel !== release) return;
          release();
          if (error?.name === 'NotAllowedError') {
            this.notice('Le navigateur bloque le son. Autorise-le, puis dis « Répète ».');
          } else if (!retry) {
            next(true);
            return;
          } else {
            this.notice('Son de Petru indisponible. Sa réponse reste affichée.');
          }
          done();
        };
        this.cancel = release;
        player.onended = () => {
          if (this.cancel !== release) return;
          release();
          index++;
          next();
        };
        player.onerror = failed;
        timer = setTimeout(failed, 5000);
        player.onplaying = () => {
          clearTimeout(timer);
          if (!audible && lines[index] !== 'Signal d’écoute') {
            this.audibleLines();
            audible = { text: lines[index], until: Infinity };
            this.recent.push(audible);
          }
          timer = setTimeout(failed, 20000);
        };
        player.src = 'audio/' + clip + '.mp3';
        try {
          player.play().catch(failed);
        } catch (error) {
          failed(error);
        }
      };
      next();
    }

    stop() {
      this.cancel?.();
    }
  }

  window.BaristuVoice = BaristuVoice;
})();
