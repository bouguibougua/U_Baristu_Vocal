/* U Baristu — dialogue vocal et capteurs de démonstration. */
(() => {
  const $ = (id) => document.getElementById(id);
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const { configurePhrases, selectTranscript } = BaristuEcoute;
  const machine = new Baristu.Machine(onEvent);
  const voice = new BaristuVoice($('voices'), (message) => {
    $('notice').textContent = message;
  });
  const demonstration = $('demonstration');
  const immersive = !!$('world');
  let view,
    muted = false;
  let active = false;
  let recognition = null;
  let speaking = false;
  let previewing = false;
  let speechInProgress = false;
  let allowHints = true;
  let localSpeech = false;
  let microphoneRetries = 0;
  let silenceTimer, restartTimer, prepTimer;
  const queue = [];

  function log(kind, text) {
    if (immersive) return;
    const li = document.createElement('li');
    li.className = kind;
    li.textContent = { user: 'Toi', speech: 'U Baristu', action: 'Action' }[kind] + ' · ' + text;
    $('log').append(li);
    $('log').scrollTop = $('log').scrollHeight;
  }

  function status(label, animated = false) {
    $('status').textContent = label;
    $('orb').classList.toggle('active', animated);
    demonstration.dataset.audio = speaking ? 'speaking' : animated ? 'listening' : 'idle';
    $('mic').hidden = active;
    $('stop').hidden = !active;
    $('voices').disabled = speaking;
    if (immersive) return;
    $('preview').classList.toggle('playing', speaking);
    $('previewLabel').textContent = speaking ? 'Arrêter la voix' : 'Écouter la voix';
  }

  function render() {
    const mode = machine.mode;
    demonstration.dataset.mode = mode;
    demonstration.classList.toggle(
      'cup-collected',
      mode === 'gobelet' || (mode === 'remerciement' && machine.retrieved),
    );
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
          gobelet: 'Attente du deuxième gobelet',
        }[mode] || mode;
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
    if (immersive) {
      $('receipt').hidden =
        !orders.length ||
        !['confirmation', 'paiement', 'preparation', 'remerciement', 'modifier', 'gobelet'].includes(mode);
      $('sensor').textContent =
        { preparation: 'Préparation en cours', remerciement: 'Boisson prête', gobelet: 'Gobelet attendu' }[
          mode
        ] || 'Machine en veille';
      $('reply').classList.toggle('long', $('reply').textContent.length > 78);
      renderChoices();
      return;
    }
    $('paid').textContent = machine.paid ? 'Accepté' : 'Non payé';
    $('accept').disabled = $('reject').disabled = mode !== 'paiement';
    $('fail').disabled = mode !== 'preparation';
    $('retrieve').disabled = mode !== 'remerciement' || machine.retrieved;
    $('cup').hidden = $('cup').disabled = mode !== 'gobelet';
  }

  function stopRecognition() {
    clearTimeout(restartTimer);
    speechInProgress = false;
    const previous = recognition;
    recognition = null;
    try {
      previous?.abort();
    } catch {
      /* La session est déjà arrêtée. */
    }
  }

  function armSilence() {
    clearTimeout(silenceTimer);
    silenceTimer = null;
    if (
      !active ||
      speaking ||
      speechInProgress ||
      ['veille', 'preparation', 'assistance', 'gobelet'].includes(machine.mode)
    )
      return;
    silenceTimer = setTimeout(
      () => {
        if (!active || speaking || speechInProgress) return;
        machine.silence();
        render();
        armSilence();
      },
      machine.mode === 'paiement' ? 45000 : 10000,
    );
  }

  function resumeRecognition(delay = 240) {
    clearTimeout(restartTimer);
    if (active && !speaking) restartTimer = setTimeout(startRecognition, delay);
  }

  function recognitionFailed(error) {
    if (error === 'network' && microphoneRetries < 2) {
      microphoneRetries++;
      stopRecognition();
      clearTimeout(silenceTimer);
      silenceTimer = null;
      status('Reconnexion du micro…');
      resumeRecognition(700 * microphoneRetries);
      return;
    }

    deactivate();
    status('Reconnaissance vocale indisponible');
    const messages = {
      network: 'La reconnaissance vocale est hors ligne. Réessaie ou écris ta commande.',
      'not-allowed': 'Autorise le micro dans Chrome, ou écris ta commande.',
      'service-not-allowed': 'Le navigateur bloque la reconnaissance vocale. Tu peux écrire ta commande.',
      'audio-capture': 'Vérifie que ton micro est connecté. Tu peux aussi écrire ta commande.',
      'language-not-supported': 'La reconnaissance en français est indisponible. Tu peux écrire ta commande.',
    };
    $('heard').textContent = messages[error] || 'Relance le micro ou écris ta commande.';
  }

  function startRecognition() {
    if (!active || speaking || recognition) return;
    const r = new Recognition();
    recognition = r;
    r.lang = 'fr-FR';
    r.continuous = false;
    r.interimResults = true;
    r.maxAlternatives = 3;
    if (localSpeech && 'processLocally' in r) r.processLocally = true;
    const biased =
      allowHints && configurePhrases(r, window.SpeechRecognitionPhrase, machine.mode, machine.pending);
    r.onstart = () => {
      if (recognition !== r) return;
      status('À ton écoute', true);
      if (!silenceTimer) armSilence();
    };
    function detectSpeech() {
      if (recognition !== r) return;
      speechInProgress = true;
      clearTimeout(silenceTimer);
      silenceTimer = null;
      status('Parole détectée', true);
    }
    r.onspeechstart = detectSpeech;
    r.onspeechend = () => {
      if (recognition !== r) return;
      speechInProgress = false;
      status('Je t’ai entendu…', true);
      armSilence();
    };
    r.onresult = (e) => {
      if (recognition !== r) return;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        if (result.isFinal === false) {
          const draft = result[0]?.transcript.trim();
          if (draft) {
            if (!speechInProgress) detectSpeech();
            $('heard').textContent = 'En cours · ' + draft;
          }
          continue;
        }
        const transcript = selectTranscript(result, machine);
        if (!transcript) continue;
        microphoneRetries = 0;
        speechInProgress = false;
        if (machine.mode === 'veille' && !machine.acceptsTranscript(transcript)) {
          $('heard').textContent = 'Dis « Bonjour » ou demande une boisson pour commencer.';
          return;
        }
        submit(transcript);
        break;
      }
    };
    r.onnomatch = () => {
      if (recognition === r)
        $('heard').textContent = 'Phrase peu claire. Réessaie quand le voyant indique « À ton écoute ».';
    };
    r.onerror = (e) => {
      if (recognition !== r || ['no-speech', 'aborted'].includes(e.error)) return;
      if (e.error === 'phrases-not-supported' && biased) {
        allowHints = false;
        stopRecognition();
        status('Activation du micro…');
        resumeRecognition();
        return;
      }
      if (e.error === 'language-not-supported' && localSpeech) {
        localSpeech = false;
        stopRecognition();
        status('Activation du micro…');
        resumeRecognition();
        return;
      }
      recognitionFailed(e.error);
    };
    r.onend = () => {
      if (recognition !== r) return;
      recognition = null;
      if (speechInProgress) {
        speechInProgress = false;
        armSilence();
      }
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

  // La reconnaissance reste coupée jusqu’à la fin de la dernière réplique.
  function nextLine() {
    if (!queue.length) {
      speaking = previewing = false;
      status(active ? 'Activation du micro…' : 'Micro désactivé');
      if (active) resumeRecognition();
      return;
    }
    speaking = true;
    const { text, audio } = queue.shift();
    if (!previewing) {
      $('reply').textContent = text;
      $('reply').classList.toggle('long', text.length > 78);
    }
    status(previewing ? 'Aperçu de la voix' : 'U Baristu parle', true);
    voice.play(text, nextLine, audio);
  }

  function say(text, preview = false, audio = undefined) {
    if (!preview) log('speech', text);
    if (muted) {
      $('reply').textContent = text;
      return;
    }
    if (previewing && !preview) stopVoice();
    queue.push({ text, audio });
    if (speaking) return;
    previewing = preview;
    $('notice').textContent = '';
    clearTimeout(silenceTimer);
    silenceTimer = null;
    stopRecognition();
    nextLine();
  }

  function stopVoice() {
    voice.stop();
    if (queue.length && !previewing) $('reply').textContent = queue.at(-1).text;
    queue.length = 0;
    nextLine();
  }

  function deactivate() {
    active = false;
    clearTimeout(silenceTimer);
    silenceTimer = null;
    stopRecognition();
    stopVoice();
  }

  function stopPreparation() {
    clearTimeout(prepTimer);
    $('progress').hidden = true;
    $('progress').classList.remove('running');
  }

  function onEvent(e) {
    if (e.kind === 'speech') return say(e.text, false, e.audio);
    render();
    if (e.name !== 'mode') log('action', e.name);
    if (e.name === 'prepare') {
      stopPreparation();
      $('progress').hidden = false;
      void $('progress').offsetWidth;
      $('progress').classList.add('running');
      prepTimer = setTimeout(() => {
        machine.ready();
        render();
      }, 6000);
    }
    if (['ready', 'failure', 'annulation'].includes(e.name)) stopPreparation();
    armSilence();
  }

  function submit(value) {
    if (!value.trim()) return;
    // Une commande écrite peut interrompre la réponse précédente.
    if (speaking) stopVoice();
    $('heard').textContent = 'Toi · ' + value;
    log('user', value);
    machine.input(value);
    render();
    armSilence();
  }

  $('mic').onclick = () => {
    if (speaking) stopVoice();
    if (!Recognition) {
      status('Micro indisponible');
      $('heard').textContent = 'Essaie Chrome ou écris ta commande ci-dessous.';
      return;
    }
    active = true;
    microphoneRetries = 0;
    if (Recognition.available) {
      Recognition.available({ langs: ['fr-FR'], processLocally: true })
        .then((result) => {
          localSpeech = result === 'available';
        })
        .catch(() => {
          localSpeech = false;
        });
    }
    const welcome = !immersive && (machine.mode === 'veille' || machine.mode === 'approche');
    machine.presence();
    $('heard').textContent = 'Parle quand le voyant indique « À ton écoute ».';
    if (welcome) say(Baristu.greeting);
    else {
      startRecognition();
      armSilence();
    }
    render();
  };
  $('stop').onclick = deactivate;
  if (!immersive) $('preview').onclick = () => (speaking ? stopVoice() : say(Baristu.greeting, true));
  $('form').onsubmit = (e) => {
    e.preventDefault();
    submit($('text').value);
    $('text').value = '';
  };

  const controls = {
    presence: () => {
      if (machine.mode !== 'veille') return;
      machine.presence();
      say(Baristu.greeting);
    },
    leave: () => machine.leave(),
    accept: () => machine.payment(true),
    reject: () => machine.payment(false),
    retrieve: () => machine.retrieve(),
    fail: () => machine.failure(),
    cup: () => machine.cup(),
  };
  function perform(id) {
    if (speaking && ['leave', 'fail', 'accept', 'reject', 'cup', 'retrieve'].includes(id)) stopVoice();
    controls[id]();
    render();
    armSilence();
  }
  if (!immersive) {
    for (const id of Object.keys(controls)) $(id).onclick = () => perform(id);
  }

  function renderChoices() {
    const choices = $('choices');
    choices.replaceChildren();
    function add(label, action, primary = false) {
      const button = document.createElement('button');
      button.textContent = label;
      if (primary) button.className = 'action';
      button.onclick = typeof action === 'function' ? action : () => submit(action || label);
      choices.append(button);
    }
    const mode = machine.mode;
    if (mode === 'paiement') {
      add('Simuler le paiement', () => perform('accept'), true);
      add('Annuler');
    } else if (mode === 'remerciement') {
      if (!machine.retrieved) add('Prendre la tasse', () => perform('retrieve'), true);
      else {
        add(
          'Merci !',
          () => {
            submit('Merci');
            view.leave();
          },
          true,
        );
        add('Autre boisson', 'Je veux une autre boisson');
      }
    } else if (mode === 'gobelet') add('Placer un gobelet', () => perform('cup'), true);
    else if (mode === 'assistance') add('Réinitialiser', () => $('reset').click());
    else if (machine.pending || mode === 'identiques') {
      add('Oui');
      add('Non');
    } else if (mode === 'modifier' && machine.basketEdit && !machine.editingItem) {
      add('Première tasse');
      add('Deuxième tasse');
    } else {
      const drinks = ['Café', 'Thé', 'Chocolat'];
      const options = {
        veille: drinks,
        approche: drinks,
        cafe: machine.order.milk === false ? ['Court', 'Long'] : ['Court', 'Long', 'Cappuccino'],
        the: ['Thé vert à la népita', 'Thé noir au myrte'],
        chocolat: ['Au lait', 'Noir', 'Blanc'],
        lait: ['Sans lait', 'Avec lait'],
        sucre: ['Sans sucre', '1 sucre', '2 sucres', '3 sucres'],
        confirmation: [['Confirmer', 'Oui', true], ['Modifier', 'Non'], 'Annuler'],
        modifier: [
          ['Boisson', 'Changer de boisson'],
          'Sans sucre',
          '1 sucre',
          '2 sucres',
          '3 sucres',
          'Annuler',
        ],
      };
      options.quantite = options.sucre;
      if (mode === 'modifier' && ['court', 'long'].includes(machine.order.type)) {
        options.modifier.splice(1, 0, ['Lait', 'Changer le lait']);
      }
      for (const option of options[mode] || []) Array.isArray(option) ? add(...option) : add(option);
    }
  }

  function arrive() {
    $('heard').textContent = '';
    $('notice').textContent = '';
    if (machine.mode === 'veille') {
      if (speaking) stopVoice();
      perform('presence');
    } else render();
  }

  function depart() {
    if (machine.mode === 'veille' && speaking) {
      // Allow Petru to finish the farewell as the visitor steps back.
      active = false;
      clearTimeout(silenceTimer);
      stopRecognition();
    } else deactivate();
    $('text').value = '';
    if (machine.mode !== 'veille') perform('leave');
  }

  if (immersive) {
    $('sound').onclick = () => {
      muted = !muted;
      $('sound').setAttribute('aria-pressed', muted);
      const label = muted ? 'Activer le son' : 'Couper le son';
      $('sound').title = label;
      $('sound').setAttribute('aria-label', label);
      if (muted && speaking) stopVoice();
    };
    try {
      view = createBergerie(machine, arrive, depart, perform, submit);
    } catch (error) {
      console.error(error);
      $('fallback').hidden = false;
      $('explore').hidden = true;
    }
  }

  $('reset').onclick = () => {
    deactivate();
    stopPreparation();
    machine.reset();
    if (!immersive) $('log').replaceChildren();
    else {
      $('help').close();
      view?.reset();
    }
    $('text').value = '';
    $('reply').textContent = Baristu.greeting;
    $('heard').textContent = 'Active le micro ou écris ta commande.';
    $('notice').textContent = '';
    render();
  };

  $('reset').click();
})();
