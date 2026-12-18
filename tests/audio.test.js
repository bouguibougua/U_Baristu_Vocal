const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { Machine, names, greeting, maxSugar } = require('../engine.js');

const audio = path.join(__dirname, '../audio');
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(audio, 'index.js'), 'utf8'), context);
const clips = context.window.BaristuClips;

function check(text) {
  assert.ok(Object.hasOwn(clips, text), 'Réplique sans extrait : ' + text);
}

test('Chaque entrée du catalogue a son propre fichier MP3', () => {
  check(greeting);
  const files = Object.values(clips).map(id => id + '.mp3');
  assert.deepEqual(files.sort(), fs.readdirSync(audio).filter(name => name.endsWith('.mp3')).sort());
  for (const file of files) {
    const data = fs.readFileSync(path.join(audio, file));
    assert.ok(data.length > 2000, file);
    assert.ok(data.toString('ascii', 0, 3) === 'ID3' ||
      (data[0] === 255 && (data[1] & 224) === 224), file);
  }
});

function order(...steps) {
  const machine = new Machine(event => {
    if (event.kind === 'speech') (event.audio || [event.text]).forEach(check);
  });
  for (const step of steps) {
    if (typeof step === 'string') machine.input(step);
    else step(machine);
  }
  return machine;
}

test('Toutes les options, confirmations et annonces de prix des huit boissons', () => {
  const summaries = new Set();
  for (const [type, recipe] of Object.entries(names)) {
    const options = ['court', 'long'].includes(type) ? ['avec lait', 'sans lait'] : [''];
    for (const milk of options) {
      for (const sugar of ['sans sucre', 'avec un sucre', 'avec deux sucres', 'avec trois sucres']) {
        const m = order('un ' + recipe + ' ' + milk + ' ' + sugar, 'oui', 'prix');
        assert.equal(m.mode, 'paiement');
        summaries.add(m.summary());
      }
    }
  }
  assert.equal(summaries.size, 10 * (maxSugar + 1));
});

test('Commande progressive, paiement simulé, retrait et au revoir', () => {
  const m = order('Bonjour', 'un café', 'long', 'sans lait', 'deux sucres', 'oui', 'j’ai payé');
  assert.equal(m.mode, 'paiement');
  m.payment(false);
  assert.equal(m.paid, false);
  m.payment(true);
  m.ready();
  m.retrieve();
  m.input('merci');
  assert.equal(m.mode, 'veille');
});

test('Relances, choix, annulation et assistance', () => {
  order(m => m.presence(), m => m.silence(), 'menu', 'bizarre', 'pardon', 'annule');
  for (const family of ['café', 'thé', 'chocolat']) {
    order('un ' + family, 'différence', 'peu importe', 'oui', 'répète');
  }
  order('un thé vert', 'sans lait', 'deux sucres', 'non', 'le sucre', 'un');
  order('un cappuccino', 'sans lait', 'allergie');
  const m = order('un chocolat blanc sans sucre', 'oui', m => m.payment(true), m => m.failure());
  assert.equal(m.mode, 'assistance');
});

test('Petru peut récapituler les 1 600 paires et tous les totaux sans changer de voix', () => {
  const recipes = [];
  for (const [type, recipe] of Object.entries(names)) {
    const options = ['court', 'long'].includes(type) ? ['avec lait', 'sans lait'] : [''];
    for (const milk of options) {
      for (let count = 0; count <= maxSugar; count++) {
        recipes.push(`un ${recipe} ${milk} ${count} sucres`);
      }
    }
  }
  assert.equal(recipes.length, 40);
  for (const first of recipes) {
    for (const second of recipes) {
      const m = order(first + ' et ' + second, 'je confirme');
      assert.equal(m.orders.length, 2);
      assert.equal(m.mode, 'paiement', first + ' et ' + second);
    }
  }
});

test('Les précisions, les relances et le service de deux cafés ont leurs propres extraits', () => {
  check('Signal d’écoute');
  const m = order('deux cafés', 'non', 'court', 'avec du lait', 'trois sucres',
    'long corsé sans lait sans sucre', 'modifier', 'la première', 'doux', 'oui');
  assert.equal(m.mode, 'paiement');
  assert.deepEqual(m.orders.map(o => o.intensity), ['doux', 'corsé']);
  m.silence();
  m.payment(true);
  m.ready();
  m.retrieve();
  assert.equal(m.mode, 'remerciement');
  assert.equal(m.remaining, 1);
  assert.equal(m.retrieved, false);
  m.retrieve();
  assert.equal(m.remaining, 0);
  assert.equal(m.retrieved, true);
  m.input('merci');
  assert.equal(m.mode, 'veille');
  order('un café', 'inconnu', 'incertain', 'court', 'du lait', '5 sucres', 'sans sucre', 'modifier', 'intensité', 'équilibré');
});

test('Un échec de lecture est retenté puis signalé sans appeler une autre voix', () => {
  const notices = [], played = [];
  let done = 0;
  const sandbox = {
    window: { BaristuClips: clips },
    Audio: class {
      play() {
        played.push(this.src);
        this.onerror(new Error('MP3 absent'));
        return Promise.resolve();
      }
      pause() {}
    },
    setTimeout, clearTimeout
  };
  Object.defineProperty(sandbox.window, 'speechSynthesis', {
    get() { assert.fail('La synthèse du navigateur ne doit jamais être utilisée.'); }
  });
  vm.runInNewContext(fs.readFileSync(path.join(audio, '../voice.js'), 'utf8'), sandbox);
  const player = new sandbox.window.BaristuVoice(message => notices.push(message));
  player.play(greeting, () => done++);
  assert.deepEqual(played, Array(2).fill('audio/' + clips[greeting] + '.mp3'));
  player.play('Réplique sans extrait', () => done++);
  assert.equal(done, 2);
  assert.equal(notices.length, 2);
});

test('Annuler une tasse ne valide pas la nouvelle recette encore incomplète de l’autre', () => {
  const m = order('deux thés verts', 'un sucre', 'la deuxième', 'un café', 'annule la première');
  assert.equal(m.mode, 'cafe');
  assert.equal(m.orders.length, 1);
  m.input('long sans lait sans sucre');
  assert.equal(m.mode, 'confirmation');
  assert.equal(m.order.type, 'long');
});

test('Un café ne déclenche que le choix de la recette, même après une répétition', () => {
  const spoken = [];
  const m = new Machine(event => {
    if (event.kind === 'speech') {
      (event.audio || [event.text]).forEach(check);
      spoken.push(event.text);
    }
  });
  m.input('un café');
  m.input('répète');
  assert.equal(m.mode, 'cafe');
  assert.equal(spoken.length, 2);
  assert.ok(spoken.every(text => /court, long ou cappuccino/.test(text) && !/doux|corsé/.test(text)));
  m.input('un long corsé sans sucre');
  assert.equal(m.order.intensity, 'corsé');
});

test('Les deux relances après le signal sont distinctes et reviennent en veille', () => {
  const events = [];
  const m = new Machine(event => {
    if (event.kind === 'speech') {
      check(event.text);
      events.push(event.text);
    }
  });
  m.presence();
  assert.equal(events.length, 0);
  m.silence();
  assert.match(events[0], /ne sois pas timide/);
  m.silence();
  assert.match(events[1], /tu rêves ou quoi/);
  m.silence();
  assert.equal(m.mode, 'veille');
  assert.equal(events.length, 2);
  m.presence();
  m.leave();
  assert.equal(events.length, 2);
});

test('Une seule préparation sert deux tasses et permet un retrait groupé', () => {
  const { serviceAction } = require('../ecoute.js');
  const events = [];
  const m = new Machine(event => {
    if (event.kind === 'speech') (event.audio || [event.text]).forEach(check);
    else events.push(event.name);
  });
  m.input('deux cafés longs sans lait sans sucre');
  m.input('je confirme');
  assert.equal(m.price(), '2,40');
  assert.equal(serviceAction('je prends mes deux tasses', m), null);
  m.payment(true);
  m.ready();
  assert.equal(m.remaining, 2);
  m.silence();
  for (const request of ['je prends mes deux tasses', 'je récupère les deux cafés', 'je prends les deux', 'je prends mes 2 boissons'])
    assert.equal(serviceAction(request, m), 'retrieveBoth');
  assert.equal(serviceAction('je ne prends pas les deux', m), null);
  m.retrieve(true);
  assert.equal(m.retrieved, true);
  assert.equal(m.servedCount, 2);
  assert.equal(m.remaining, 0);
  m.retrieve(true);
  assert.equal(events.filter(x => x === 'prepare').length, 1);
  assert.equal(events.filter(x => x === 'retrait').length, 1);
  m.input('merci');
  assert.equal(m.mode, 'veille');
});
