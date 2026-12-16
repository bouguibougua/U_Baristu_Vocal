/* Le binôme transcrit uniquement ce qu’il entend. La fenêtre client conserve
   le vrai moteur de dialogue, la voix de Petru et la préparation en 3D. */
(() => {
  const $ = id => document.getElementById(id);
  const form = $('relay');
  let visit, timer;
  function enable(ready) {
    $('utterance').disabled = $('relaySend').disabled = !ready;
    if (ready && document.hasFocus()) $('utterance').focus({ preventScroll: true });
  }
  $('openVisit').onclick = () => {
    if (location.origin === 'null') {
      $('monitor').textContent = 'Ouvre la console sur le serveur local pour relier les deux fenêtres.';
      return;
    }
    if (visit && !visit.closed) return visit.focus();
    if (!$('stop').hidden) $('stop').click();
    $('reset').click();
    visit = window.open('index.html?regie', 'baristuVisite', 'popup,width=1200,height=780');
    if (!visit) {
      $('monitor').textContent = 'Autorise les fenêtres de démonstration pour ce site.';
      return;
    }
    document.body.classList.add('directing');
    $('monitor').textContent = 'Approche-toi dans la visite. La touche E guide le déplacement.';
    form.hidden = false;
    enable(false);
    clearInterval(timer);
    timer = setInterval(() => {
      if (!visit.closed) return;
      clearInterval(timer);
      document.body.classList.remove('directing');
      form.hidden = true;
      $('monitor').textContent = 'Visite terminée.';
    }, 750);
  };
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== visit || event.data?.from !== 'baristu') return;
    const { ready, mode, reply, order } = event.data;
    $('monitor').textContent = mode === 'veille' ? 'En attente de la présence du visiteur.' :
      (ready ? 'À toi de transcrire. ' : 'En attente du signal. ') + 'Petru dit « ' + reply + ' »';
    $('basket').textContent = order;
    enable(ready);
  });
  form.onsubmit = event => {
    event.preventDefault();
    const phrase = $('utterance').value.trim();
    if (!phrase || !visit || visit.closed || $('utterance').disabled) return;
    visit.postMessage({ from: 'regie', phrase }, location.origin);
    $('utterance').value = '';
    enable(false);
  };
})();
