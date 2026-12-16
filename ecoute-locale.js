/* Solution locale pour les navigateurs sans reconnaissance native utilisable.
   Le modèle français et le moteur WebAssembly restent sur le site. */
(() => {
  let loading;
  async function loadModel() {
    if (!window.Vosk) {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.onload = resolve;
        script.onerror = reject;
        script.src = 'assets/vosk/vosk.js';
        document.head.appendChild(script);
      });
    }
    const url = new URL('assets/vosk/fr.tar.gz', document.baseURI);
    return window.Vosk.createModel(url.href, -1);
  }

  class LocalRecognition {
    static get supported() {
      return location.protocol !== 'file:' && !!(navigator.mediaDevices?.getUserMedia &&
        window.AudioContext && window.AudioWorkletNode && window.WebAssembly);
    }

    async start() {
      this.closed = false;
      this.results = [];
      try {
        loading ??= loadModel().catch(error => {
          loading = null;
          throw error;
        });
        const model = await loading;
        if (this.closed) return;
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
        });
        if (this.closed) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        this.stream = stream;
        stream.getAudioTracks()[0].onended = () => this.fail('audio-capture');
        const context = this.context = new AudioContext({ sampleRate: 16000 });
        await context.audioWorklet.addModule('capture.js');
        if (this.closed) return;
        await context.resume();
        if (this.closed) return;
        const decoder = this.decoder = new model.KaldiRecognizer(context.sampleRate);
        decoder.on('error', () => this.fail('local'));
        decoder.on('partialresult', ({ result }) => this.report(result.partial, false));
        decoder.on('result', ({ result }) => this.report(result.text, true));
        const source = context.createMediaStreamSource(stream);
        const capture = this.capture = new AudioWorkletNode(context, 'capture-parole');
        capture.port.onmessage = ({ data }) => {
          if (!this.closed) decoder.acceptWaveformFloat(data, context.sampleRate);
        };
        source.connect(capture).connect(context.destination);
        this.onstart?.();
      } catch (error) {
        this.fail(error?.name === 'NotAllowedError' ? 'not-allowed' : 'local');
      }
    }

    report(text, isFinal) {
      if (this.closed || !text || (!isFinal && text === this.draft)) return;
      this.draft = isFinal ? '' : text;
      const phrase = Object.assign([{ transcript: text }], { isFinal });
      const results = [...this.results, phrase];
      if (isFinal) this.results = results;
      this.onresult?.({ results });
    }

    fail(error) {
      if (!this.closed) this.onerror?.({ error });
    }

    abort() {
      this.closed = true;
      this.stream?.getTracks().forEach(track => track.stop());
      this.capture?.port.close();
      this.capture?.disconnect();
      this.context?.close().catch(() => {});
      this.decoder?.remove();
    }
  }

  window.BaristuLocalRecognition = LocalRecognition;
})();
