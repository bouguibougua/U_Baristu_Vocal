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
