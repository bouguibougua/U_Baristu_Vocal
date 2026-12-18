/* Le petit bar derrière la façade. Sons générés localement, même en file://. */
(() => {
  const tau = 2 * Math.PI;
  const rand = () => Math.random() * 2 - 1;

  // Résonances d'objets frappés. Chaque mode s'éteint à son propre rythme.
  function sounds(context) {
    const rate = context.sampleRate;
    function buffer(seconds) {
      return context.createBuffer(1, Math.ceil(seconds * rate), rate);
    }
    function add(b, start, duration, signal) {
      const data = b.getChannelData(0);
      const offset = Math.round(start * rate);
      const n = Math.min(data.length - offset, Math.ceil(duration * rate));
      for (let i = 0; i < n; i++) data[offset + i] += signal(i / rate, i / n);
    }
    function strike(b, start, pitch, volume, modes) {
      for (const [ratio, level, decay] of modes) {
        const frequency = tau * pitch * ratio;
        add(b, start, 7 * decay, t => volume * level * Math.sin(frequency * t) * Math.exp(-t / decay));
      }
      add(b, start, 0.012, (t, u) => volume * rand() * (1 - u) ** 4);
    }
    const porcelain = [[1, 0.8, 0.045], [1.73, 0.55, 0.07], [2.91, 0.25, 0.026], [4.1, 0.1, 0.02]];
    const glass = [[1, 0.7, 0.16], [1.004, 0.45, 0.19], [2.68, 0.3, 0.08], [4.9, 0.15, 0.025]];
    function bubble(b, start, pitch, size, volume) {
      add(b, start, size, (t, u) => volume * Math.sin(tau * pitch * t * (1 + 0.32 * u)) *
        Math.min(t * 1800, 1) * Math.exp(-6 * u));
    }
    // Bruit de liquide, vapeur et ronronnement. Deux filtres à fréquences différentes.
    function texture(b, start, seconds, low, high, level, envelope) {
      let fast = 0, slow = 0;
      const a = 1 - Math.exp(-tau * high / rate), c = 1 - Math.exp(-tau * low / rate);
      add(b, start, seconds, (t, u) => {
        const noise = rand();
        fast += a * (noise - fast);
        slow += c * (noise - slow);
        return (fast - slow) * level * envelope(t, u);
      });
    }
    const fade = (t, u) => Math.min(1, u * 10, (1 - u) * 9);
    const bell = buffer(1.7);
    const brass = [[1, 0.63, 0.29], [1.006, 0.47, 0.32], [2.58, 0.38, 0.18],
      [3.86, 0.2, 0.1], [5.43, 0.13, 0.065], [7.05, 0.07, 0.022]];
    strike(bell, 0, 1190, 0.31, brass);
    strike(bell, 0.145, 1188, 0.17, brass);

    const saucer = buffer(0.65), spoon = buffer(0.6), glasses = buffer(1.5);
    strike(saucer, 0, 246, 0.38, porcelain);
    strike(saucer, 0.012, 1220, 0.23, porcelain);
    strike(saucer, 0.07, 1160, 0.12, porcelain);
    strike(spoon, 0, 1830, 0.26, porcelain);
    strike(spoon, 0.007, 3170, 0.13, porcelain);
    strike(glasses, 0, 1480, 0.28, glass);
    strike(glasses, 0.13, 1766, 0.18, glass);

    const sugar = buffer(0.35);
    // Une pincée de grains, l'impact du morceau puis les petites bulles.
    texture(sugar, 0, 0.056, 1200, 9000, 0.23, fade);
    bubble(sugar, 0.052, 360, 0.115, 0.58);
    bubble(sugar, 0.06, 725, 0.083, 0.31);
    texture(sugar, 0.05, 0.09, 450, 4900, 0.51, (t, u) => (1 - u) ** 3);
    for (let i = 0; i < 10; i++) bubble(sugar, 0.074 + i * 0.009, 1320 + rand() * 760, 0.033, 0.082);

    const pour = buffer(4.4);
    texture(pour, 0, 4.4, 420, 4700, 0.19, (t, u) => fade(t, u) * (0.85 + 0.15 * Math.sin(22 * t)));
    for (let i = 0; i < 850; i++) {
      const u = Math.random();
      bubble(pour, u * 4.32, (450 + 490 * u) * (1 + rand() * 0.64), 0.045,
        (0.052 + rand() * 0.034) * fade(0, u));
    }
    const steam = buffer(1.5);
    texture(steam, 0, 1.5, 1200, 10200, 0.22, (t, u) => fade(t, u) * (0.8 + 0.2 * Math.sin(35 * t)));
    const grinder = buffer(1.04);
    texture(grinder, 0, 1, 170, 2700, 0.45, fade);
    add(grinder, 0, 1, (t, u) => 0.115 * fade(t, u) * Math.sin(tau * (254 * t - 21 * t * t + 0.1 * Math.sin(87 * t))));
    for (let i = 0; i < 70; i++) strike(grinder, Math.random() * 0.83, 640 + 410 * rand(), 0.055, porcelain);

    const room = buffer(5);
    texture(room, 0, 5, 68, 790, 0.75, (t, u) => Math.min(1, u * 60, (1 - u) * 60));
    add(room, 0, 5, t => 0.074 * Math.sin(tau * 100 * t + 0.3 * Math.sin(tau * 0.4 * t)) +
      0.043 * Math.sin(tau * 149.8 * t));
    return { bell, room, glasses, saucer, spoon, sugar, pour, steam, grinder };
  }

  // Les deux buses coulent ensemble. Les morceaux tombent l'un après l'autre.
  function preparation(orders) {
    const events = [];
    const put = (sound, time, volume, pan, rate = 1) => events.push({ sound, time, volume, pan, rate });
    const total = orders.reduce((sum, drink) => sum + drink.sugar, 0);
    // Garder les impacts après la voix si possible, avant la fin des six secondes.
    const first = Math.min(4.48, 5.18 - (total - 1) * 0.425);
    let count = 0;
    orders.forEach((drink, i) => {
      const pan = orders.length === 1 ? 0 : i ? 0.55 : -0.55;
      const end = drink.type === 'court' ? 4.34 : 5.46;
      put('saucer', 0.12 + i * 0.21, 0.44, pan);
      if (drink.family === 'cafe') put('grinder', 0.28 + i * 0.07, 0.34, pan, 1 + i * 0.08);
      if (drink.family === 'the') put('steam', 0.32, 0.32, pan);
      if (drink.family === 'chocolat') put('spoon', 0.65, 0.39, pan);
      put('pour', 1.06, drink.family === 'chocolat' ? 0.49 : 0.62, pan, 4.4 / (end - 1.06));
      if (drink.milk || drink.type === 'cappuccino') put('steam', 1.56, 0.51, pan, 0.92);
      for (let j = 0; j < drink.sugar; j++) {
        put('sugar', first + count++ * 0.425, 0.68, pan, [1, 1.12, 0.94][j]);
      }
    });
    if (count) {
      const start = first + count * 0.425;
      for (let i = 0; i < 3; i++) put('spoon', start + i * 0.115, 0.2, 0, 0.94 + i * 0.06);
    }
    return events;
  }

  class Bar {
    constructor() {
      this.sources = new Set();
      this.open = false;
      this.muted = false;
      this.served = 0;
      this.talking = false;
      // Préparer les échantillons pendant un temps mort, sans bloquer le premier clic.
      if (window.requestIdleCallback && window.AudioBuffer) {
        window.requestIdleCallback(() => {
          if (!this.clips) this.clips = sounds({
            sampleRate: 32000,
            createBuffer: (numberOfChannels, length, sampleRate) => new AudioBuffer({ numberOfChannels, length, sampleRate })
          });
        });
      }
    }

    unlock() {
      if (this.muted) return;
      if (!this.ctx) {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        try {
          this.ctx = new Context();
          this.clips ??= sounds(this.ctx);
          this.master = this.ctx.createGain();
          this.master.connect(this.ctx.destination);
          this.background = this.ctx.createGain();
          this.background.connect(this.master);
          this.master.gain.value = 0;
        } catch {
          this.ctx?.close();
          this.ctx = null;
          return;
        }
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    }

    play(sound, time, volume, pan = 0, rate = 1, ambient = false) {
      if (!this.open || !this.ctx) return;
      const ctx = this.ctx;
      const source = ctx.createBufferSource();
      source.buffer = this.clips[sound];
      source.loop = sound === 'room';
      source.playbackRate.value = rate;
      const gain = ctx.createGain();
      gain.gain.value = volume;
      source.connect(gain);
      const output = ambient ? this.background : this.master;
      if (ctx.createStereoPanner) {
        const stereo = ctx.createStereoPanner();
        stereo.pan.value = pan;
        gain.connect(stereo).connect(output);
      } else gain.connect(output);
      this.sources.add(source);
      source.onended = () => this.sources.delete(source);
      source.start(ctx.currentTime + time);
    }

    ambience() {
      if (!this.open) return;
      const pan = rand() * 0.78;
      const sound = ['glasses', 'steam', 'saucer', 'spoon', 'pour'][Math.floor(Math.random() * 5)];
      this.play(sound, 0, 0.27, pan, 1 + rand() * 0.14, true);
      if (sound === 'spoon' || sound === 'saucer') this.play('spoon', 0.19, 0.21, pan, 1.1, true);
      this.timer = setTimeout(() => this.ambience(), 3300 + Math.random() * 3500);
    }

    speech(talking) {
      this.talking = talking;
      if (this.ctx) this.background.gain.setTargetAtTime(talking ? 0.36 : 0.72, this.ctx.currentTime, 0.06);
    }

    enter(ring = true) {
      if (this.muted || this.open || document.hidden) return 0;
      this.unlock();
      if (!this.ctx) return 0;
      this.open = true;
      this.master.gain.setTargetAtTime(0.77, this.ctx.currentTime, 0.008);
      this.speech(this.talking);
      this.play('room', 0, 0.22, 0, 1, true);
      this.timer = setTimeout(() => this.ambience(), 1800);
      if (!ring) return 0;
      this.play('bell', 0, 0.81);
      return 780;
    }

    prepare(orders) {
      this.served = 0;
      clearTimeout(this.timer);
      for (const e of preparation(orders)) this.play(e.sound, e.time, e.volume, e.pan, e.rate);
    }

    ready() {
      clearTimeout(this.timer);
      this.play('saucer', 0, 0.52, 0, 1.06);
      if (this.open) this.timer = setTimeout(() => this.ambience(), 3000);
    }

    collect(total) {
      for (let i = this.served; i < total; i++) this.play('saucer', (i - this.served) * 0.22, 0.52, 0, 1.18);
      this.served = total;
    }

    close() {
      this.open = false;
      clearTimeout(this.timer);
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.master.gain.setTargetAtTime(0, now, 0.006);
      for (const source of this.sources) source.stop(now + 0.035);
      this.sources.clear();
    }
  }

  if (typeof module !== 'undefined') module.exports = { preparation, sounds };
  else window.BaristuBar = Bar;
})();
