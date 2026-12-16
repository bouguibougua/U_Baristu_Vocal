const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Exercer la vraie file de lecture avec les événements cumulés de Web Speech.
// Ni microphone, ni sortie audio, ni minuterie réelle dans ce test.
function visit() {
  const timers = new Map(), elements = new Map(), played = [], results = [];
  let player, recognition, machine, approach, depart;
  const element = id => {
    if (!elements.has(id)) elements.set(id, {
      textContent: '', dataset: {}, classList: { toggle() {}, add() {}, remove() {} },
      close() {}, click() { this.onclick(); }
    });
    return elements.get(id);
  };
  const runTimer = delay => {
    const timer = [...timers.keys()].find(fn => timers.get(fn) === delay);
    assert.ok(timer, 'Minuterie absente ' + delay);
    timers.delete(timer);
    timer();
  };
  const sandbox = {
    document: { getElementById: element, addEventListener() {} }, addEventListener() {},
    setTimeout(fn, delay) { timers.set(fn, delay); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
    performance, BaristuLocalRecognition: { supported: false },
    Audio: class {
      constructor() { player = this; }
      play() { played.push(this.src); this.onplaying(); return Promise.resolve(); }
      pause() {}
    },
    SpeechRecognition: class {
      start() { recognition = this; this.onstart(); }
      abort() { this.stopped = true; this.onend(); }
    },
    createBergerie(model, arrive, leave) {
      machine = model;
      approach = arrive;
      depart = leave;
      return { reset() {}, leave };
    }
  };
  sandbox.window = sandbox;
  const context = vm.createContext(sandbox);
  for (const file of ['audio/index.js', 'voice.js', 'paroles.js', 'ecoute.js', 'engine.js', 'app.js'])
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename: file });
  approach(true);
  return { element, player, played, machine, depart, runTimer, timers,
    start() { runTimer(0); return recognition; },
    speak(transcript, isFinal = true) {
      const part = Object.assign([{ transcript }], { isFinal });
      const resultIndex = results.length;
      if (isFinal) results.push(part);
      recognition.onresult({ resultIndex, results: isFinal ? results : [...results, part] });
    }
  };
}

test('Interruption du salut, correction pendant le récapitulatif et arrêt au départ', () => {
  const v = visit();
  const r = v.start();
  const oldEnd = v.player.onended;
  assert.equal(v.element('demonstration').dataset.audio, 'speaking');
  assert.equal(v.element('demonstration').dataset.listening, 'true');
  r.onspeechstart();
  assert.ok(v.player.volume < 1);
  v.speak(v.element('reply').textContent);
  assert.equal(v.player.onended, oldEnd);
  assert.equal(v.player.volume, 1);
  v.speak('un café', false);
  assert.equal(v.player.onended, null);
  oldEnd();
  assert.equal(v.machine.mode, 'approche');
  v.speak('un café long');
  v.speak('avec deux', false);
  assert.ok(![...v.timers.values()].includes(650));
  v.speak('avec deux sucres sans lait');
  v.runTimer(650);
  assert.equal(v.machine.mode, 'confirmation');
  assert.equal(v.played.length, 2);
  assert.match(v.played[1], /recap-cafe-long-sans-lait-avec-deux-sucres/);
  v.speak('finalement avec du lait et un sucre');
  v.runTimer(650);
  assert.equal(v.machine.summary(), 'café long, avec lait, avec un sucre');
  assert.equal(v.machine.paid, false);
  assert.ok(!r.stopped);
  v.speak('je confirme');
  v.depart();
  assert.ok(r.stopped);
  assert.equal(v.machine.mode, 'veille');
  assert.ok(![...v.timers.values()].includes(650));
});

test('Une interruption supprime les questions en attente sans confirmer ni payer par écho', () => {
  const v = visit();
  const r = v.start();
  const answer = phrase => { v.speak(phrase); v.runTimer(650); };
  answer('un chocolat blanc');
  const introduction = v.player.onended;
  assert.equal(v.machine.mode, 'sucre');
  answer('avec deux sucres');
  introduction();
  assert.equal(v.played.length, 3);
  assert.equal(v.machine.mode, 'confirmation');
  v.speak('C’est bien ça ?');
  assert.ok(![...v.timers.values()].includes(650));
  answer('oui');
  assert.equal(v.machine.mode, 'paiement');
  v.player.onended();
  v.speak('Le lecteur sans contact est prêt. Dis je paie pour simuler le paiement.');
  assert.ok(![...v.timers.values()].includes(650));
  assert.equal(v.machine.paid, false);
  answer('je paie');
  assert.equal(v.machine.mode, 'preparation');
  v.element('stop').click();
  assert.ok(r.stopped);
  v.runTimer(6000);
  assert.equal(v.machine.mode, 'remerciement');
  assert.equal(v.element('demonstration').dataset.listening, 'false');
});
