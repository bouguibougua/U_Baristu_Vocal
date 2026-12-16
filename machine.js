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
          <div class="machine-tpe">
            <svg viewBox="0 0 64 42" stroke="currentColor" fill="none" stroke-width="2.6" stroke-linecap="round">
              <g transform="rotate(-12 20 24)">
                <rect x="3" y="13" width="31" height="21" rx="3"/>
                <path d="M4 20h29"/>
              </g>
              <path d="M38 16q4 5 0 10m5-15q8 10 0 20m5-25q12 15 0 30M53 2q16 19 0 38"/>
            </svg>
            Sans contact
          </div>
          <div class="machine-bezel">
            <div class="machine-bay">
              <div class="machine-drip-tray"></div>
              <div class="machine-outlet">
                <div class="machine-spout"></div>
                <div class="machine-flow"></div>
                <div class="machine-cup"></div>
              </div>
              <div class="machine-outlet second">
                <div class="machine-spout"></div>
                <div class="machine-flow"></div>
                <div class="machine-cup"></div>
              </div>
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
