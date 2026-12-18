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
      textContent: '', dataset: {}, classList: { contains() { return true; }, toggle() {}, add() {}, remove() {} },
      replaceChildren(...children) { this.children = children; },
      blur() {}, close() {}, click() { this.onclick(); }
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
    document: { createElement: () => ({}), getElementById: element, addEventListener() {} }, addEventListener() {},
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
    start(delay = 0) { runTimer(delay); return recognition; },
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
  assert.match(v.element('reply').textContent, /café long, sans lait, avec deux sucres. Tu confirmes/);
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
  assert.match(v.element('reply').textContent, /gourmand/);
  v.player.onended();
  assert.match(v.element('reply').textContent, /Tu confirmes/);
  v.speak('Tu confirmes ?');
  assert.ok(![...v.timers.values()].includes(650));
  answer('oui');
  assert.equal(v.machine.mode, 'paiement');
  v.player.onended();
  v.speak('Approche ta carte du lecteur.');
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

function exercice() {
  const v = visit();
  v.element('stop').click();
  const choisir = (...phrases) => {
    for (const phrase of phrases) {
      const button = v.element('choices').children.find(b => b.textContent === phrase);
      assert.ok(button, 'Choix absent en mode ' + v.machine.mode + ' : ' + phrase);
      button.onclick();
    }
  };
  assert.match(v.element('reply').textContent, /T’attends une invitation/);
  choisir('Aò, j’ai besoin d’une boisson !');
  assert.match(v.element('reply').textContent, /Café, thé ou chocolat chaud/);
  return { ...v, choisir };
}

test('Exercice thé sans micro, conseil, correction et annulation', () => {
  const v = exercice();
  v.choisir('Un thé', 'Quelle différence ?', 'Qu’est-ce que tu me conseilles ?', 'Oui', 'Avec', 'Plus de 3');
  assert.match(v.element('reply').textContent, /Trois maximum/);
  v.choisir('2', 'Non', 'Je veux un thé noir');
  assert.equal(v.machine.summary(), 'thé noir au myrte, avec deux sucres');
  v.choisir('Annuler');
  assert.equal(v.machine.mode, 'veille');
  assert.equal(v.element('dialogue').hidden, true);
  assert.match(v.element('farewell').textContent, /À prestu/);
});

test('Exercice chocolat avec les deux questions successives, puis changement de produit', () => {
  const v = exercice();
  v.choisir('Un chocolat', 'Chocolat blanc', 'Sans', 'Non, avec sucre', '3');
  assert.equal(v.machine.summary(), 'chocolat blanc, avec trois sucres');
  v.choisir('Non', 'Au final, je veux un café', 'Cappuccino', 'Avec', 'Sans', 'Oui', 'Je paie');
  assert.equal(v.machine.mode, 'preparation');
  v.runTimer(6000);
  assert.match(v.element('reply').textContent, /Eccu, c’est prêt/);
});

test('Une phrase écrite remplace la dictée en attente et conserve les options', () => {
  const v = visit();
  v.start();
  v.speak('un thé');
  v.element('phrase').value = 'Un café court sans lait avec un sucre';
  v.element('dialogue').onsubmit({ preventDefault() {} });
  assert.equal(v.element('phrase').value, '');
  assert.equal(v.machine.summary(), 'café court, sans lait, avec un sucre');
  assert.equal(v.machine.mode, 'confirmation');
  assert.ok(![...v.timers.values()].includes(650));
});

test('Sans micro, deux relances puis retour en veille', () => {
  const v = visit();
  v.element('stop').click();
  v.player.onended();
  v.runTimer(10000);
  assert.match(v.element('reply').textContent, /ne sois pas timide/);
  v.player.onended();
  v.runTimer(30000);
  assert.match(v.element('reply').textContent, /tu rêves ou quoi/);
  v.player.onended();
  v.runTimer(30000);
  assert.equal(v.machine.mode, 'veille');
  assert.equal(v.element('dialogue').hidden, true);
});

test('Le conseil avant le choix de la boisson laisse les trois parcours ouverts', () => {
  const v = exercice();
  const question = 'Qu’est-ce que tu me conseilles ?';
  const reponse = 'Je suis pas devin ! Café, thé ou chocolat ?';
  v.choisir(question);
  assert.equal(v.element('reply').textContent, reponse);
  assert.equal(v.machine.pending, null);
  v.choisir('Un café', question);
  assert.equal(v.element('reply').textContent, 'Je te propose un café court. Ça te va ?');

  const vocal = visit();
  vocal.start();
  vocal.speak('que ce que tu me conseil');
  vocal.runTimer(650);
  assert.equal(vocal.element('reply').textContent, reponse);
  assert.equal(vocal.machine.mode, 'approche');
  assert.equal(vocal.machine.pending, null);
});

const relanceAccueil = 'Aò, ne sois pas timide, dis-moi ce qu’il te faut !';

test('Une pause pendant le choix du café déclenche la réplique seule et garde le brouillon', () => {
  const v = exercice();
  v.choisir('Un café');
  v.player.onended();
  const champ = v.element('phrase');
  const timer = [...v.timers].find(([, ms]) => ms === 10000)?.[0];
  assert.ok(timer);
  champ.value = 'Café';
  champ.oninput();
  assert.ok(!v.timers.has(timer));
  v.runTimer(10000);
  assert.equal(v.element('reply').textContent, relanceAccueil);
  assert.equal(v.machine.mode, 'cafe');
  assert.equal(champ.value, 'Café');
  v.player.onended();
  assert.ok([...v.timers.values()].includes(30000));
});

test('Le salut terminé, le délai démarre même sans autorisation du micro', () => {
  const v = visit();
  assert.ok(![...v.timers.values()].includes(10000));
  v.player.onended();
  v.runTimer(10000);
  assert.equal(v.element('reply').textContent, relanceAccueil);
  assert.equal(v.played.at(-1), 'audio/exercice-546eb9c1a2.mp3');
  v.player.onended();
  v.runTimer(30000);
  assert.equal(v.element('reply').textContent, 'Babin, tu rêves ou quoi ?');
  v.player.onended();
  v.runTimer(30000);
  assert.equal(v.machine.mode, 'veille');
});

test('Les reconnexions du micro ne décalent pas la relance d’accueil', () => {
  const v = visit();
  v.player.onended();
  const timer = [...v.timers].find(([, ms]) => ms === 10000)?.[0];
  assert.ok(timer);
  v.start(240).onerror({ error: 'network' });
  assert.equal(v.timers.get(timer), 10000);
  v.runTimer(10000);
  assert.equal(v.element('reply').textContent, relanceAccueil);
  v.depart();
  assert.ok(![...v.timers.values()].some(delay => [10000, 30000].includes(delay)));
});

test('Une réponse avant dix secondes annule la relance d’accueil', () => {
  const v = visit();
  v.start();
  v.player.onended();
  v.speak('Aò, j’ai besoin d’une boisson !');
  assert.ok(![...v.timers.values()].includes(10000));
  v.runTimer(650);
  v.player.onended();
  v.player.onended();
  assert.ok(![...v.timers.values()].includes(10000));
  v.runTimer(30000);
  assert.equal(v.element('reply').textContent, 'Babin, tu rêves ou quoi ?');
});
