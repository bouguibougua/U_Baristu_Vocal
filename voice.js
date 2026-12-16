// Les fichiers de Petru sont servis avec le site. Une réplique nouvelle ou
// inaccessible peut toujours être lue par la synthèse française du navigateur.
(() => {
  const localVoice = 'petru';
  const preference = 'baristu.voice';
  const synth = window.speechSynthesis;
  const clips = window.BaristuClips || {};

  function pronounce(text) {
    return text.replace(/Bonghjornu/gi, 'Bondiornou')
      .replace(/Aò/g, 'Ah oh').replace(/Eccu/g, 'Èccou')
      .replace(/Perfettu/g, 'Pèrfèttou').replace(/nunda/g, 'nounda')
      .replace(/prestu/g, 'préstou')
      .replace(/\b(\d+),(\d\d) (?:euros|€)/g, (_, euros, cents) => {
        const amount = euros === '1' ? 'un euro' : euros + ' euros';
        return cents === '00' ? amount : amount + ' et ' + Number(cents) + (cents === '01' ? ' centime' : ' centimes');
      });
  }

  class BaristuVoice {
    constructor(select, notice) {
      this.select = select;
      this.notice = notice;
      this.player = new Audio();
      this.selected = localVoice;
      try { this.selected = localStorage.getItem(preference) || localVoice; } catch {}
      this.updateVoices();
      synth?.addEventListener('voiceschanged', () => this.updateVoices());
      select.addEventListener('change', () => {
        this.selected = select.value;
        try { localStorage.setItem(preference, this.selected); } catch {}
      });
    }

    updateVoices() {
      this.voices = (synth?.getVoices() || []).filter(v => /^fr\b/i.test(v.lang));
      this.select.replaceChildren(new Option('Petru · Accent corse simulé', localVoice));
      if (synth) this.select.add(new Option('Français · Navigateur', 'system'));
      for (const voice of this.voices) {
        this.select.add(new Option(voice.name, voice.voiceURI));
      }
      this.select.value = this.selected;
      if (!this.select.value) this.select.value = localVoice;
    }

    // Un seul lecteur est utilisé pour toute la file, y compris sur mobile.
    play(text, done, parts) {
      const petru = this.select.value === localVoice;
      const effect = 'Bip de validation';
      if (parts?.[0] === effect && !petru) return this.play(effect, () => this.play(text, done));
      if (petru && parts?.every(part => Object.hasOwn(clips, part))) {
        let index = 0;
        const nextPart = () => index === parts.length ? done() : this.play(parts[index++], nextPart);
        nextPart();
        return;
      }

      const clip = clips[text];
      if (text === effect && !clip) return done();
      if (text !== effect && (!petru || !clip)) return this.speak(text, done, petru);

      const player = this.player;
      let timer;
      const release = () => {
        clearTimeout(timer);
        player.onended = player.onerror = player.onplaying = null;
        this.cancel = null;
        player.pause();
      };
      const failed = () => {
        // Une ancienne promesse play() peut être rejetée après un arrêt.
        if (this.cancel !== release) return;
        release();
        if (text === effect) done();
        else this.speak(text, done, true);
      };
      this.cancel = release;
      player.onended = () => { release(); done(); };
      player.onerror = failed;
      timer = setTimeout(failed, 4000);
      player.onplaying = () => {
        clearTimeout(timer);
        timer = setTimeout(failed, 20000);
      };
      player.src = 'audio/' + clip + '.mp3';
      player.play().catch(failed);
    }

    speak(text, done, fallback) {
      const unavailable = () => {
        this.notice('Son indisponible. Les réponses restent affichées.');
        done();
      };
      if (!synth || !window.SpeechSynthesisUtterance) return unavailable();
      if (fallback) this.notice('Extrait indisponible. Voix française du navigateur en relais.');
      const utterance = new SpeechSynthesisUtterance(pronounce(text));
      const selected = this.voices.find(v => v.voiceURI === this.select.value);
      const voice = selected || this.voices.find(v => v.lang.toLowerCase() === 'fr-fr');
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang || 'fr-FR';
      utterance.rate = 0.97;
      const release = () => {
        clearTimeout(timer);
        utterance.onend = utterance.onerror = null;
        this.cancel = null;
      };
      const timer = setTimeout(() => { this.stop(); unavailable(); }, 20000);
      this.cancel = () => { release(); synth.cancel(); };
      utterance.onend = () => { release(); done(); };
      utterance.onerror = () => { release(); unavailable(); };
      try { synth.speak(utterance); } catch { release(); unavailable(); }
    }

    stop() {
      this.cancel?.();
    }
  }

  window.BaristuVoice = BaristuVoice;
})();
