(() => {
  const visual = document.getElementById('machine-visual');

  visual.innerHTML = `
    <div class="machine-placement" aria-hidden="true">
      <div class="machine-cabinet">
        <div class="machine-face">
          <div class="machine-sensor"></div>
          <div class="machine-inscription">
            <div class="machine-brand">U Baristu</div>
            <div class="machine-phrase">Aò, j’ai besoin<br>d’un café&nbsp;!</div>
          </div>
          <div class="machine-speaker"></div>
          <div class="machine-light"></div>
          <div class="machine-reader">
            <div class="reader-waves"><i></i><i></i><i></i><i></i></div>
            <div class="reader-label">Sans contact</div>
          </div>
          <div class="machine-bezel">
            <div class="machine-bay">
              <div class="machine-spout"></div>
              <div class="machine-flow"></div>
              <div class="machine-drip-tray"></div>
              <div class="machine-cup"></div>
            </div>
          </div>
          <div class="machine-vents"><i></i><i></i><i></i><i></i></div>
        </div>
      </div>
    </div>`;

  const holes = document.createDocumentFragment();
  for (let i = 0; i < 44; i++) holes.append(document.createElement('i'));
  visual.querySelector('.machine-speaker').append(holes);
})();
