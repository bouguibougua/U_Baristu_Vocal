const test = require('node:test');
const assert = require('node:assert/strict');
const { Machine } = require('../engine.js');
const { configurePhrases, selectTranscript } = require('../ecoute.js');

function dialogue(...phrases) {
  const events = [];
  const machine = new Machine(event => events.push(event));
  for (const phrase of phrases) machine.input(phrase);
  return { machine, events };
}

test('Comprend le mot d’appel et garde les options qui précèdent la recette', () => {
  const { machine } = dialogue("Euh Aò, j’ai besoin d’un café sans lait avec trois sucres s’il te plaît", 'Un allongé');
  assert.equal(machine.mode, 'confirmation');
  assert.deepEqual(machine.order, { family: 'cafe', type: 'long', milk: false, sugar: 3 });

  const direct = dialogue('Un café au lait', 'espresso', 'aucun sucre').machine;
  assert.equal(direct.mode, 'confirmation');
  assert.equal(direct.order.milk, true);
});

test('Les variantes phonétiques de népita et myrte restent deux recettes distinctes', () => {
  const { machine } = dialogue('Je voudrais un thé vert à la ne pita sans sucre');
  assert.equal(machine.order.type, 'nepita');
  assert.equal(machine.order.sugar, 0);
  machine.input('Finalement au mirte');
  assert.equal(machine.order.type, 'myrte');
  machine.input('Sans sucre, merci');
  assert.equal(machine.mode, 'confirmation');
});

test('Les suggestions et recettes restent modifiables sans oublier les choix donnés', () => {
  const { machine, events } = dialogue('Un thé à la menthe sans sucre', 'répète');
  assert.match(events.at(-1).text, /népita/);
  machine.input('oui');
  assert.deepEqual(machine.order, { family: 'the', type: 'nepita', milk: null, sugar: 0 });

  const second = dialogue('Je voudrais un café végétal sans sucre', 'court').machine;
  assert.equal(second.pending.kind, 'milk');
  second.input('Oui merci');
  assert.equal(second.mode, 'confirmation');
  assert.equal(second.order.milk, false);
  assert.equal(second.order.sugar, 0);
});

test('Demande une quantité si elle est ambiguë ou supérieure à trois', () => {
  const { machine } = dialogue('Je prends un allongé sans lait avec du sucre', 'beaucoup');
  assert.equal(machine.mode, 'quantite');
  assert.equal(machine.order.sugar, null);
  machine.input('quatre');
  assert.equal(machine.order.sugar, null);
  machine.input('pas deux sucres');
  assert.equal(machine.order.sugar, null);
  machine.input('euh trois merci');
  assert.equal(machine.order.sugar, 3);
  assert.equal(machine.mode, 'confirmation');
});

test('Un refus, plusieurs boissons ou une réponse contre-indiquée ne lancent pas de commande', () => {
  assert.equal(dialogue('je ne veux pas de café').machine.mode, 'approche');
  assert.equal(dialogue('trois cafés courts').machine.order.type, null);
  assert.equal(dialogue('un café court ou long').machine.mode, 'cafe');
  assert.equal(dialogue('un cappuccino sans lait sans sucre').machine.mode, 'cafe');
  assert.equal(dialogue('un chocolat blanc sans lactose').machine.mode, 'veille');
  assert.equal(dialogue('un café long sans lait avec un sucre', 'je suis allergique au lait').machine.mode, 'veille');
  assert.equal(dialogue('un chocolat blanc sans sucre', 'sans lactose').machine.mode, 'veille');
});

test('Une confirmation ambiguë ne valide pas et le paiement reste déclenché par le terminal', () => {
  const { machine, events } = dialogue('un chocolat blanc sans sucre', 'oui mais deux sucres');
  assert.equal(machine.mode, 'confirmation');
  assert.equal(machine.order.sugar, 2);
  machine.input('oui c’est bien ça');
  assert.equal(machine.mode, 'paiement');
  machine.input('j’ai déjà payé avec mon téléphone');
  assert.equal(machine.paid, false);
  machine.payment(false);
  assert.equal(machine.mode, 'paiement');
  machine.payment(true);
  machine.payment(true);
  assert.equal(events.filter(e => e.name === 'prepare').length, 1);
});

test('Les alternatives aident dans le bon contexte, jamais pour confirmer à la place du client', () => {
  const transcriptions = (...text) => text.map((transcript, index) => ({ transcript, confidence: 0.75 - index * 0.05 }));
  const tea = dialogue('Un thé').machine;
  assert.equal(selectTranscript(transcriptions('l’année', 'népita'), tea), 'népita');
  assert.equal(tea.mode, 'the');
  assert.equal(tea.order.type, null);
  assert.equal(selectTranscript(transcriptions('l’année', 'népita', 'myrte'), tea), 'l’année');
  assert.equal(selectTranscript(transcriptions('pas la népita', 'népita'), tea), 'pas la népita');
  assert.equal(selectTranscript(transcriptions('myrte', 'népita'), tea), 'myrte');

  const confirmation = dialogue('un cappuccino sans sucre').machine;
  assert.equal(selectTranscript(transcriptions('euh je sais pas', 'oui'), confirmation), 'euh je sais pas');
  assert.equal(selectTranscript(transcriptions('pas vraiment', 'oui'), confirmation), 'pas vraiment');
});

test('Le navigateur compatible reçoit les mots de l’étape en cours', () => {
  const mock = { phrases: [] };
  class Phrase {
    constructor(phrase, boost) { this.phrase = phrase; this.boost = boost; }
  }
  assert.equal(configurePhrases(mock, Phrase, 'quantite', false), true);
  assert.ok(mock.phrases.some(item => item.phrase === 'trois sucres'));
  assert.ok(!mock.phrases.some(item => item.phrase === 'chocolat noir'));
  assert.equal(configurePhrases({}, Phrase, 'cafe', false), false);
});
