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

test('Une phrase en plusieurs fragments garde sa fin provisoire séparée', () => {
  const { transcription } = require('../ecoute.js');
  const m = dialogue('bonjour').machine;
  const part = (transcript, isFinal) => Object.assign([{ transcript }], { isFinal });
  const result = transcription([part('café cours', true), part('sans lait', true), part('deux sucres', false)], m);
  assert.deepEqual(result, { final: 'café cours sans lait', draft: 'deux sucres' });
  assert.equal(m.order.type, null);
  const full = transcription([part(result.final, true), part('avec deux sucres', true)], m);
  assert.equal(full.draft, '');
  m.input(full.final);
  assert.deepEqual(m.order, { family: 'cafe', type: 'court', milk: false, sugar: 2 });
});

test('Le lait, le sucre et l’intensité se corrigent sans perdre les choix précédents', () => {
  const { machine: m } = dialogue('un café', 'long corsé', 'sans lait', 'avec deux sucres', 'finalement avec un sucre');
  assert.equal(m.mode, 'confirmation');
  assert.equal(m.order.intensity, 'corsé');
  m.input('moins fort');
  assert.equal(m.order.intensity, 'doux');
  m.input('change l’intensité');
  assert.equal(m.mode, 'intensite');
  m.input('équilibré');
  assert.deepEqual(m.order, { family: 'cafe', type: 'long', milk: false, sugar: 1, intensity: 'équilibré' });
  assert.equal(m.mode, 'confirmation');
  assert.equal(m.paid, false);
});

test('Seules les formules explicites déclenchent un événement simulé au bon moment', () => {
  const { serviceAction } = require('../ecoute.js');
  const { machine: m } = dialogue('un chocolat noir sans sucre et un café long avec lait avec deux sucres');
  assert.equal(serviceAction('je paie', m), null);
  m.input('oui');
  for (const phrase of ['j’ai déjà payé', 'je ne paie pas', 'je paie mais non', 'je veux annuler', 'oui', 'je prends ma tasse'])
    assert.equal(serviceAction(phrase, m), null, phrase);
  assert.equal(serviceAction('Je paie.', m), 'accept');
  m.payment(true);
  assert.equal(serviceAction('Je prends ma tasse', m), null);
  m.ready();
  assert.equal(serviceAction('Je prends ma tasse, merci.', m), 'retrieve');
  m.retrieve();
  assert.equal(serviceAction('le gobelet est en place', m), null);
  assert.equal(serviceAction('je prends mes deux tasses', m), null);
  assert.equal(serviceAction('je prends ma tasse', m), 'retrieve');
  m.retrieve();
  assert.equal(serviceAction('je prends ma tasse', m), null);
});

test('Le vocabulaire privilégie la question courante et les variantes dictées', () => {
  const { hints } = require('../paroles.js');
  assert.ok(hints('paiement')[0].includes('paie'));
  assert.ok(hints('lait')[0].includes('lait'));
  assert.deepEqual(hints('sucre', true).slice(0, 2), ['oui', 'non']);
  assert.equal(dialogue('un cap ou chino sans sucre').machine.order.type, 'cappuccino');
  assert.equal(dialogue('un thé verre à la ne pita sans sucre').machine.order.type, 'nepita');
  assert.equal(dialogue('ca fait long sans lait avec deux sucres').machine.order.type, 'long');
});

test('Deux recettes dictées sans répéter café restent deux tasses distinctes', () => {
  for (const phrases of [
    ['deux cafés, un court et un long, les deux sans sucre'],
    ['un café court et un long les deux sans sucre'],
    ['deux cafés', 'un court et un long, les deux sans sucre'],
  ]) {
    const { machine } = dialogue(...phrases);
    assert.deepEqual(machine.orders.map(order => order.type), ['court', 'long']);
    assert.equal(machine.mode, 'confirmation');
    assert.equal(machine.price(), '2,20');
  }
  const pair = dialogue('deux cafés identiques', 'long sans sucre').machine;
  assert.equal(pair.mode, 'confirmation');
  assert.equal(pair.price(), '2,40');
});

test('Doubler une commande impose une nouvelle confirmation et conserve les options', () => {
  const { machine } = dialogue('un café long avec du lait avec deux sucres', 'oui', 'finalement j’en voudrais deux');
  assert.equal(machine.mode, 'confirmation');
  assert.equal(machine.paid, false);
  assert.deepEqual(machine.orders[0], machine.orders[1]);
  assert.equal(machine.orders[1].sugar, 2);
  assert.equal(machine.price(), '2,40');
  const single = dialogue('un café long sans sucre', 'finalement deux sucres').machine;
  assert.equal(single.orders.length, 1);
  assert.equal(single.order.sugar, 2);
});
