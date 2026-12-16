/* Distributeur automatique sur pied. Les cotes sont en mètres, l'origine est au dos du meuble. */
function createDispenser(T) {
  const root = new T.Group();
  function add(geometry, material, x, y, z, parent = root) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function paint(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
  const basic = (options) => new T.MeshBasicMaterial(options);
  const surface = (color, metalness = 0, roughness = 0.45, extra = {}) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, ...extra });
  const box = (w, h, d, r, m, x, y, z) => add(new T.RoundedBoxGeometry(w, h, d, 4, r), m, x, y, z);
  const plane = (w, h, m, x, y, z) => add(new T.PlaneGeometry(w, h), m, x, y, z);
  const cylinder = (r, h, m, x, y, z) => add(new T.CylinderGeometry(r, r, h, 48), m, x, y, z);
  const steel = surface(0xc2c3bd, 0.68, 0.26);
  const rubber = surface(0x191c17, 0.15),
    black = surface(0x111312, 0.32, 0.28);
  const pi = Math.PI,
    ceramic = surface(0xffefd1, 0.08, 0.28);

  const chrome = surface(0xc9c5b9, 0.79, 0.24);
  // Armoire pleine hauteur, porte de service et plinthe ventilée.
  const enamel = surface(0x194439, 0.23, 0.35);
  const dark = surface(0x172320, 0.26, 0.34);
  const gold = surface(0xd19a58, 0.59, 0.32);
  const disc = (r, d, m, x, y, z) => {
    const a = cylinder(r, d, m, x, y, z);
    a.rotation.x = Math.PI / 2;
    return a;
  };
  box(1.09, 0.135, 0.726, 0.021, black, 0, -1.092, 0.381);
  box(1.18, 2.185, 0.443, 0.063, dark, 0, 0.043, 0.223);
  box(1.152, 2.179, 0.092, 0.032, rubber, 0, 0.043, 0.444);
  // Side stiles surround a genuinely recessed serving bay.
  for (const s of [-1, 1]) {
    box(0.236, 2.167, 0.332, 0.033, enamel, s * 0.472, 0.047, 0.59);
    box(0.029, 2.1, 0.042, 0.013, gold, s * 0.555, 0.05, 0.754);
    for (let i = 0; i < 8; i++) box(0.009, 0.013, 0.302, 0.004, rubber, s * 0.591, -0.882 + i * 0.026, 0.212);
  }
  box(1.158, 1.173, 0.343, 0.053, enamel, 0, 0.556, 0.59);
  box(1.158, 0.477, 0.338, 0.046, enamel, 0, -0.806, 0.589);
  box(1.152, 0.019, 0.329, 0.009, gold, 0, 1.116, 0.604);
  box(1.127, 0.014, 0.028, 0.005, gold, 0, -1.007, 0.757);
  // Backlit sign and small optical sensor above the screen.
  const sign = paint(1600, 352, (c, w, h) => {
    c.fillStyle = '#ffedc5';
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.fillStyle = '#163a31';
    c.font = 'bold italic 213px Georgia, serif';
    c.fillText('U Baristu', 800, 223);
    c.font = 'bold 45px Arial';
    c.fillText('B O I S S O N S    C H A U D E S', 800, 305);
    for (const s of [-1, 1]) {
      c.save();
      c.translate(800 + 628 * s, 180);
      c.rotate(0.65 * s);
      c.fillStyle = '#96542d';
      c.beginPath();
      c.ellipse(0, 0, 51, 83, 0, 0, pi * 2);
      c.fill();
      c.beginPath();
      c.strokeStyle = '#ffedc5';
      c.lineWidth = 10;
      c.moveTo(0, -85);
      c.bezierCurveTo(-47, -17, 47, 17, 0, 85);
      c.stroke();
      c.restore();
    }
  });
  box(1.058, 0.257, 0.069, 0.032, gold, 0, 0.954, 0.75);
  plane(1.014, 0.221, basic({ map: sign }), 0, 0.954, 0.786);
  // Dark glass control panel and vertical payment column.
  box(1.055, 0.83, 0.078, 0.036, black, 0, 0.387, 0.746);
  box(0.014, 0.742, 0.018, 0.006, steel, 0.257, 0.38, 0.783);
  const drinks = [
    ['Café court', '1,00 €', 'Un café court', '#471907'],
    ['Café long', '1,20 €', 'Un café long', '#6a2f13'],
    ['Cappuccino', '1,80 €', 'Un cappuccino', '#bf7643'],
    ['Thé vert', '1,50 €', 'Un thé vert à la népita', '#9a991b'],
    ['Thé noir', '1,50 €', 'Un thé noir au myrte', '#ad5915'],
    ['Chocolat', '1,70 €', 'Un chocolat', '#773919'],
  ];
  const display = paint(1200, 1100, (c, w, h) => {
    c.fillStyle = '#132b27';
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.fillStyle = '#ffe1a3';
    c.font = 'bold 63px Arial';
    c.fillText('Choisis ta boisson', 600, 94);
    drinks.forEach(([name, price, command, color], i) => {
      const x = 200 + (i % 3) * 400,
        y = 149 + Math.floor(i / 3) * 465;
      c.save();
      c.translate(x, y);
      const g = c.createLinearGradient(0, 0, 0, 432);
      g.addColorStop(0, '#42665a');
      g.addColorStop(1, '#22453b');
      c.beginPath();
      c.roundRect(-184, 0, 368, 427, 25);
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = '#75927d';
      c.lineWidth = 2;
      c.stroke();
      c.save();
      c.translate(-13, 174);
      if (i === 0) c.scale(0.82, 0.82);
      c.fillStyle = '#142d26';
      c.beginPath();
      c.ellipse(0, 79, 132, 22, 0, 0, pi * 2);
      c.fill();
      c.lineWidth = 19;
      c.strokeStyle = '#fff0ce';
      c.beginPath();
      c.arc(103, -9, 41, -2, 1.96);
      c.stroke();
      const shade = c.createLinearGradient(-109, 0, 107, 0);
      shade.addColorStop(0, '#ddc198');
      shade.addColorStop(0.52, '#fff9e2');
      shade.addColorStop(1, '#c09873');
      c.fillStyle = shade;
      c.beginPath();
      c.moveTo(-109, -69);
      c.lineTo(109, -69);
      c.bezierCurveTo(104, 75, 48, 78, 0, 78);
      c.bezierCurveTo(-48, 78, -104, 75, -109, -69);
      c.fill();
      for (const [a, b, col] of [
        [109, 35, '#fff8df'],
        [98, 27, color],
      ]) {
        c.beginPath();
        c.ellipse(0, -69, a, b, 0, 0, pi * 2);
        c.fillStyle = col;
        c.fill();
      }
      if (i === 2) {
        c.fillStyle = '#ffefc8';
        c.font = '60px Georgia';
        c.fillText('♥', 0, -52);
      }
      c.strokeStyle = '#fff2d6ad';
      c.lineWidth = 5;
      for (let j = -1; j < 2; j++) {
        c.beginPath();
        c.moveTo(j * 37, -115);
        c.quadraticCurveTo(j * 37 + 18, -128, j * 37, -141);
        c.stroke();
      }
      c.restore();
      c.fillStyle = '#fff8e6';
      c.font = 'bold 53px Arial';
      c.fillText(name, 0, 325, 332);
      c.fillStyle = '#ffce7e';
      c.font = 'bold 48px Arial';
      c.fillText(price, 0, 388);
      c.restore();
    });
  });
  const screen = plane(0.702, 0.637, basic({ map: display }), -0.133, 0.37, 0.79);
  box(0.723, 0.655, 0.018, 0.008, dark, -0.133, 0.37, 0.779);
  // Preserve the menu between orders and show the actual state on the machine.
  const ticket = paint(600, 550, () => {});
  const ticketCtx = ticket.image.getContext('2d');
  let lastTicket = '';
  function updateScreen(mode, price, fill, collected) {
    const percent = Math.round(fill * 100);
    const key = [mode, price, percent, collected].join('/');
    if (key === lastTicket) return;
    lastTicket = key;
    if (!['paiement', 'preparation', 'remerciement', 'gobelet'].includes(mode)) {
      screen.material.map = display;
      return;
    }
    const c = ticketCtx;
    c.fillStyle = '#132b27';
    c.fillRect(0, 0, 600, 550);
    c.textAlign = 'center';
    c.fillStyle = '#ffdc95';
    c.font = 'bold 30px Arial';
    c.fillText('U   B A R I S T U', 300, 76);
    const [line, value, detail] = {
      paiement: ['Paiement simulé', price + ' €', 'Touchez le lecteur  →'],
      preparation: ['Préparation', percent + ' %', 'Votre boisson arrive'],
      remerciement: collected
        ? ['À prestu !', 'Merci', 'Bonne dégustation']
        : ['C’est prêt !', '↓', 'Prenez votre gobelet'],
      gobelet: ['Deuxième boisson', '↓', 'Placez le gobelet'],
    }[mode];
    c.fillStyle = '#fff7e6';
    c.font = 'bold 48px Georgia';
    c.fillText(line, 300, 182, 551);
    c.fillStyle = '#ffe1a3';
    c.font = 'bold 102px Arial';
    c.fillText(value, 300, 321, 545);
    c.fillStyle = '#436554';
    c.fillRect(60, 384, 480, 12);
    if (mode === 'preparation') {
      c.fillStyle = '#ffce7e';
      c.fillRect(60, 384, 480 * fill, 12);
    }
    c.fillStyle = '#fff7e6';
    c.font = 'bold 39px Arial';
    c.fillText(detail, 300, 477, 567);
    ticket.needsUpdate = true;
    screen.material.map = ticket;
  }
  function selection(ray) {
    const uv = ray.intersectObject(screen)[0]?.uv;
    if (!uv) return;
    const row = ((1 - uv.y) * 1100 - 149) / 465;
    if (row < 0 || row >= 2 || row % 1 > 0.928) return;
    return drinks[Math.floor(row) * 3 + Math.min(2, Math.floor(uv.x * 3))][2];
  }
  disc(0.029, 0.016, steel, -0.132, 0.745, 0.79);
  disc(0.024, 0.012, rubber, -0.132, 0.745, 0.802);
  const lens = add(new T.SphereGeometry(0.017, 20, 12), surface(0x17221e, 0.48, 0.12), -0.132, 0.745, 0.806);
  lens.scale.z = 0.53;
  const led = basic({ color: 0xffe98a });
  disc(0.012, 0.008, led, -0.075, 0.744, 0.8);
  const glowMap = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.31, '#ffffff6b');
    g.addColorStop(1, '#ffffff00');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const glow = plane(
    0.088,
    0.088,
    basic({ map: glowMap, blending: T.AdditiveBlending, transparent: true, depthWrite: false }),
    -0.075,
    0.744,
    0.807,
  );
  const nfc = paint(256, 256, (c) => {
    c.strokeStyle = '#fff6d8';
    c.lineWidth = 10;
    c.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc(47, 104, 43 + i * 34, -0.53, 0.53);
      c.stroke();
    }
    c.fillStyle = '#fff6d8';
    c.font = 'bold 23px Arial';
    c.textAlign = 'center';
    c.fillText('SANS CONTACT', 128, 223);
  });
  const readerRim = surface(0xcd9f54, 0.73, 0.291);
  const reader = box(0.198, 0.228, 0.066, 0.028, readerRim, 0.388, 0.411, 0.811);
  box(0.178, 0.206, 0.048, 0.022, black, 0.388, 0.411, 0.834);
  plane(0.159, 0.159, basic({ map: nfc, transparent: true }), 0.388, 0.422, 0.859);
  const stripe = basic({ color: 0x9aaa85 });
  box(0.088, 0.007, 0.003, 0.001, stripe, 0.388, 0.328, 0.861);
  for (let i = 0; i < 6; i++) box(0.147, 0.01, 0.011, 0.004, steel, 0.388, 0.607 + i * 0.022, 0.788);
  // Speaker grille, keyed service lock and retrieval flap.
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 8; i++) disc(0.006, 0.008, rubber, 0.323 + i * 0.018, 0.162 + j * 0.021, 0.786);
  disc(0.033, 0.023, steel, 0.388, 0.076, 0.801);
  box(0.006, 0.032, 0.006, 0.003, black, 0.388, 0.076, 0.815);
  // The frame is made of four rails to leave the centre open.
  const bayMap = paint(768, 540, (c, w, h) => {
    const g = c.createRadialGradient(364, 90, 18, 384, 145, 440);
    g.addColorStop(0, '#ffe9bd');
    g.addColorStop(0.48, '#a6a18b');
    g.addColorStop(1, '#23241d');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < h; i++) {
      c.fillStyle = 'rgba(0,0,0,' + Math.random() * 0.09 + ')';
      c.fillRect(0, i, w, 1);
    }
  });
  plane(0.702, 0.556, basic({ map: bayMap }), 0, -0.3, 0.492);
  for (const s of [-1, 1]) {
    box(0.054, 0.639, 0.054, 0.014, gold, s * 0.379, -0.315, 0.744);
    box(0.046, 0.602, 0.062, 0.015, black, s * 0.364, -0.318, 0.758);
    box(0.029, 0.504, 0.279, 0.012, steel, s * 0.338, -0.318, 0.628);
    box(0.782, 0.056, 0.055, 0.012, gold, 0, -0.315 + s * 0.291, 0.747);
    box(0.746, 0.053, 0.065, 0.016, black, 0, -0.315 + s * 0.277, 0.758);
  }
  box(0.645, 0.021, 0.036, 0.009, basic({ color: 0xffeac2 }), 0, -0.068, 0.739);
  const light = new T.PointLight(0xffe2b1, 0.074, 0.63, 1.54);
  light.position.set(-0.084, -0.139, 0.694);
  root.add(light);
  cylinder(0.063, 0.092, chrome, 0, -0.107, 0.636);
  cylinder(0.034, 0.031, black, 0, -0.164, 0.636);
  box(0.663, 0.037, 0.319, 0.018, rubber, 0, -0.55, 0.65);
  for (let i = -13; i <= 13; i++) box(0.014, 0.011, 0.278, 0.004, steel, i * 0.024, -0.529, 0.646);
  box(0.709, 0.036, 0.034, 0.014, steel, 0, -0.55, 0.809);
  const deco = paint(1400, 438, (c, w, h) => {
    c.strokeStyle = '#ddb46c';
    c.lineWidth = 4;
    for (let j = 0; j < 6; j++) {
      c.beginPath();
      c.moveTo(0, h);
      for (let x = 0; x < w; x += 5) {
        const y = 188 + j * 25 + Math.sin(x * 0.011 + j * 0.58) * 46 + Math.sin(x * 0.02 - j * 0.18) * 13;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    c.fillStyle = '#ffdf99';
    c.textAlign = 'center';
    c.font = 'bold 47px Arial';
    c.fillText('R É C U P É R E Z   V O T R E   B O I S S O N', 700, 74);
  });
  plane(0.986, 0.307, basic({ map: deco, transparent: true }), 0, -0.811, 0.769);
  for (let j = 0; j < 3; j++) box(0.677, 0.014, 0.006, 0.003, rubber, 0, -1.072 - 0.023 * j, 0.747);
  // Paper cup, rising liquid, crema and pour.
  const cup = new T.Group();
  root.add(cup);
  cup.position.set(0, -0.521, 0.636);
  const profile = [
    [0, 0],
    [0.072, 0],
    [0.078, 0.006],
    [0.085, 0.019],
    [0.107, 0.11],
    [0.109, 0.145],
    [0.108, 0.15],
    [0.104, 0.152],
    [0.1, 0.15],
    [0.097, 0.119],
    [0.076, 0.034],
    [0.064, 0.022],
    [0, 0.022],
  ];
  add(
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      64,
    ),
    ceramic,
    0,
    0,
    0,
    cup,
  );
  const badge = paint(256, 256, (c) => {
    c.fillStyle = '#1b4736';
    c.textAlign = 'center';
    c.font = 'italic 180px Georgia';
    c.fillText('U', 128, 176);
    c.fillRect(68, 199, 120, 5);
  });
  const emblem = add(
    new T.CylinderGeometry(0.108, 0.087, 0.096, 48, 1, true, -0.48, 0.96),
    basic({ map: badge, transparent: true }),
    0,
    0.08,
    0,
    cup,
  );
  emblem.scale.set(1.052, 1, 1.052);
  const drink = surface(0x652911, 0.1, 0.26);
  const liquid = add(new T.CylinderGeometry(0.096, 0.096, 0.003, 64), drink, 0, 0.02, 0, cup);
  const stream = cylinder(0.009, 0.26, drink, 0, -0.215, 0.636);
  const steam = [];
  for (let i = 0; i < 6; i++) {
    const s = new T.Sprite(
      new T.SpriteMaterial({ map: glowMap, opacity: 0.2, transparent: true, depthWrite: false }),
    );
    root.add(s);
    steam.push(s);
  }

  let start = 0,
    lastMode,
    wasCollected = false,
    taken = 0;
  function update(t, mode, audio, collected, item, price) {
    if (mode !== lastMode) {
      lastMode = mode;
      start = t;
    }
    if (collected && !wasCollected) taken = t;
    wasCollected = collected;
    const lift = collected ? Math.min(1, (t - taken) * 2.1) : 0;
    cup.visible = lift < 1;
    cup.position.set(-lift * 0.21, -0.521 + lift * 0.09, 0.636 + lift * 0.75);
    cup.scale.setScalar(1 - lift ** 5);
    const pulse = 0.56 + 0.32 * Math.sin(t * (audio === 'speaking' ? 10 : 3));
    const pay = mode === 'paiement';
    led.color.set(mode === 'veille' ? 0xffc478 : audio === 'speaking' ? 0xffe5a5 : 0xb7ff94);
    glow.material.color.copy(led.color);
    glow.material.opacity = pulse;
    readerRim.emissive.set(pay ? 0xffbe5b : 0);
    readerRim.emissiveIntensity = pulse;
    stripe.color.set(pay ? 0xafff97 : 0x899277);
    const brewing = mode === 'preparation',
      ready = mode === 'remerciement';

    const fill = ready ? 1 : brewing ? T.MathUtils.clamp((t - start - 0.55) / 4.85, 0, 1) : 0;
    updateScreen(mode, price, fill, collected);
    const type = item?.type;
    drink.color.set(
      type === 'blanc'
        ? 0xffdfa8
        : type === 'cappuccino'
          ? 0xe3b577
          : item?.family === 'the'
            ? 0x9e5914
            : item?.milk
              ? 0xaf6737
              : 0x69300e,
    );
    liquid.visible = fill > 0;
    liquid.position.y = 0.034 + fill * (type === 'court' ? 0.055 : 0.097);
    liquid.scale.x = liquid.scale.z = 0.81 + fill * 0.19;
    stream.visible = brewing && t - start > 0.44 && fill < 1;
    stream.scale.x = stream.scale.z = 1 + 0.09 * Math.sin(t * 35);
    stream.scale.y = (0.343 - liquid.position.y) / 0.26;
    stream.position.y = -0.179 - stream.scale.y * 0.13;
    steam.forEach((s, i) => {
      s.visible = fill > 0.4 && !collected;
      const p = (t * 0.65 + i / steam.length) % 1;
      s.position.set(Math.sin(i * 9 + t * 2) * 0.04, -0.37 + p * 0.173, 0.66);
      s.scale.set(0.075 + p * 0.075, 0.11, 1);
      s.material.opacity = 0.19 * Math.sin(Math.PI * p);
    });
  }
  return { root, update, reader, cup, selection };
}
