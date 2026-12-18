const test = require('node:test');
const assert = require('node:assert/strict');
const { Machine } = require('../engine.js');
const { configurePhrases, selectTranscript, isPlayback } = require('../ecoute.js');

function dialogue(...phrases) {
  const events = [];
  const machine = new Machine(event => events.push(event));
  for (const phrase of phrases) machine.input(phrase);
  return { machine, events };
}

test('La dernière précision suffit pour passer à la seule réplique de récapitulatif', () => {
  for (const [steps, last, expected] of [
    [[], 'Je voudrais un café long avec du lait et deux sucres', 'café long, avec lait, avec deux sucres'],
    [['un café'], 'long au lait avec deux sucres', 'café long, avec lait, avec deux sucres'],
    [['un café long'], 'du lait et un sucre', 'café long, avec lait, avec un sucre'],
    [['un café long'], 'un café long avec deux sucres', 'café long, sans lait, avec deux sucres'],
    [['un café long avec du lait'], 'non sucré', 'café long, avec lait, sans sucre ajouté'],
    [['un café sans lait avec un sucre'], 'court', 'café court, sans lait, avec un sucre'],
    [['un thé vert'], 'plutôt un chocolat noir avec un sucre', 'chocolat noir, avec un sucre'],
    [['un café court avec du lait et un sucre'], 'finalement un long', 'café long, avec lait, avec un sucre'],
    [['un café court avec du lait et un sucre'], 'sans lait et deux sucres', 'café court, sans lait, avec deux sucres'],
    [['deux cafés'], 'oui les deux longs avec deux sucres et du lait', 'café long, avec lait, avec deux sucres et café long, avec lait, avec deux sucres'],
  ]) {
    const { machine, events } = dialogue(...steps);
    events.length = 0;
    machine.input(last);
    assert.equal(machine.mode, 'confirmation', last);
    assert.equal(machine.summary(), expected, last);
    const replies = events.filter(e => e.kind === 'speech');
    assert.equal(replies.length, 1, last);
    assert.ok(replies[0].text.includes(expected));
    assert.equal(machine.paid, false);
  }
});

test('Une commande partielle garde ses options et demande les seules précisions manquantes', () => {
  const { machine } = dialogue('un café au lait avec deux sucres');
  assert.equal(machine.mode, 'cafe');
  machine.input('long');
  assert.equal(machine.mode, 'confirmation');
  machine.input('finalement sans lait avec du sucre');
  assert.equal(machine.mode, 'quantite');
  machine.input('trois');
  assert.equal(machine.summary(), 'café long, sans lait, avec trois sucres');
  machine.input('oui');
  assert.equal(machine.mode, 'paiement');
  machine.input('finalement un chocolat blanc sans sucre');
  assert.equal(machine.mode, 'confirmation');
  assert.equal(machine.paid, false);
});

test('Les échos de Petru sont filtrés sans bloquer les réponses brèves du visiteur', () => {
  const welcome = [require('../engine.js').greeting];
  assert.equal(isPlayback('Bonghjornu t’attends une invitation', welcome), true);
  assert.equal(isPlayback('un café', welcome), false);
  const recap = ['Alors, café long, sans lait, avec deux sucres. C’est bien ça ?'];
  assert.equal(isPlayback('café long sans lait avec 2 sucres', recap), true);
  assert.equal(isPlayback('C’est bien ça', recap), true);
  for (const answer of ['oui', 'je confirme', 'deux sucres', 'sans lait', 'non', 'annule'])
    assert.equal(isPlayback(answer, recap), false);
  const payment = ['Le lecteur sans contact est prêt. Dis « je paie » pour simuler le paiement.'];
  assert.equal(isPlayback('Dis je paie pour simuler le paiement', payment), true);
  assert.equal(isPlayback('je paie', payment), false);
  assert.equal(isPlayback('je prends ma tasse', ['Dis « je prends ma tasse » pour la récupérer.']), false);
  assert.equal(isPlayback('c’est bien ça', []), false);
});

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
