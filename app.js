/* U Baristu — dialogue vocal et capteurs de démonstration. */
(() => {
  const $ = (id) => document.getElementById(id);
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const { configurePhrases, transcription, serviceAction, isPlayback } = BaristuEcoute;
  const machine = new Baristu.Machine(onEvent);
  function notice(message) {
    if (!message) demonstration.classList.remove('audio-error');
    $('notice').textContent = message;
    demonstration.classList.toggle('issue', !!message);
  }
  const voice = new BaristuVoice(message => {
    demonstration.classList.add('audio-error');
    notice(message);
  });
  const demonstration = $('demonstration');
  const immersive = !!$('world');
  const bar = immersive && window.BaristuBar ? new BaristuBar() : null;
  let bellDelay = 0, greetingTimer;
  const directed = immersive && !!window.opener && location.origin !== 'null' && new URLSearchParams(location.search).has('regie');
  let signalPending = false;
  let view,
    muted = false;
  let active = false, visiting = false, disabled = false;
  let recognition = null, micReady = false;
  let speaking = false;
  let previewing = false;
  let speechInProgress = false;
  let allowHints = true;
  let localSpeech = false;
  const LocalRecognition = window.BaristuLocalRecognition;
  let useLocal = !Recognition && LocalRecognition.supported;
  let microphoneRetries = 0, localReady = false;
  let silenceTimer, restartTimer, prepTimer, settleTimer, watchdog;
  const queue = [];
  let farewellTimer;

  function log(kind, text) {
    if (immersive) return;
    const li = document.createElement('li');
    li.className = kind;
    li.textContent = { user: 'Toi', speech: 'U Baristu', action: 'Action' }[kind] + ' · ' + text;
    $('log').append(li);
    $('log').scrollTop = $('log').scrollHeight;
  }

  function status(label, animated = false) {
    bar?.speech(speaking || speechInProgress);
    $('status').textContent = label;
    $('orb').classList.toggle('active', animated);
    demonstration.dataset.audio = speaking ? 'speaking' : animated ? 'listening' : 'idle';
    demonstration.dataset.listening = String(canListen() && micReady);
    $('mic').hidden = directed || active || (immersive && !visiting);
    $('stop').hidden = directed || !active || (immersive && !visiting);
    if (directed) window.opener.postMessage({
      from: 'baristu', mode: machine.mode, reply: $('reply').textContent, order: machine.summary(),
      ready: visiting && canListen() && micReady,
    }, location.origin);
    if (immersive) return;
    $('preview').classList.toggle('playing', speaking);
    $('previewLabel').textContent = speaking ? 'Arrêter la voix' : 'Écouter la voix';
  }

  function render() {
    const mode = machine.mode;
    demonstration.dataset.mode = mode;
    demonstration.classList.toggle('double-order', machine.orders.length === 2);
    demonstration.classList.toggle('first-collected', machine.servedCount > 0);
    demonstration.classList.toggle('cup-collected', machine.retrieved);
    if (!immersive)
      $('mode').textContent =
        {
          approche: 'Accueil',
          cafe: 'Café',
          the: 'Thé',
          quantite: 'Quantité de sucre',
          remerciement: 'Remerciement',
          preparation: 'Préparation',
          veille: 'Veille',
          confirmation: 'Confirmation',
          paiement: 'Paiement',
          modifier: 'Modification',
          lait: 'Lait',
          sucre: 'Sucre',
          chocolat: 'Chocolat',
          assistance: 'Assistance',
          identiques: 'Choix des tasses',
          intensite: 'Intensité du café',
        }[mode] || mode;
    if (immersive) {
      if (visiting && !directed) renderChoices();
      $('sensor').textContent = {
        preparation: 'Préparation en cours', remerciement: machine.remaining === 2 ? 'Deux boissons prêtes' : 'Boisson prête'
      }[mode] || 'Machine en veille';
      return;
    }
    renderPrompt();
    const orders = machine.orders;
    if (orders.length > 1) {
      const list = document.createElement('ol');
      list.className = 'order-items';
      for (const [index, order] of orders.entries()) {
        const item = document.createElement('li');
        item.textContent = `Tasse ${index + 1} · ${machine.itemSummary(order) || 'À préciser'}`;
        list.append(item);
      }
      $('order').replaceChildren(list);
    } else $('order').textContent = machine.summary() || '—';
    $('total').hidden = !orders.length || !orders.every((order) => order.type);
    $('total').textContent = $('total').hidden ? '' : `Total simulé · ${machine.price()} €`;
    $('paid').textContent = machine.paid ? 'Accepté' : 'Non payé';
    $('accept').disabled = $('reject').disabled = mode !== 'paiement';
    $('fail').disabled = mode !== 'preparation';
    $('retrieve').disabled = mode !== 'remerciement' || machine.retrieved;
    $('retrieveBoth').hidden = $('retrieveBoth').disabled = mode !== 'remerciement' || machine.remaining !== 2;
  }

  // Le micro et le haut-parleur fonctionnent indépendamment.
  function canListen() {
    return active && !document.hidden && machine.mode !== 'assistance';
  }

  function clearSpeech() {
    clearTimeout(settleTimer);
    clearTimeout(watchdog);
    speechInProgress = false;
    voice.duck(false);
  }

  function stopRecognition() {
    clearTimeout(restartTimer);
    clearSpeech();
    micReady = false;
    demonstration.dataset.listening = 'false';
    const previous = recognition;
    recognition = null;
    try {
      previous?.abort();
    } catch {
      /* La session est déjà arrêtée. */
    }
  }

  function waitingForAnswer() {
    if (document.hidden || speaking || speechInProgress ||
        ['veille', 'preparation', 'assistance'].includes(machine.mode)) return false;
    return immersive ? visiting && !$('help').open : active;
  }

  function cancelSilence() {
    clearTimeout(silenceTimer);
    silenceTimer = null;
  }

  function armSilence() {
    cancelSilence();
    if (!waitingForAnswer()) return;
    silenceTimer = setTimeout(() => {
      silenceTimer = null;
      if (!waitingForAnswer()) return;
      machine.silence();
      render();
      if (immersive && machine.mode === 'veille') view.leave();
      else if (!speaking) armSilence();
    }, machine.silenceDelay);
  }

  function resumeRecognition(delay = 240) {
    clearTimeout(restartTimer);
    // Les relances suivent le dialogue, indépendamment de la connexion du micro.
    if (!silenceTimer) armSilence();
    if (!active) {
      if (!speaking) status(disabled ? 'Micro coupé' : 'Micro désactivé');
      return;
    }
    if (document.hidden) return status('Écoute suspendue');
    if (!canListen()) return status('Service arrêté');
    if (micReady) return readyToListen();
    status(speaking ? 'Petru parle' : 'Activation du micro…', speaking);
    if (recognition) return;
    restartTimer = setTimeout(startRecognition, delay);
  }

  function recognitionFailed(error) {
    stopRecognition();
    if (['network', 'unsupported', 'language-not-supported'].includes(error) && !useLocal && LocalRecognition.supported) {
      useLocal = true;
      resumeRecognition();
      return;
    }
    if (error === 'network' && microphoneRetries < 3) {
      resumeRecognition(650 * 2 ** microphoneRetries++);
      status('Reconnexion du micro…');
      return;
    }
    active = false;
    status('Micro indisponible');
    if (!silenceTimer) armSilence();
    const messages = {
      local: 'Écoute locale indisponible. Vérifie le chargement du site et réactive le micro.',
      network: 'Reconnaissance hors ligne. Vérifie la connexion puis réactive le micro.',
      'not-allowed': 'Autorise le micro dans les réglages du site, puis réactive-le.',
      'service-not-allowed': 'Le navigateur bloque la reconnaissance vocale. Vérifie ses autorisations.',
      'audio-capture': 'Vérifie le micro sélectionné et ses autorisations.',
      'language-not-supported': 'Reconnaissance du français indisponible sur ce navigateur.',
      unsupported: 'Essaie un navigateur compatible avec la reconnaissance vocale, comme Chrome sur localhost.',
    };
    notice(messages[error] || 'Réactive le micro pour réessayer.');
  }

  function speakingLabel() {
    if (previewing) return 'Aperçu de la voix';
    if (!micReady) return 'Petru parle';
    return directed ? 'Petru parle · régie' : 'Petru parle · micro ouvert';
  }

  function readyToListen() {
    micReady = true;
    if (useLocal) {
      localReady = true;
      if ($('notice').textContent === 'Activation de l’écoute locale…') notice('');
    }
    if (speaking) return status(speakingLabel(), true);
    if (speechInProgress) return status('Parole détectée', true);
    status(useLocal ? 'À ton écoute · hors ligne' : 'À ton écoute', true);
    if (signalPending && !muted) voice.play('Signal d’écoute', () => {});
    signalPending = false;
    if (!silenceTimer) armSilence();
  }

  function startRecognition() {
    if (!canListen() || recognition) return;
    if (directed) return readyToListen();
    if (!useLocal && !Recognition) return recognitionFailed('unsupported');
    if (useLocal && !localReady && !$('notice').textContent) notice('Activation de l’écoute locale…');
    const r = useLocal ? new LocalRecognition() : new Recognition();
    recognition = r;
    r.lang = 'fr-FR';
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 5;
    const onDevice = localSpeech && 'processLocally' in r;
    if (onDevice) r.processLocally = true;
    const updateHints = () => allowHints && configurePhrases(r, window.SpeechRecognitionPhrase, machine.mode, machine.pending);
    let biased = updateHints();
    let final = '', draft = '', consumed = 0, finalCount = 0;
    let possibleEcho = false;

    // En écoute continue, les résultats définitifs précédents sont renvoyés
    // à chaque événement. Ne traiter qu’une fois chaque tour de parole.
    function finishTurn() {
      consumed = finalCount;
      final = draft = '';
      possibleEcho = false;
      clearSpeech();
    }

    function commit() {
      if (recognition !== r || !canListen() || !final || draft) return;
      const phrase = final;
      finishTurn();
      microphoneRetries = 0;
      submit(phrase);
      if (recognition === r) {
        biased = updateHints();
        readyToListen();
      }
    }
    function unclear() {
      if (recognition !== r || !canListen()) return;
      const ignore = speaking || (!draft && !final && (possibleEcho || voice.audibleLines().length));
      finishTurn();
      if (!ignore) {
        $('heard').textContent = 'Parole inaudible';
        machine.error();
      }
      readyToListen();
    }
    function detectSpeech() {
      if (recognition !== r || !canListen()) return;
      clearTimeout(settleTimer);
      cancelSilence();
      speechInProgress = true;
      if (speaking) voice.duck(true);
      else status('Parole détectée', true);
      // Certains moteurs ne signalent aucune fin après une phrase inaudible.
      clearTimeout(watchdog);
      watchdog = setTimeout(unclear, 12000);
    }
    function settle() {
      clearTimeout(settleTimer);
      if (!final || draft) return;
      status('Je t’ai entendu…', true);
      // Laisser le temps d’ajouter le lait ou le sucre après une courte pause.
      settleTimer = setTimeout(commit, 650);
    }
    r.onstart = () => {
      if (recognition !== r) return;
      readyToListen();
    };
    r.onspeechstart = () => {
      possibleEcho = speaking;
      detectSpeech();
    };
    r.onspeechend = () => {
      if (recognition !== r) return;
      voice.duck(false);
      if (possibleEcho && !draft && !final) {
        clearSpeech();
        return readyToListen();
      }
      settle();
    };
    r.onresult = (event) => {
      if (recognition !== r || !canListen()) return;
      // Certains moteurs redémarrent leur liste à chaque énoncé.
      if (event.resultIndex === 0 || (event.resultIndex == null && event.results.length <= consumed)) consumed = 0;
      finalCount = consumed;
      while (finalCount < event.results.length && event.results[finalCount].isFinal !== false) finalCount++;
      const lines = voice.audibleLines();
      while (consumed < finalCount && isPlayback(event.results[consumed][0]?.transcript, lines)) consumed++;
      const parts = Array.prototype.slice.call(event.results, consumed);
      ({ final, draft } = transcription(parts, machine));
      if (!final && (!draft || isPlayback(draft, lines))) {
        clearSpeech();
        return readyToListen();
      }
      // Le bruit seul atténue la voix. Les premiers mots du visiteur
      // coupent aussi les extraits encore en file, avant le résultat final.
      interruptVoice();
      detectSpeech();
      $('heard').textContent = 'En cours · ' + [final, draft].filter(Boolean).join(' ');
      settle();
    };
    r.onnomatch = unclear;
    r.onerror = (event) => {
      if (recognition !== r || ['no-speech', 'aborted'].includes(event.error)) return;
      if (event.error === 'phrases-not-supported' && biased) allowHints = false;
      else if (event.error === 'language-not-supported' && onDevice) localSpeech = false;
      else return recognitionFailed(event.error);
      stopRecognition();
      resumeRecognition();
    };
    r.onend = () => {
      if (recognition !== r) return;
      if (final && !draft) commit();
      else if (draft) unclear();
      if (recognition !== r) return;
      clearSpeech();
      recognition = null;
      micReady = false;
      resumeRecognition();
    };
    try {
      r.start();
    } catch (error) {
      if (error.name === 'NotAllowedError') recognitionFailed('not-allowed');
      else if (error.name === 'InvalidStateError' && microphoneRetries++ < 2) {
        stopRecognition();
        resumeRecognition(350);
      } else recognitionFailed();
    }
  }

  function nextLine() {
    if (!queue.length) {
      speaking = previewing = false;
      resumeRecognition();
      return;
    }
    speaking = true;
    const { text, audio } = queue.shift();
    if (!previewing) {
      $('reply').textContent = text;
      $('reply').classList.toggle('long', text.length > 78);
    }
    status(speakingLabel(), true);
    const play = () => voice.play(text, nextLine, audio);
    if (bellDelay) {
      greetingTimer = setTimeout(play, bellDelay);
      bellDelay = 0;
    } else play();
  }

  let mutedReply = '';
  function say(text, preview = false, audio = undefined) {
    if (!preview) log('speech', text);
    signalPending = true;
    if (muted) {
      $('reply').textContent = [mutedReply, text].filter(Boolean).join(' ');
      mutedReply = $('reply').textContent;
      queueMicrotask(() => { mutedReply = ''; });
      return;
    }
    if (previewing && !preview) stopVoice();
    queue.push({ text, audio });
    if (speaking) return;
    previewing = preview;
    notice('');
    cancelSilence();
    nextLine();
  }

  function interruptVoice() {
    clearTimeout(greetingTimer);
    bellDelay = 0;
    voice.stop();
    queue.length = 0;
    speaking = previewing = signalPending = false;
  }

  function stopVoice() {
    if (queue.length && !previewing) $('reply').textContent = queue.at(-1).text;
    interruptVoice();
    resumeRecognition();
  }

  function deactivate() {
    active = false;
    cancelSilence();
    stopRecognition();
    stopVoice();
  }

  function stopPreparation() {
    clearTimeout(prepTimer);
    if (immersive) return;
    $('progress').hidden = true;
    $('progress').classList.remove('running');
  }

  function onEvent(e) {
    if (e.kind === 'speech') return say(e.text, false, e.audio);
    if (machine.mode === 'assistance') stopRecognition();
    render();
    if (e.name !== 'mode') log('action', e.name);
    if (e.name === 'ready') bar?.ready();
    if (e.name === 'retrait') bar?.collect(machine.servedCount);
    if (e.name === 'failure') bar?.close();
    if (e.name === 'prepare') {
      bar?.prepare(e.orders);
      stopPreparation();
      if (!immersive) {
        $('progress').hidden = false;
        void $('progress').offsetWidth;
        $('progress').classList.add('running');
      }
      prepTimer = setTimeout(() => {
        interruptVoice();
        machine.ready();
        render();
        if (!speaking) resumeRecognition();
      }, 6000);
    }
    if (['ready', 'failure', 'annulation'].includes(e.name)) stopPreparation();
    armSilence();
  }

  function submit(value) {
    if (!value.trim()) return;
    if (speaking) interruptVoice();
    $('heard').textContent = 'Toi · ' + value;
    log('user', value);
    const action = serviceAction(value, machine);
    if (action) return perform(action);
    if (machine.mode === 'veille' && !machine.acceptsTranscript(value)) {
      $('heard').textContent = 'Dis « Bonjour » ou demande une boisson pour commencer.';
      return;
    }
    machine.input(value);
    if (immersive && machine.mode === 'veille') {
      const farewell = $('reply').textContent;
      view.leave();
      if (demonstration.classList.contains('subtitles')) {
        $('farewell').textContent = farewell;
        $('farewell').hidden = false;
        farewellTimer = setTimeout(() => { $('farewell').hidden = true; }, 4000);
      }
    }
    render();
    armSilence();
  }

  function enableMicrophone() {
    disabled = false;
    cancelSilence();
    active = true;
    signalPending = true;
    if (!speaking) notice('');
    microphoneRetries = 0;
    $('heard').textContent = '';
    resumeRecognition(0);
  }

  if (Recognition?.available) {
    // Une absence de pack français local ne doit pas bloquer l’écoute.
    Promise.resolve().then(() => Recognition.available({ langs: ['fr-FR'], processLocally: true }))
      .then(result => { localSpeech = result === 'available'; })
      .catch(() => { localSpeech = false; });
  }
  $('mic').onclick = () => {
    if (immersive && !visiting) return;
    if (!immersive && machine.mode === 'veille') perform('presence');
    enableMicrophone();
  };
  $('stop').onclick = () => {
    disabled = true;
    active = false;
    stopRecognition();
    $('heard').textContent = '';
    status(speaking ? 'Petru parle' : 'Micro coupé', speaking);
    armSilence();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspendListening();
    else if (visiting) bar?.enter(false);
    resumeRecognition();
  });
  function suspendListening() {
    bar?.close();
    cancelSilence();
    stopRecognition();
  }
  window.addEventListener('pagehide', suspendListening);
  window.addEventListener('pageshow', () => { if (active) resumeRecognition(); });
  if (!immersive) $('preview').onclick = () => (speaking ? stopVoice() : say(Baristu.greeting, true));

  const controls = {
    presence: () => {
      if (machine.mode !== 'veille') return;
      machine.presence();
      say(Baristu.greeting);
    },
    leave: () => { deactivate(); machine.leave(); },
    accept: () => machine.payment(true),
    reject: () => machine.payment(false),
    retrieve: () => machine.retrieve(),
    retrieveBoth: () => machine.retrieve(true),
    fail: () => machine.failure(),
  };
  function perform(id) {
    if (speaking && ['leave', 'fail', 'accept', 'reject', 'retrieveBoth', 'retrieve'].includes(id)) stopVoice();
    controls[id]();
    render();
    armSilence();
  }
  if (!immersive) {
    for (const id of Object.keys(controls)) $(id).onclick = () => perform(id);
  }

  function suggestions() {
    if (machine.pending) return ['Oui', 'Non'];
    switch (machine.mode) {
      case 'approche': return machine.activation ? ['Aò, j’ai besoin d’une boisson !'] : ['Un café', 'Un thé', 'Un chocolat', 'Qu’est-ce que tu me conseilles ?'];
      case 'cafe': return machine.order.milk === false ? ['Café court', 'Café long'] :
        ['Café court', 'Café long', 'Cappuccino', 'Qu’est-ce que tu me conseilles ?'];
      case 'the': return ['Thé vert à la népita', 'Thé noir au myrte', 'Quelle différence ?', 'Qu’est-ce que tu me conseilles ?'];
      case 'chocolat': return ['Chocolat au lait', 'Chocolat blanc', 'Chocolat noir', 'Qu’est-ce que tu me conseilles ?'];
      case 'identiques': return ['Oui', 'Non'];
      case 'lait': return ['Avec', 'Sans'];
      case 'sucre': return machine.order.family === 'chocolat' && !machine.chocolateDefault
        ? ['Non, avec sucre', 'Oui, sans sucre'] : ['Avec', 'Sans'];
      case 'quantite': return ['1', '2', '3', 'Plus de 3'];
      case 'intensite': return ['Doux', 'Équilibré', 'Corsé'];
      case 'confirmation': return ['Oui', 'Non', 'Annuler'];
      case 'modifier': {
        if (machine.basketEdit) return ['La première', 'La deuxième'];
        const changes = ['Je veux plus de sucre', 'Je veux moins de sucre'];
        if (machine.order.family === 'the') changes.push('Je veux un thé vert', 'Je veux un thé noir');
        for (const [family, drink] of Object.entries({ cafe: 'café', the: 'thé', chocolat: 'chocolat' })) {
          if (family !== machine.order.family) changes.push('Au final, je veux un ' + drink);
        }
        return changes;
      }
      case 'paiement': return ['Je paie', 'Annuler'];
      case 'preparation': return [];
      case 'remerciement':
        if (machine.retrieved) return ['Merci', 'Une autre boisson'];
        return machine.remaining === 2 ? ['Je prends mes deux tasses', 'Je prends ma tasse'] : ['Je prends ma tasse'];
      default: return [];
    }
  }

  function respond(value) {
    if (!visiting || !value.trim()) return;
    $('phrase').value = '';
    $('phrase').blur();
    // Une dictée encore en attente ne doit pas valider la question suivante.
    const interrupted = speechInProgress;
    if (interrupted) stopRecognition();
    submit(value.trim());
    if (interrupted && visiting) resumeRecognition();
  }

  function renderChoices() {
    const choices = $('choices');
    const phrases = suggestions();
    const key = phrases.join('|');
    if (choices.dataset.phrases === key) return;
    choices.dataset.phrases = key;
    choices.replaceChildren(...phrases.map(phrase => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = phrase;
      button.onclick = () => respond(phrase);
      return button;
    }));
  }

  function renderPrompt() {
    const prompt = $('prompt');
    const examples = {
      approche: machine.activation ? 'Dis « Aò, j’ai besoin d’une boisson ! ».' : 'Dis « Un café », « Un thé » ou « Un chocolat ».',
      veille: 'Dis « Bonjour » pour recommencer.',
      cafe: machine.order.milk === false ? 'Dis « Court » ou « Long ».' : 'Dis « Court », « Long » ou « Cappuccino ».',
      the: 'Dis « Thé vert » ou « Thé noir ».',
      chocolat: 'Dis « Au lait », « Noir » ou « Blanc ».',
      lait: 'Dis « Avec du lait » ou « Sans lait ».',
      sucre: 'Dis « Sans sucre » ou indique un à trois sucres.',
      intensite: 'Dis « Doux », « Équilibré » ou « Corsé ».',
      quantite: 'Dis « Un sucre », « Deux sucres » ou « Trois sucres ».',
      confirmation: 'Dis « Oui », « Non » ou « Annuler ».',
      modifier: machine.basketEdit ? 'Dis « La première » ou « La deuxième ».' : 'Essaie « Change la boisson » ou « Deux sucres ».',
      paiement: 'Dis « Je paie » ou « Annule ». Aucun débit réel.',
      preparation: 'Attends que Petru te prévienne.',
      remerciement: machine.retrieved ? 'Dis « Merci » ou demande une autre boisson.'
        : machine.remaining === 2 ? 'Dis « Je prends mes deux tasses ».' : 'Dis « Je prends ma tasse ».',
      assistance: 'Réinitialise la visite depuis l’aide.',
    };
    prompt.textContent = machine.pending || machine.mode === 'identiques' ? 'Réponds « Oui » ou « Non ».' : examples[machine.mode] || '';
  }

  function arrive() {
    visiting = true;
    clearTimeout(farewellTimer);
    $('farewell').hidden = true;
    $('dialogue').hidden = directed;
    updateSubtitles();
    $('heard').textContent = '';
    notice('');
    if (machine.mode === 'veille' && speaking) stopVoice();
    bellDelay = bar?.enter() || 0;
    if (machine.mode === 'veille') {
      perform('presence');
    } else {
      render();
      if (machine.mode === 'remerciement' && !speaking) machine.ask();
    }
    bellDelay = 0;
    if (!disabled) enableMicrophone();
    else status(speaking ? 'Petru parle' : 'Micro coupé · réactive-le en haut de l’écran', speaking);
  }

  function depart() {
    visiting = false;
    $('dialogue').hidden = true;
    $('phrase').value = '';
    active = false;
    suspendListening();
    if (machine.mode !== 'veille') {
      stopVoice();
      perform('leave');
    }
    $('mic').hidden = $('stop').hidden = true;
  }

  function updateSubtitles() {
    demonstration.classList.toggle('subtitles', muted || $('captions').checked);
  }

  if (immersive) {
    // Les navigateurs autorisent le son dès le premier geste du visiteur.
    const unlockBar = () => {
      if (!bar || muted || bar.ctx?.state === 'running') return;
      bar.unlock();
    };
    document.addEventListener('pointerdown', unlockBar, true);
    document.addEventListener('keydown', unlockBar, true);
    $('dialogue').onsubmit = event => {
      event.preventDefault();
      respond($('phrase').value);
    };
    // Une frappe est une interaction, un brouillon laissé ouvert ne l’est pas.
    $('phrase').oninput = armSilence;
    $('help').onclose = armSilence;

    $('captions').onchange = updateSubtitles;
    $('sound').onclick = () => {
      muted = !muted;
      if (bar) {
        bar.muted = muted;
        if (muted) bar.close();
        else if (visiting) bar.enter(false);
      }
      updateSubtitles();
      $('sound').setAttribute('aria-pressed', muted);
      const label = muted ? 'Activer le son' : 'Couper le son';
      $('sound').title = label;
      $('sound').setAttribute('aria-label', label);
      if (muted) stopVoice();
      else if (visiting && !speaking && machine.mode !== 'preparation') machine.ask();
    };
    try {
      view = createBergerie(machine, arrive, depart);
    } catch (error) {
      console.error(error);
      $('fallback').hidden = false;
      $('explore').hidden = true;
    }
  }

  $('reset').onclick = () => {
    bar?.close();
    deactivate();
    stopPreparation();
    machine.reset();
    if (!immersive) $('log').replaceChildren();
    else {
      $('help').close();
      view?.reset();
    }
    $('reply').textContent = Baristu.greeting;
    $('heard').textContent = immersive ? '' : 'Active le micro pour parler à Petru.';
    notice('');
    render();
  };

  // Mode Magicien d’Oz. Seule la fenêtre opérateur qui a ouvert cette visite
  // peut lui transmettre la phrase entendue. La visite normale ignore ces messages.
  if (directed) window.addEventListener('message', (event) => {
    if (event.source !== window.opener || event.origin !== location.origin ||
        event.data?.from !== 'regie' || typeof event.data.phrase !== 'string' ||
        !visiting || !canListen() || !micReady) return;
    submit(event.data.phrase);
    if (canListen()) readyToListen();
  });
  $('reset').click();
})();
