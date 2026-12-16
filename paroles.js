/* Vocabulaire de la démo, partagé par le dialogue et la reconnaissance. */
(function (root) {
  function clean(text) {
    return String(text).toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9 ]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  function normalize(raw) {
    return clean(raw)
      .replace(/\b(bonghjornu|bonghjornou|bongiornu|bongiorno|bondiornou|bondiorno|bon djornou|bonjour nous|bon jour)\b/g, 'bonjour')
      .replace(/\b(l annee pita|la mer pita|ne pita|nepitha|napita|nepeta|nep it a|n epita|ne pitta|nepitta)\b/g, 'nepita')
      .replace(/\b(mirte|myrrh|myrrte|mirt|myrt|myrtes|mirthe|myrthe|mire te)\b/g, 'myrte')
      .replace(/\b(capucino|capuccino|cappucino|cappuchino|capuchino|cap ou chino|capu chino|cappu ccino)\b/g, 'cappuccino')
      .replace(/\bca fait (?=(?:cour|cours|court|long|l on)\b)/g, 'cafe ')
      .replace(/\bavec les(?= (?:avec|sans) |$)/g, 'avec lait')
      .replace(/\b(cafe|cafes) (?:cour|cours|coure|courre)\b/g, '$1 court')
      .replace(/\bcafe (?:lon|lent|l on)\b/g, 'cafe long')
      .replace(/\b(?:t es|tes|te|the) (?:verre|vers|vert|verte)\b/g, 'the vert')
      .replace(/\b(?:t es|tes|te) noir\b/g, 'the noir')
      .replace(/\b(?:sens|sang|cent|sent) (?:les|laid|lai)\b/g, 'sans lait')
      .replace(/\b(?:sens|sang|cent) (?=(?:du |de )?(?:lait|sucres?)\b)/g, 'sans ')
      .replace(/\b(?:sans|pas de) (?:le )?(?:les|laid|lai)\b/g, 'sans lait')
      .replace(/\bavec (?:du )?(?:laid|lai)\b/g, 'avec lait')
      .replace(/\bavec de sucres\b/g, 'avec deux sucres')
      .replace(/\b(?:d eux|deu) sucres?\b/g, 'deux sucres')
      .replace(/\b(allonger|allongee)\b/g, 'allonge')
      .replace(/\b(espresso|express[o]?|expresso)\b/g, 'espresso')
      .replace(/\b(a i o|a o|ah oh|ay oh|a yo|aio|ajo)\b/g, 'ao')
      .replace(/\b(babine|bas bin)\b/g, 'babin')
      .replace(/\b(s il (?:te|vous) plait|stp|svp)\b/g, '')
      .replace(/^(?:(?:euh|heu|ben|bah|alors) )+/, '')
      .replace(/\s+/g, ' ').trim();
  }

  const orderWords = /\b(voudrais|veux|faudrait|besoin|prends|prendre|sers|servez|donne|donnez|commande|mets)\b/;
  const switchWords = /\b(finalement|au final|plutot|remplace|change|changer|modifie|modifier)\b/;
  const compare = /\b(difference|quel choix|quelles differences|lequel)\b/;
  const menuQuestion = /\b(menu|que (?:tu )?(?:sers|sert|proposes)|qu est ce que tu (?:sers|proposes|as)|quoi comme|quels choix|qu est ce qu il y a)\b/;
  const affirmative = /^(?:(?:oui|ouais|ok|okay|d accord|ca marche|c est (?:bien )?ca|c est bon(?: pour moi)?|j accepte|(?:je )?(?:confirme|valide)|bien sur|parfait|vas y|exactement)(?: |$))+(?:merci)?$/;
  const negative = /^(?:non|nan|pas du tout)(?: |$)/;
  const refusal = /^(?:(?:non|nan) )?(?:merci )?(?:annule|annuler|abandonne|au revoir|bonne journee|a prestu)(?: |$)|\bje (?:ne )?veux rien\b|\b(?:je )?veux annuler\b/;
  const countWords = { aucun: 0, zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10 };
  const amounts = 'aucun|zero|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|[0-9]+';
  const explicitSugar = new RegExp('\\b(' + amounts + ') (?:morceaux? de |doses? de )?sucres?\\b', 'g');
  const shortSugar = new RegExp('^(?:juste |seulement )?(' + amounts + ')(?: merci)?$');
  const negatedQuantity = new RegExp('\\bpas (?:de )?(?:' + amounts + ') sucres?\\b');
  const drink = '(?:cafes?|espressos?|cappuccinos?|allonges?|thes?|chocolats?|chocos?)';
  const drinkCount = new RegExp('\\b(deux|trois|quatre|cinq|plusieurs|[0-9]+) (' + drink + ')\\b');
  const joinDrinks = new RegExp('\\bet (?:aussi )?(?=(?:(?:un|une|du|le|deux|trois|plusieurs|[0-9]+) )?' + drink + '\\b)', 'g');
  const addDrink = new RegExp('^(?:et (?:aussi )?|ajoute (?:moi )?|avec aussi |plus )(?=(?:(?:un|une|du|le|deux|trois|plusieurs|[0-9]+) )?' + drink + '\\b)');

  function splitDrinks(raw, family) {
    let text = normalize(String(raw).replace(/[,;]+/g, ' et '));
    const append = addDrink.test(text);
    if (append) text = text.replace(addDrink, '');

    // « les deux sans sucre » s’applique aux deux tasses. Sans ce repère,
    // les options restent attachées à la boisson qui les précède.
    const shared = text.match(/\b(?:les deux|tous les deux) ((?:(?:avec|sans|pas de) .+|(?:un|deux|trois) sucres?(?: .+)?))$/);
    if (shared) text = text.slice(0, shared.index).replace(/\bet\s*$/, '').trim();
    // Dans « deux cafés, un court et un long », le nombre annonce la liste.
    // Ne pas compter deux fois la première tasse ni confondre deux sucres avec deux cafés.
    if (family === 'cafe' || /\bcafes?\b/.test(text)) {
      text = text.replace(/\b(?:deux|2) cafes? (?:et )?(?=un (?:cafe )?(?:court|long|cappuccino)\b.*\bet un (?:cafe )?(?:court|long|cappuccino)\b)/, '');
      if (/\bet un (?:cafe )?(?:court|long|cappuccino)\b/.test(text)) {
        text = text.replace(/\bun (court|long)\b/g, 'un cafe $1');
      }
    }
    const clauses = text.split(joinDrinks);
    const parts = [];
    for (const clause of clauses) {
      const count = clause.match(drinkCount);
      if (count && count[1] !== 'deux' && Number(count[1]) !== 2 && Number(count[1]) !== 1) return { tooMany: true };
      if (!count) parts.push(clause);
      else {
        const single = clause.replace(count[0], 'un ' + count[2].replace(/s$/, ''))
          .replace(/\b(courts|longs|allonges|verts|noirs|blancs)\b/g, word => word.slice(0, -1))
          .replace(/\bchacun\b/g, '').replace(/\s+/g, ' ');
        parts.push(single);
        if (count[1] === 'deux' || Number(count[1]) === 2) parts.push(single);
      }
    }
    if (parts.length > 2) return { tooMany: true };
    if (!append && parts.length < 2) return null;
    const identical = clauses.length === 1 && parts.length === 2;
    return { append, identical, parts: parts.map(part => parse(shared ? part + ' ' + shared[1] : part)) };
  }

  function families(t) {
    const names = [];
    if (/\b(chocolat|choco)\b/.test(t)) names.push('chocolat');
    if (/\b(the|nepita|myrte)\b/.test(t)) names.push('the');
    if (/\b(cafe|espresso|cappuccino|allonge)\b/.test(t)) names.push('cafe');
    return names;
  }

  const variants = {
    cafe: [['court', /\b(court|espresso)\b/], ['long', /\b(long|allonge)\b/], ['cappuccino', /\bcappuccino\b/]],
    the: [['nepita', /\b(vert|nepita)\b/], ['myrte', /\b(noir|myrte)\b/]],
    chocolat: [['au lait', /\bau lait\b|^lait$/], ['blanc', /\bblanc\b/], ['noir', /\bnoir\b/]]
  };
  function recipe(t, family) {
    const matches = variants[family]?.filter(([, pattern]) => pattern.test(t));
    return matches?.length === 1 ? matches[0][0] : null;
  }

  function parse(raw, mode) {
    let text = normalize(raw);
    if (mode === 'cafe') text = text.replace(/^(?:(?:un|le) )?(cour|cours|coure)\b/, 'court');
    if (mode === 'identiques') text = text.replace(/\b(courts|longs|allonges|verts|noirs|blancs)\b/g, word => word.slice(0, -1));
    if (mode === 'lait') text = text.replace(/^sans(?: merci)?$/, 'sans lait').replace(/^avec(?: merci)?$/, 'avec lait');
    const light = /\b(?:doux|leger|moins fort|moins corse|pas trop fort|pas trop corse)\b/.test(text);
    const strong = !light && !/\b(?:pas|parle plus) (?:fort|corse)\b/.test(text) && /\b(?:fort|corse|intense|serre)\b/.test(text);
    const intensity = light ? 'doux' : strong ? 'corsé' : /\b(?:equilibre|normal|classique|standard)\b/.test(text) ? 'équilibré' : null;
    const milkFree = /\b(?:sans|pas de|pas du|depourvu de|ni|zero|aucun) (?:du |de |le )?lait\b|\bcafe (?:court |long )?noir\b/.test(text);
    const milkAdded = /\b(avec (?:du |de |le |un peu de )?lait|un peu de lait|nuage de lait|(?:cafe|court|long|allonge|espresso|the|vert|noir) au lait)\b/.test(text)
      || /(?:^(?:oui |je veux |je voudrais )?|\bet )du lait\b/.test(text);
    const sugarFree = /\b(?:sans|pas (?:de|du)|ni|zero|aucun) (?:du |de |aucun |ajout de )?sucres?\b|\b(?:non|pas) sucre\b/.test(text);
    const mentionedAmounts = [...text.matchAll(explicitSugar)].map(match => countWords[match[1]] ?? Number(match[1]));
    if (mode === 'sucre' || mode === 'quantite') {
      const match = text.match(shortSugar);
      if (match) mentionedAmounts.push(countWords[match[1]] ?? Number(match[1]));
    }
    if (sugarFree) mentionedAmounts.push(0);
    const uniqueAmounts = [...new Set(mentionedAmounts)];
    const unclearSugar = uniqueAmounts.length > 1 || negatedQuantity.test(text) || /\b(beaucoup|un peu) de sucre\b|\bbeaucoup\b/.test(text);
    const sugar = unclearSugar ? null : uniqueAmounts[0] ?? null;
    return {
      text, intensity, families: families(text), yes: affirmative.test(text), no: negative.test(text),
      order: orderWords.test(text) || /^(?:(?:bonjour|ao|babin) )?(?:un|une|du|de la)\b/.test(text),
      change: switchWords.test(text),
      compare: compare.test(text), menu: menuQuestion.test(text),
      repeat: /\b(repete|repeter|redis|redire|reformule|parle plus fort)\b/.test(text),
      cancel: refusal.test(text) && !/\b(?:annule pas|annuler pas|pas annuler)\b/.test(text),
      declinedDrink: /\b(?:pas (?:de|du|un|une)|sans|ni) (?:cafe|the|chocolat|cappuccino|espresso)\b/.test(text),
      allergy: /\b(?:allerg\w*|intoler\w*)\b/.test(text),
      milk: milkFree === milkAdded ? null : milkAdded,
      unclearMilk: milkFree && milkAdded,
      specialMilk: /\b(?:vegetal|sans lactose|soja|avoine|amande)\b/.test(text),
      sugar,
      sugarRequested: /\b(?:avec (?:du )?sucre|du sucre|sucre ajoute)\b|^sucre$/.test(text) && !sugarFree,
      unclearSugar,
      substituteSugar: /\b(miel|edulcorant|stevia)\b/.test(text),
      price: /\b(combien|prix|tarif|ca coute)\b/.test(text)
    };
  }

  const recipes = ['café court', 'café long', 'espresso', 'allongé', 'cappuccino', 'thé vert à la népita', 'thé noir au myrte', 'chocolat au lait', 'chocolat blanc', 'chocolat noir'];
  const milk = ['avec du lait', 'sans lait', 'un peu de lait', 'lait végétal', 'sans lactose'];
  const sugar = ['sans sucre', 'sans sucre ajouté', 'un sucre', 'deux sucres', 'trois sucres'];
  const approval = ['oui', 'non', 'je confirme', 'répète'];
  function hints(mode, pending) {
    const words = {
      lait: [...milk, ...sugar],
      sucre: [...sugar, 'avec du sucre'],
      quantite: sugar,
      cafe: [...recipes.slice(0, 5), 'doux', 'équilibré', 'corsé'],
      intensite: ['doux', 'équilibré', 'corsé', 'plus fort', 'moins fort'],
      the: ['Népita', 'myrte', 'thé vert', 'thé noir'],
      chocolat: recipes.slice(-3),
      confirmation: [...approval, ...milk, ...sugar, 'je veux modifier', 'la première', 'la deuxième'],
      modifier: ['change la boisson', 'change le sucre', 'change le lait', 'change l’intensité', 'plus corsé'],
      identiques: [...approval, 'les deux identiques', 'un court et un long'],
      paiement: ['je paie', 'simuler le paiement', 'annule', 'combien', 'j’ai déjà payé'],
      preparation: ['c’est prêt', 'dépêche-toi'],
      remerciement: ['je prends ma tasse', 'je prends mes deux tasses', 'je récupère ma boisson', 'merci', 'grazie', 'à prestu', 'autre boisson'],
      assistance: ['assistance']
    };
    return [...new Set([
      ...(pending ? approval : []),
      ...(words[mode] || [...recipes, 'deux cafés', 'deux cafés longs', 'doux', 'équilibré', 'corsé', ...milk, ...sugar, 'Aò', 'Bonghjornu', 'Aiò', 'Babin']),
      'annule', 'répète'
    ])];
  }

  const vocabulary = { clean, normalize, parse, recipe, hints, splitDrinks };
  if (typeof module !== 'undefined') module.exports = vocabulary;
  else root.BaristuParoles = vocabulary;
})(typeof window !== 'undefined' ? window : globalThis);
