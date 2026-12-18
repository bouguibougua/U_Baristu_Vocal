/* Adaptation du vocabulaire et des transcriptions Web Speech au dialogue. */
(function (root) {
  const paroles = typeof module !== 'undefined' ? require('./paroles.js') : root.BaristuParoles;

  function configurePhrases(recognition, Phrase, mode, pending) {
    if (!Phrase || !('phrases' in recognition)) return false;
    try {
      recognition.phrases = paroles.hints(mode, pending).map((text, index) => new Phrase(text, index < 4 ? 4 : 2));
      return true;
    } catch {
      return false;
    }
  }

  function selectTranscript(result, machine) {
    const alternatives = Array.from(result || []).filter(entry => entry.transcript?.trim());
    if (!alternatives.length) return '';
    const first = alternatives[0];
    const primary = first.transcript.trim();
    const mode = machine.mode;
    if (machine.pending || ['confirmation', 'modifier', 'paiement', 'preparation', 'remerciement', 'assistance'].includes(mode)) return primary;
    if (machine.acceptsTranscript(primary)) return primary;

    // Un mot mal entendu peut avoir plusieurs lectures. Ne pas remplacer un
    // refus, une négation ou une demande sensible par une autre commande.
    const speech = paroles.parse(primary, mode);
    if (/\b(?:non|nan|pas|sans|ni|annul\w*|allerg\w*|intoler\w*|payer|carte)\b/.test(speech.text)) return primary;

    const nearby = new Map();
    for (const candidate of alternatives.slice(1)) {
      if (first.confidence > 0 && candidate.confidence > 0 && first.confidence - candidate.confidence > .24) continue;
      const transcript = candidate.transcript.trim();
      const parsed = paroles.parse(transcript, mode);
      if (/\b(?:non|nan|pas|sans|ni|aucun|aucune|zero)\b/.test(parsed.text)) continue;
      if (parsed.yes || parsed.no || parsed.cancel || parsed.change || parsed.allergy || parsed.repeat || parsed.families.length > 1) continue;

      let relevant = false;
      if (mode === 'lait') relevant = /\blait\b/.test(speech.text) && parsed.milk !== null;
      else if (mode === 'sucre' || mode === 'quantite') relevant = /\bsucres?\b/.test(speech.text) && parsed.sugar !== null;
      else if (['cafe', 'the', 'chocolat'].includes(mode)) {
        relevant = (!parsed.families.length || parsed.families[0] === mode) && !!paroles.recipe(parsed.text, mode);
      } else {
        relevant = parsed.families.length === 1 && (parsed.order || !!paroles.recipe(parsed.text, parsed.families[0]));
      }

      if (relevant && machine.acceptsTranscript(transcript)) nearby.set(parsed.text, transcript);
    }

    return nearby.size === 1 ? nearby.values().next().value : primary;
  }

  // Écarter les répliques du haut-parleur, même dictées par fragments.
  // Une réponse courte comme « long », « sans lait » ou « je paie » doit
  // rester possible au milieu de l’énumération des choix.
  function isPlayback(raw, lines) {
    if (!raw || !lines.length) return false;
    const normalize = value => paroles.normalize(value)
      .replace(/\b(?:1|2|3)\b/g, n => ['zéro', 'un', 'deux', 'trois'][n])
      .replace(/\bsucres\b/g, 'sucre');
    const text = normalize(raw);
    if (!text) return false;
    if (text === 'alors') return lines.some(line => paroles.clean(line).startsWith('alors '));
    const spoken = lines.map(normalize);
    const contains = line => (' ' + line + ' ').includes(' ' + text + ' ');
    if (/^(avec|sans|un|deux|trois|(?:ao )?j ai besoin d un cafe)$/.test(text)) return false;
    if (spoken.some(line => line === text || line.startsWith(text + ' '))) return true;
    if (/^(?:tu confirmes|c est (?:bien )?ca|ca marche|dis je (?:paie|paye))$/.test(text)) return spoken.some(contains);
    if (/^je (?:prends?|recupere) /.test(text) && !text.includes(' pour ')) return false;
    return text.split(' ').length >= 4 && contains(spoken.join(' '));
  }

  // Les résultats définitifs d’une même prise de parole s’ajoutent les uns
  // aux autres. Les résultats provisoires changent au fil de la dictée.
  function transcription(results, machine) {
    const confirmed = [], interim = [];
    for (const result of Array.from(results)) {
      if (result.isFinal === false) {
        const draft = result[0]?.transcript.trim();
        if (draft) interim.push(draft);
      } else {
        const part = selectTranscript(result, machine);
        if (part) confirmed.push(part);
      }
    }
    return { final: confirmed.join(' '), draft: interim.join(' ') };
  }

  // Ces actions pilotent les capteurs de la démo, jamais un paiement réel.
  // Seule une demande explicite, à l’étape attendue, les déclenche.
  function serviceAction(raw, machine) {
    const text = paroles.normalize(raw).replace(/ merci$/, '');
    if (machine.mode === 'paiement' &&
        /^(?:je (?:paie|paye|veux payer)|(?:simule|simuler|je simule) le paiement)$/.test(text)) return 'accept';
    if (machine.mode === 'remerciement' && !machine.retrieved) {
      const request = text.match(/^(?:je (?:prends?|recupere)|prendre|recuperer) (.+)$/);
      if (!request) return null;
      if (machine.remaining === 2 &&
          /^(?:(?:mes|les) (?:(?:deux|2) )?(?:tasses?|boissons?|cafes?|gobelets?)|les (?:deux|2))$/.test(request[1]))
        return 'retrieveBoth';
      if (/^(?:ma|la|mon|le|une) (?:tasse|boisson|cafe|gobelet|chocolat|the)$/.test(request[1]))
        return 'retrieve';
    }
    return null;
  }

  const ecoute = { configurePhrases, selectTranscript, transcription, serviceAction, isPlayback };

  if (typeof module !== 'undefined') module.exports = ecoute;
  else root.BaristuEcoute = ecoute;
})(typeof window !== 'undefined' ? window : globalThis);
