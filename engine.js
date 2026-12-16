/* U Baristu — parcours de commande et répliques de la machine. */
(function (root) {
  const paroles = typeof module !== 'undefined' ? require('./paroles.js') : root.BaristuParoles;
  const { clean, parse, recipe, splitDrinks } = paroles;
  const maxSugar = 3;
  const quantities = ['sans sucre ajouté', 'avec un sucre', 'avec deux sucres', 'avec trois sucres'];
  const menus = { cafe: { name: 'café', first: 'court' }, the: { name: 'thé', first: 'nepita' }, chocolat: { name: 'chocolat', first: 'au lait' } };
  const names = {
    court: 'café court', long: 'café long', cappuccino: 'cappuccino',
    nepita: 'thé vert à la népita', myrte: 'thé noir au myrte',
    'au lait': 'chocolat au lait', blanc: 'chocolat blanc', noir: 'chocolat noir'
  };
  const intros = {
    court: 'Un café court ! Deux gorgées et ça repart.',
    long: 'Un café long ! On prend son temps, ici.',
    cappuccino: 'Aò, monsieur veut de la mousse !',
    nepita: 'La népita, ça sent le maquis !',
    myrte: 'Le myrte ! Du caractère, comme nous.',
    'au lait': 'Un chocolat au lait, le réconfort dans une tasse !',
    blanc: 'Un chocolat blanc ! C’est déjà bien doux.',
    noir: 'Un chocolat noir, ça a du caractère !'
  };
  const comparisons = {
    cafe: 'Le court est concentré, le long plus allongé, le cappuccino avec du lait et de la mousse.',
    the: 'Le vert à la népita est frais et mentholé, le noir au myrte plus intense.',
    chocolat: 'Au lait pour la douceur, blanc pour un goût plus sucré, noir pour un cacao plus intense.'
  };
  const greeting = 'Bonghjornu ! Un café, un thé ou un chocolat chaud ? Parle après le signal.';
  const recapStart = 'Bon, on récapitule avant que tu changes d’avis.';
  const recapEnd = 'Tu confirmes ou tu veux modifier ?';
  const intensityLines = { doux: 'Intensité douce.', 'équilibré': 'Intensité équilibrée.', 'corsé': 'Intensité corsée.' };
  const sugarLines = {
    1: 'Ça marche, je te mets 1 sucre.',
    2: 'Ça marche, je te mets 2 sucres.',
    3: 'Ça marche, je te mets 3 sucres.'
  };
  const noStock = 'È bè, j’ai pas ça en réserve !';
  const maxSugarLine = 'Aò, tu prépares des canistrelli ou quoi ? Trois maximum !';
  const waitPayment = 'Pour simuler le paiement, dis « je paie » ou « annule ».';
  const preparationLine = 'Perfettu, c’est payé ! Patience, même le maquis ne pousse pas en cinq secondes !';
  const preparationWait = 'Tranquillu ! Profites-en pour admirer le paysage.';
  const readyLine = 'Eccu ! Ta boisson est prête, attention, c’est chaud ! Régale-toi !';
  const readyPair = 'Eccu ! Tes deux boissons sont prêtes. Attention, c’est chaud !';
  const takeOne = 'Dis « je prends ma tasse » pour la récupérer.';
  const takeBoth = 'Dis « je prends mes deux tasses » pour les récupérer.';
  const remindBoth = 'Aò, n’oublie pas tes deux tasses !';
  const questions = {
    approche: 'J’ai du café, du thé ou du chocolat chaud. Qu’est-ce qu’il te faut ?',
    cafe: 'Il te faudrait quoi comme café : court, long ou cappuccino ?',
    intensite: 'Ton café, tu le préfères doux, équilibré ou corsé ?',
    identiques: 'Tu veux les deux boissons identiques ?',
    the: 'Tu veux un thé vert à la népita ou un thé noir au myrte ?',
    chocolat: 'Tu veux un chocolat au lait, blanc ou noir ?',
    lait: 'Tu le veux avec ou sans lait ?',
    sucre: 'Tu veux du sucre ? Un, deux, trois ou pas du tout ?',
    quantite: 'Un, deux ou trois sucres ?',
    modifier: 'Qu’est-ce que tu veux changer ? La boisson, le lait, le sucre ou l’intensité du café ?',
    paiement: 'Le lecteur sans contact est prêt. Dis « je paie » pour simuler le paiement.',
    remerciement: 'Tu veux autre chose ?'
  };
  const chocolateQuestion = 'Sans sucre ajouté, ça te va ?';
  const prices = { court: 1, long: 1.2, cappuccino: 1.8, nepita: 1.5, myrte: 1.5, 'au lait': 1.7, blanc: 1.7, noir: 1.7 };
  const takesMilk = type => type === 'court' || type === 'long';
  const validSugar = n => Number.isInteger(n) && n >= 0 && n <= maxSugar;

  class Machine {
    constructor(emit) {
      this.emit = emit;
      this.reset();
    }

    reset() {
      this.mode = 'veille';
      this.order = { family: null, type: null, milk: null, sugar: null };
      this.errors = 0;
      this.silences = 0;
      this.pending = null;
      this.paid = false;
      this.retrieved = false;
      this.chocolateDefault = false;
      this.requestedSugar = false;
      this.requestedMilkAlternative = false;
      this.cart = null;
      this.currentItem = 0;
      this.servedCount = 0;
      this.identicalCups = false;
      this.basketEdit = null;
      this.editingItem = false;
    }

    say(text, audio = undefined) {
      this.emit({ kind: 'speech', text, audio });
    }

    event(name) {
      this.emit({ kind: 'action', name, order: { ...this.order }, orders: this.orders.map(item => ({ ...item })), paid: this.paid });
    }

    go(mode) {
      this.mode = mode;
      this.errors = 0;
      this.silences = 0;
      this.pending = null;
      this.event('mode');
    }

    ask() {
      if (this.pending) this.say(this.pending.question);
      else if (this.basketEdit) this.say('Quelle tasse tu veux modifier, la première ou la deuxième ?');
      else if (this.mode === 'confirmation') {
        const parts = this.orders.map(item => this.itemSummary(item));
        if (parts.length === 1 && !this.order.intensity) return this.say(`Alors, ${parts[0]}. C’est bien ça ?`);
        const clips = this.orders.flatMap(item => {
          const { intensity, ...recipe } = item;
          const name = this.itemSummary(recipe) + '.';
          return intensity ? [name, intensityLines[intensity]] : [name];
        });
        this.say(`${recapStart} ${parts.join(' et ')}. ${recapEnd}`,
          [recapStart, ...clips, recapEnd]);
      }
      else if (this.mode === 'remerciement' && !this.retrieved) this.say(this.remaining === 2 ? takeBoth : takeOne);
      else if (this.mode === 'sucre' && this.chocolateDefault) this.say(chocolateQuestion);
      else if (this.mode === 'cafe' && this.order.milk === false) this.say('Sans lait, tu préfères un café court ou long ?');
      else this.say(questions[this.mode] || 'Tu peux répéter ?');
    }

    propose(kind, value, question) {
      this.pending = { kind, value, question };
      this.ask();
    }

    presence() {
      if (this.mode !== 'veille') return;
      this.reset();
      this.go('approche');
      this.event('presence');
    }

    cancel() {
      this.say('Bon, à prestu !');
      this.event('annulation');
      this.reset();
      this.event('mode');
    }

    summary() {
      return this.orders.map(item => this.itemSummary(item)).join(' et ');
    }

    itemSummary(item) {
      const { family, type, milk, sugar } = item;
      return [names[type] || menus[family]?.name, item.intensity, milk === null ? null : milk ? 'avec lait' : 'sans lait', quantities[sugar]]
        .filter(Boolean).join(', ');
    }

    get orders() {
      if (this.cart) return this.cart.map((draft, index) => index === this.currentItem ? this.order : draft.order);
      return this.order.family ? [this.order] : [];
    }

    get remaining() {
      return this.orders.length - this.servedCount;
    }

    snapshot(mode = this.mode) {
      return {
        order: { ...this.order },
        mode: mode === 'paiement' ? 'confirmation' : mode,
        pending: this.pending,
        chocolateDefault: this.chocolateDefault,
        requestedSugar: this.requestedSugar,
        requestedMilkAlternative: this.requestedMilkAlternative
      };
    }

    useDraft(draft, mode = draft.mode) {
      const { order, pending, chocolateDefault, requestedSugar, requestedMilkAlternative } = draft;
      Object.assign(this, { order: { ...order }, chocolateDefault, requestedSugar, requestedMilkAlternative });
      this.go(mode);
      this.pending = mode === draft.mode ? pending : null;
    }

    startBasket(request) {
      const { append, identical, parts = [] } = request;
      if (request.tooMany || append && this.orders.length + parts.length > 2) {
        this.say('Je peux préparer deux boissons maximum par commande.');
        return;
      }
      if (parts.some(part => part.families.length !== 1 || part.declinedDrink)) {
        this.say('Dis-moi quelle boisson tu veux pour chaque tasse.');
        this.ask();
        return;
      }

      const drafts = [];
      for (const part of parts) {
        const responses = [];
        const draft = new Machine(event => { if (event.kind === 'speech') responses.push(event.text); });
        draft.startFamily(part.families[0], part);
        if (draft.mode === 'veille') {
          for (const response of responses) if (response !== 'Bon, à prestu !') this.say(response);
          this.cancel();
          return;
        }
        drafts.push(draft.snapshot());
      }

      if (append && this.order.family) drafts.unshift(this.snapshot());
      this.basketEdit = null;
      this.editingItem = false;
      if (drafts.length === 1) {
        this.useDraft(drafts[0]);
        this.ask();
        return;
      }
      this.cart = drafts;
      this.identicalCups = identical && Boolean(drafts[0].order.type || /\bidentiques?\b/.test(parts[0].text));
      if (identical && !this.identicalCups) {
        this.currentItem = 0;
        this.useDraft(drafts[0], 'identiques');
        this.ask();
        return;
      }
      this.advanceBasket();
    }

    advanceBasket() {
      this.editingItem = false;
      const next = this.cart.findIndex(draft => draft.mode !== 'confirmation');
      if (next === -1) {
        this.currentItem = 0;
        this.useDraft(this.cart[0]);
      } else {
        this.currentItem = next;
        this.useDraft(this.cart[next]);
        if (!this.identicalCups) this.say(next === 0 ? 'Pour la première tasse.' : 'Pour la deuxième tasse.');
      }
      this.ask();
    }

    basketChange(speech) {
      const { text, families } = speech;
      const first = /\b(premiere|premier|tasse 1|boisson 1)\b/.test(text);
      const second = /\b(deuxieme|second|seconde|tasse 2|boisson 2)\b/.test(text);
      if (first === second) {
        if (!this.basketEdit) this.say(questions.modifier);
        this.basketEdit = { speech };
        this.go('modifier');
        this.ask();
        return;
      }

      // Si une tasse change de recette pendant la correction, sa nouvelle
      // question reste prioritaire, même si l’autre tasse est annulée.
      const currentMode = ['modifier', 'identiques', 'paiement'].includes(this.mode)
        ? this.cart[this.currentItem].mode : this.mode;
      this.cart[this.currentItem] = this.snapshot(currentMode);
      const index = first ? 0 : 1;
      if (speech.cancel) {
        const kept = this.cart[1 - index];
        this.cart = this.basketEdit = null;
        this.editingItem = false;
        this.currentItem = 0;
        this.identicalCups = false;
        this.useDraft(kept);
        this.ask();
        return;
      }

      const itemRequest = speech.intensity || speech.sugar !== null || speech.milk !== null || families.length || /\b(lait|sucre|boisson|intensite)\b/.test(text)
        ? speech : this.basketEdit?.speech;
      this.basketEdit = null;
      this.identicalCups = false;
      this.editingItem = true;
      this.currentItem = index;
      this.useDraft(this.cart[index], itemRequest ? 'modifier' : 'confirmation');
      if (itemRequest && (itemRequest.intensity || itemRequest.sugar !== null || itemRequest.milk !== null || itemRequest.families.length || /\b(lait|sucre|boisson|intensite)\b/.test(itemRequest.text))) {
        this.modify(itemRequest, itemRequest.families[0]);
      } else {
        this.go('modifier');
        this.ask();
      }
    }

    startFamily(family, speech = parse('', this.mode)) {
      this.order = { family, type: null, milk: null, sugar: null };
      this.chocolateDefault = false;
      this.requestedSugar = false;
      this.requestedMilkAlternative = false;
      this.storeOptions(speech);
      const type = recipe(speech.text, family);
      if (type) this.select(type, speech);
      else {
        this.go(family);
        if (family === 'the' && /\bmenthe\b/.test(speech.text)) this.propose('type', 'nepita', 'Tu parles du thé vert à la népita ?');
        else this.ask();
      }
    }

    storeOptions(speech) {
      if (speech.intensity && this.order.family === 'cafe') this.order.intensity = speech.intensity;
      if (speech.milk !== null) this.order.milk = speech.milk;
      if (speech.specialMilk) this.requestedMilkAlternative = true;
      else if (speech.milk !== null) this.requestedMilkAlternative = false;
      if (validSugar(speech.sugar)) {
        this.order.sugar = speech.sugar;
        this.requestedSugar = false;
      } else if (speech.sugarRequested || speech.unclearSugar || speech.sugar !== null) {
        this.requestedSugar = true;
        this.order.sugar = null;
      }
    }

    select(type, speech = parse('', this.mode)) {
      this.pending = null;
      this.chocolateDefault = false;
      this.storeOptions(speech);
      const family = this.order.family;
      if (type === 'cappuccino' && this.order.milk === false) {
        this.say('Sans lait, c’est plus vraiment un cappuccino !');
        this.order.type = null;
        this.go('cafe');
        this.ask();
        return;
      }
      if (family === 'chocolat' && (this.order.milk === false || this.requestedMilkAlternative)) {
        this.say(type === 'noir'
          ? 'Je ne peux pas garantir une recette sans lait ni traces de lait.'
          : 'Cette recette contient du lait. Je ne peux pas garantir l’absence de traces.');
        this.cancel();
        return;
      }
      const teaWithMilk = family === 'the' && (this.order.milk === true || this.requestedMilkAlternative);
      this.order.type = type;
      if (!takesMilk(type)) this.order.milk = null;
      if (family === 'chocolat') this.say(intros[type]);
      if (takesMilk(type) && this.order.milk === null && this.order.sugar !== null && !this.requestedMilkAlternative && !speech.unclearMilk) {
        this.order.milk = false;
      }
      if (teaWithMilk) {
        this.go('sucre');
        this.proposeTeaNature();
        return;
      }
      if (takesMilk(type) && (this.order.milk === null || this.requestedMilkAlternative || speech.unclearMilk)) {
        this.go('lait');
        if (this.requestedMilkAlternative) this.proposeMilkFree();
        else this.ask();
        return;
      }
      if (this.order.sugar !== null) this.confirm();
      else {
        this.chocolateDefault = family === 'chocolat' && !this.requestedSugar;
        this.go(this.requestedSugar ? 'quantite' : 'sucre');
        if (speech.sugar > maxSugar) this.say(maxSugarLine);
        this.ask();
      }
    }

    replaceType(type, speech) {
      const sugar = this.order.sugar;
      this.order.milk = this.order.sugar = null;
      this.requestedSugar = false;
      this.requestedMilkAlternative = false;
      if (this.order.family === 'the' && speech.sugar === null && !speech.sugarRequested && !speech.unclearSugar && sugar !== null) {
        this.order.sugar = sugar;
      }
      this.say('Aò, on change de programme !');
      this.select(type, speech);
    }

    afterMilk() {
      if (this.order.sugar !== null) this.confirm();
      else {
        this.go(this.requestedSugar ? 'quantite' : 'sucre');
        this.ask();
      }
    }

    confirm() {
      const { family, type, sugar, milk } = this.order;
      if (!type || !validSugar(sugar) || (takesMilk(type) && milk === null)) {
        this.go(!type ? family || 'approche' : takesMilk(type) && milk === null ? 'lait' : 'sucre');
        return this.ask();
      }
      if (this.cart) {
        const completed = this.snapshot('confirmation');
        completed.pending = null;
        this.cart[this.currentItem] = completed;
        if (this.identicalCups) this.cart[1 - this.currentItem] = { ...completed, order: { ...completed.order } };
        this.advanceBasket();
        return;
      }
      this.go('confirmation');
      this.ask();
    }

    proposeMilkFree() {
      this.say(noStock);
      this.propose('milk', null, 'Je n’ai que du lait classique. Sans lait, ça te va ?');
    }

    proposeTeaNature() {
      const message = this.order.type === 'myrte'
        ? 'Pas de lait prévu pour celui-là. Tu le veux nature ?'
        : 'Je ne propose pas de lait dans ce thé. Tu le veux nature ?';
      this.propose('keep', null, message);
    }

    acceptProposal(speech) {
      if (!this.pending || !(speech.yes || (speech.no && /^(non|nan|pas du tout)(?: merci)?$/.test(speech.text)))) return false;
      const pending = this.pending;
      this.pending = null;
      this.errors = 0;
      if (!speech.yes) {
        if (pending.kind === 'keep') this.startFamily(this.order.family);
        else this.ask();
        return true;
      }
      if (pending.kind === 'family') this.startFamily(pending.value.family, pending.value.speech);
      if (pending.kind === 'type') this.select(pending.value);
      if (pending.kind === 'keep') {
        this.requestedMilkAlternative = false;
        if (this.mode === 'lait') this.ask();
        else if (this.order.sugar !== null) this.confirm();
        else {
          this.chocolateDefault = false;
          this.go(this.requestedSugar ? 'quantite' : 'sucre');
          this.ask();
        }
      }
      if (pending.kind === 'milk') this.chooseMilk(false);
      if (pending.kind === 'sugar') this.chooseSugar(0);
      return true;
    }

    error() {
      this.errors++;
      const clarifications = {
        approche: questions.approche,
        confirmation: 'Dis oui pour confirmer, modifier pour corriger, ou annule pour arrêter.',
        paiement: questions.paiement,
        the: 'Je t’ai pas compris, thé noir ou thé vert ?',
        cafe: 'Je t’ai pas compris, court, long ou cappuccino ?'
      };
      if (this.errors > 1 && clarifications[this.mode]) this.say(clarifications[this.mode]);
      else {
        this.say('Pardon, j’ai pas compris. Tu peux répéter, s’il te plaît ?');
        if (this.errors > 1) this.ask();
      }
    }

    silence() {
      if (['veille', 'preparation', 'assistance'].includes(this.mode)) return;
      if (this.mode === 'paiement') {
        if (++this.silences === 1) this.say(waitPayment);
        else this.cancel();
        return;
      }
      if (this.mode === 'remerciement') {
        if (this.retrieved) this.returnToIdle();
        else this.say(this.remaining === 2 ? remindBoth : 'Aò, n’oublie pas ta tasse !');
        return;
      }
      this.silences++;
      if (this.silences === 1) {
        this.say('Aò, ne sois pas timide, dis-moi ce qu’il te faut.');
        if (this.mode !== 'approche' || this.pending) this.ask();
      } else if (this.silences === 2 && this.mode === 'approche' && !this.pending) {
        this.say('Babin, tu dors debout ? Je te conseille un café pour te réveiller.');
      } else this.returnToIdle();
    }

    payment(accepted) {
      if (this.mode !== 'paiement' || this.paid) return;
      if (!accepted) {
        this.say('Aò, le paiement n’est pas passé. Tu peux réessayer.');
        return;
      }
      this.paid = true;
      this.go('preparation');
      this.say(preparationLine);
      this.event('prepare');
    }

    ready() {
      if (this.mode !== 'preparation' || !this.paid) return;
      this.go('remerciement');
      this.say(this.remaining === 2 ? readyPair : readyLine);
      this.ask();
      this.event('ready');
    }

    failure() {
      if (this.mode !== 'preparation') return;
      this.go('assistance');
      this.say('Aò, j’ai un souci, je n’ai pas pu te servir. Contacte l’assistance pour le paiement.');
      this.event('failure');
    }

    retrieve(both = false) {
      if (this.mode !== 'remerciement' || this.retrieved) return;
      // Les deux buses fonctionnent ensemble. Seul le retrait peut se faire en deux temps.
      this.servedCount += both ? this.remaining : 1;
      this.retrieved = this.remaining === 0;
      if (!this.retrieved) this.say('Et voilà ! Il te reste une tasse à récupérer.');
      this.ask();
      this.event('retrait');
    }

    returnToIdle() {
      this.reset();
      this.event('mode');
    }

    leave() {
      if (this.mode === 'preparation') this.say('Ta boisson arrive, ne pars pas trop loin !');
      else if (this.mode === 'remerciement') {
        if (this.retrieved) this.returnToIdle();
        else this.say(this.remaining === 2 ? remindBoth : 'Aò, n’oublie pas ta tasse !');
      } else if (this.mode === 'approche' && !this.order.family && !this.pending) {
        this.returnToIdle();
      } else if (this.mode !== 'veille' && this.mode !== 'assistance') {
        this.say('Ne t’en va pas, tu n’as pas fini ta commande !');
        this.cancel();
      }
    }

    afterService(speech, family) {
      const { text } = speech;
      if (/\b(pas ma commande|probleme|mauvaise boisson|pas la bonne)\b/.test(text)) {
        this.go('assistance');
        this.say('Aò, désolé ! Contacte l’assistance.');
      } else if (/\b(autre|encore)\b/.test(text) || family) {
        if (!this.retrieved) this.say(this.remaining === 2 ? remindBoth : 'Récupère d’abord ta tasse, chef !');
        else {
          this.reset();
          this.go('approche');
          this.say('Encore ? Eh bé, c’est reparti !');
          if (family) this.startFamily(family, speech);
          else this.ask();
        }
      } else if (/\b(merci|grazie|au revoir|delicieux|c est bon|a prestu)\b/.test(text)) {
        if (/\b(merci|grazie)\b/.test(text)) this.say('Di nunda ! Reviens quand tu veux.');
        else if (/\b(delicieux|c est bon)\b/.test(text)) this.say('Aò, tu vois, j’ai du talent !');
        else this.say('À prestu, babin !');
        if (this.retrieved) this.returnToIdle();
        else this.say(this.remaining === 2 ? remindBoth : 'N’oublie pas ta tasse !');
      } else if (speech.repeat) this.ask();
      else this.error();
    }

    atPayment(speech, family) {
      const { text } = speech;
      if (speech.repeat || speech.price) {
        this.announcePrice();
      } else if (/\b(especes|monnaie|liquide|telephone|portable|montre|paye|paiement|payement|carte|payer)\b/.test(text)) {
        this.ask();
      } else if (speech.change || family || speech.intensity || speech.sugar !== null || speech.milk !== null) {
        if (this.cart) return this.basketChange(speech);
        this.go('modifier');
        if (family || speech.intensity || speech.sugar !== null || speech.milk !== null) this.modify(speech, family);
        else this.ask();
      } else if (/\bsans contact\b/.test(text)) this.ask();
      else this.error();
    }

    price() {
      const cents = this.orders.reduce((sum, item) => sum + Math.round(prices[item.type] * 100), 0);
      return (cents / 100).toFixed(2).replace('.', ',');
    }

    announcePrice() {
      const total = `Ça te fait ${this.price()} €.`;
      this.say(total + ' ' + questions.paiement, [total, questions.paiement]);
    }

    suggest(family) {
      const chosen = family || 'cafe';
      const first = menus[chosen].first;
      if (family) this.propose('type', first, `Je te propose ${names[first]}. Ça te va ?`);
      else this.propose('family', { family: chosen, speech: parse(names[first]) }, 'Il te faut un café ? Je te sers si tu veux.');
    }

    approach(speech, family) {
      const { text } = speech;
      if (speech.menu) this.ask();
      else if (/\b(je (?:ne )?sais pas|j hesite|peu importe|conseille|recommande)\b/.test(text)) this.suggest(null);
      else if (family) {
        if (speech.order || text === clean(menus[family].name) || recipe(text, family)) {
          this.startFamily(family, speech);
        } else {
          const label = menus[family].name;
          this.propose('family', { family, speech }, `Il te faut un ${label} ? Je te sers si tu veux.`);
        }
      } else if (/\b(bonjour|salut)\b/.test(text)) this.say(greeting);
      else if (/\b(a besoin|besoin|veux|voudrais)\b.*\bboisson\b/.test(text)) this.say(questions.approche);
      else if (/\b(jus|soda|biere|matcha|tisane|latte|ristretto|moka)\b/.test(text)) {
        this.say(noStock);
        this.ask();
      }
      else if (/\bao\b/.test(text)) this.say('Aò, une petite soif ?');
      else if (/\bbabin\b/.test(text)) this.say('Babin, il te faut quelque chose ?');
      else this.error();
    }

    chooseRecipe(speech, family) {
      if (speech.compare || /\bc est quoi\b/.test(speech.text) && !recipe(speech.text, family)) {
        this.say(comparisons[family]);
        this.ask();
        return;
      }
      if (family === 'the' && /\bmenthe\b/.test(speech.text)) {
        this.propose('type', 'nepita', 'Tu parles du thé vert à la népita ?');
        return;
      }
      if (/\b(peu importe|comme tu veux|choisis|je (?:ne )?sais pas|j hesite|conseille)\b/.test(speech.text)) {
        this.suggest(family);
        return;
      }
      const choice = recipe(speech.text, family);
      if (choice) this.select(choice, speech);
      else if (speech.intensity || speech.milk !== null || speech.sugar !== null || speech.sugarRequested) {
        this.storeOptions(speech);
        this.ask();
      } else this.error();
    }

    modify(speech, family) {
      const { text } = speech;
      if (this.order.family === 'cafe' && (!family || family === 'cafe')) {
        if (speech.intensity) {
          this.order.intensity = speech.intensity;
          if (!recipe(text, 'cafe') && speech.milk === null && speech.sugar === null && !speech.sugarRequested)
            return this.confirm();
        } else if (/\bintensite\b/.test(text)) {
          this.go('intensite');
          return this.ask();
        }
      }
      if (family && (speech.change || speech.order || recipe(text, family))) {
        const newType = recipe(text, family);
        if (family === 'the' && family === this.order.family && newType && newType !== this.order.type) {
          this.replaceType(newType, speech);
          return;
        }
        this.startFamily(family, speech);
        return;
      }
      const choice = recipe(text, this.order.family);
      if (speech.change && choice && choice !== this.order.type) {
        this.replaceType(choice, speech);
        return;
      }
      if (/\b(?:boisson|recommence)\b/.test(text)) {
        this.order = { family: null, type: null, milk: null, sugar: null };
        this.go('approche');
        this.ask();
        return;
      }
      if ((/\blait\b/.test(text) || speech.specialMilk) && !takesMilk(this.order.type)) {
        if ((speech.milk === false || speech.specialMilk) && this.order.family !== 'the') {
          this.go('sucre');
          this.inSugar(speech);
        } else {
          this.say('Le choix du lait n’est pas disponible pour cette recette.');
          this.ask();
        }
        return;
      }
      if (speech.milk !== null || speech.sugar !== null || speech.unclearSugar) {
        if (speech.milk !== null) this.order.milk = speech.milk;
        if (speech.sugar > maxSugar || speech.unclearSugar) {
          this.chocolateDefault = false;
          this.go('quantite');
          this.inSugar(speech);
        } else if (validSugar(speech.sugar)) {
          this.order.sugar = speech.sugar;
          this.confirm();
        } else this.confirm();
        return;
      }
      if (/\b(?:plus|moins) de sucres?\b/.test(text) || speech.sugarRequested) {
        this.chocolateDefault = false;
        this.go('quantite');
        this.ask();
      } else if (/\bsucres?\b/.test(text)) {
        this.chocolateDefault = false;
        this.go('sucre');
        this.ask();
      } else if (/\blait\b|\blactose\b/.test(text)) {
        this.go('lait');
        if (speech.specialMilk) this.proposeMilkFree();
        else this.ask();
      } else if (speech.no || speech.change || /\boui mais\b/.test(text)) {
        this.go('modifier');
        this.ask();
      } else this.error();
    }

    chooseMilk(value) {
      this.order.milk = value;
      this.requestedMilkAlternative = false;
      this.say(value ? 'Un nuage de lait, ça marche !' : 'Nature, comme il faut !');
      this.afterMilk();
    }

    inMilk(speech) {
      const { text } = speech;
      if (speech.sugar !== null || speech.sugarRequested || speech.unclearSugar) this.storeOptions(speech);
      if (speech.sugar > maxSugar) this.say(maxSugarLine);
      if (speech.specialMilk) this.proposeMilkFree();
      else if (/\bpeu importe\b/.test(text)) this.propose('milk', null, 'Je te le propose sans lait. Ça te va ?');
      else if (this.order.type === 'court' && /\b(double|plus fort|moins fort)\b/.test(text)) {
        this.propose('keep', null, 'Je ne propose que le café court classique. Ça te va ?');
      } else if (this.order.type === 'long' && /\b(plus long|moins d eau|plus d eau)\b/.test(text)) {
        this.propose('keep', null, 'Je n’ai que la recette du café long. Tu le gardes ?');
      } else if (speech.unclearMilk) this.ask();
      else if (speech.milk !== null) this.chooseMilk(speech.milk);
      else if (speech.yes || text === 'lait') this.chooseMilk(true);
      else if (/^(?:non|nan|noir|nature|pas du tout)(?: merci)?$/.test(text)) this.chooseMilk(false);
      else if (speech.sugar !== null || speech.sugarRequested || speech.unclearSugar) this.say('Je note pour le sucre. Et le lait ?');
      else this.error();
    }

    chooseSugar(value) {
      this.order.sugar = value;
      this.requestedSugar = false;
      if (value > 0) this.say(sugarLines[value]);
      this.confirm();
    }

    inSugar(speech) {
      const { text } = speech;
      const { family, type } = this.order;
      if (/\b(?:c est quoi|qu est ce que|explique)\b/.test(text) && /\b(nepita|myrte)\b/.test(text) && family === 'the') {
        const description = /\bnepita\b/.test(text)
          ? 'Une plante aromatique au goût mentholé, bien de chez nous. Tu le gardes ?'
          : 'Une plante aromatique du maquis, ici pour parfumer ton thé. Tu le gardes ?';
        this.propose('keep', null, description);
        return;
      }
      if (family === 'the' && (speech.milk === true || speech.specialMilk)) return this.proposeTeaNature();
      if (family === 'the' && speech.milk === false && speech.sugar === null) {
        this.say('Pas de lait prévu pour celui-là.');
        this.ask();
        return;
      }
      if (family === 'chocolat' && (speech.milk === false || speech.specialMilk)) {
        this.say(type === 'noir' ? 'Je ne peux pas garantir une recette sans lait ni traces de lait.'
          : 'Cette recette contient du lait. Je ne peux pas garantir l’absence de traces.');
        this.cancel();
        return;
      }
      if (type === 'cappuccino' && (speech.milk === false || speech.specialMilk)) {
        this.order.type = null;
        this.order.milk = false;
        this.say('Sans lait, c’est plus vraiment un cappuccino !');
        this.go('cafe');
        this.ask();
        return;
      }
      if (type === 'cappuccino' && /\b(?:plus|moins) de (?:mousse|lait)\b/.test(text)) {
        this.propose('keep', null, 'Je garde la recette habituelle, chef ! Ça te va ?');
        return;
      }
      if (takesMilk(type) && speech.milk !== null) this.order.milk = speech.milk;
      if (speech.sugar > maxSugar || speech.substituteSugar || speech.unclearSugar) {
        this.chocolateDefault = false;
        this.go('quantite');
        if (speech.substituteSugar) this.say(noStock);
        if (speech.sugar > maxSugar) this.say(maxSugarLine);
        this.ask();
      } else if (validSugar(speech.sugar)) this.chooseSugar(speech.sugar);
      else if (/^sans(?: merci)?$/.test(text)) this.chooseSugar(0);
      else if (this.chocolateDefault ? speech.yes : /^(non|nan|pas du tout)(?: merci)?$/.test(text)) this.chooseSugar(0);
      else if (/\bpeu importe\b/.test(text)) this.propose('sugar', null, 'Je te le propose sans sucre ajouté. Ça te va ?');
      else if (speech.sugarRequested || /^avec(?: merci)?$/.test(text) || (this.chocolateDefault ? speech.no : speech.yes)) {
        this.chocolateDefault = false;
        this.go('quantite');
        this.ask();
      } else if (takesMilk(type) && speech.milk !== null) this.ask();
      else this.error();
    }

    input(raw) {
      const speech = parse(raw, this.mode);
      const { text, families } = speech;
      if (!text) return;
      const family = families[0];
      this.silences = 0;

      if (this.mode === 'preparation') {
        this.say(speech.cancel || speech.change ? 'C’est déjà payé et lancé. Je ne peux plus modifier cette commande.'
          : preparationWait);
        return;
      }
      if (this.mode === 'assistance') return this.say('Contacte l’assistance pour vérifier ta commande.');
      if (this.mode === 'remerciement') return this.afterService(speech, family);
      if (speech.allergy) {
        this.say('Je ne peux pas garantir l’absence de traces. Mieux vaut ne pas commander.');
        return this.cancel();
      }
      if (speech.cancel && this.cart && /\b(premiere|premier|deuxieme|second|seconde|tasse [12]|boisson [12])\b/.test(text)) return this.basketChange(speech);
      if (speech.cancel || ((this.mode === 'veille' || this.mode === 'approche') && /^(non|nan) merci$/.test(text))) return this.cancel();
      if (this.mode === 'veille') this.presence();
      if (speech.repeat && this.mode !== 'paiement') return this.ask();
      if (speech.menu && this.mode === 'approche') return this.ask();
      if (speech.compare && menus[this.mode]) return this.chooseRecipe(speech, this.mode);
      if (speech.compare && this.mode !== 'paiement' && this.order.family) {
        this.say(comparisons[this.order.family]);
        this.ask();
        return;
      }
      if (this.mode === 'confirmation' && this.order.family === 'the'
        && /\b(?:c est quoi|qu est ce que|explique)\b/.test(text) && /\b(nepita|myrte)\b/.test(text)) {
        this.say('Une plante aromatique du maquis, bien de chez nous.');
        this.ask();
        return;
      }
      if (speech.declinedDrink) {
        this.ask();
        return;
      }
      if (this.mode === 'identiques' && (speech.yes || speech.no)) {
        this.identicalCups = speech.yes;
        this.advanceBasket();
        return;
      }
      const doubleOrder = ['confirmation', 'paiement'].includes(this.mode) &&
        /^(?:finalement |au final )?(?:j en (?:voudrais|veux|prends)|je (?:vais|veux|voudrais) en prendre|donne moi en|fais en) (?:deux|2)(?: identiques)?(?: merci)?$/.test(text);
      if (!this.cart && this.order.type &&
          (doubleOrder || /\b(?:la meme|le meme|une deuxieme identique|un deuxieme identique)\b/.test(text))) {
        const { type, milk, sugar, intensity } = this.order;
        const milkOption = speech.milk ?? milk;
        const sugarOption = speech.sugar ?? sugar;
        const drink = parse([
          names[type], speech.intensity || intensity || '',
          milkOption === null ? '' : milkOption ? 'avec du lait' : 'sans lait',
          sugarOption === null ? '' : `${sugarOption} sucres`,
          speech.specialMilk ? 'lait végétal' : ''
        ].join(' '));
        return this.startBasket({ append: true, parts: [drink] });
      }
      const grouped = splitDrinks(raw, this.order.family);
      if (grouped) return this.startBasket(grouped);
      if (families.length > 1) {
        this.say('Dis-moi quelle boisson tu veux pour chaque tasse.');
        this.ask();
        return;
      }

      if (this.cart && this.mode === 'modifier' && this.basketEdit && !this.editingItem) return this.basketChange(speech);

      if (this.mode === 'paiement') return this.atPayment(speech, family);
      if (this.acceptProposal(speech)) return;
      if (this.mode === 'approche') return this.approach(speech, family);
      if (this.mode === 'confirmation' && speech.yes) {
        this.go('paiement');
        this.announcePrice();
        return;
      }
      if (this.cart && this.mode === 'confirmation') return this.basketChange(speech);
      if (this.mode === 'confirmation' || this.mode === 'modifier' || this.mode === 'intensite') return this.modify(speech, family);

      if (family && family !== this.order.family) {
        this.say('Eh bé, tu changes d’avis !');
        this.startFamily(family, speech);
        return;
      }
      if (menus[this.mode]) return this.chooseRecipe(speech, this.mode);
      const newType = recipe(text, this.order.family);
      if (newType && newType !== this.order.type && (speech.change || speech.order && family)) return this.replaceType(newType, speech);
      if (this.order.family === 'cafe' && speech.intensity && ['lait', 'sucre', 'quantite'].includes(this.mode)) {
        this.order.intensity = speech.intensity;
        if (speech.sugar === null && speech.milk === null && !speech.sugarRequested) return this.ask();
      }
      if (this.mode === 'lait') return this.inMilk(speech);
      if (this.mode === 'sucre' || this.mode === 'quantite') return this.inSugar(speech);
      this.error();
    }

    // Le navigateur peut proposer plusieurs transcriptions. On teste une copie
    // du dialogue avant de toucher à la commande réelle.
    acceptsTranscript(text) {
      const copy = Object.assign(Object.create(Machine.prototype), this, {
        emit: () => {}, order: { ...this.order }, pending: this.pending && { ...this.pending },
        cart: this.cart?.map(draft => ({ ...draft, order: { ...draft.order } }))
      });
      let recognized = true;
      copy.error = () => { recognized = false; };
      copy.input(text);
      return recognized;
    }
  }

  const baristu = { Machine, clean, prices, names, greeting, maxSugar };
  if (typeof module !== 'undefined') module.exports = baristu;
  else root.Baristu = baristu;
})(typeof window !== 'undefined' ? window : globalThis);
