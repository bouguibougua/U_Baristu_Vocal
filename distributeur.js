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
  // Enseigne rétroéclairée.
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
  // Décor fixe sur la tôle émaillée, sans dalle ni commandes en façade.
  const illustration = paint(1500, 695, (c, w, h) => {
    const ink = '#ffedca', brass = '#edbb76';
    c.lineJoin = c.lineCap = 'round';
    function stroke(path, color, width) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke(new Path2D(path));
    }
    function fill(path, color) {
      c.fillStyle = color;
      c.fill(new Path2D(path));
    }
    // Les pentes du maquis encadrent la tasse.
    stroke('M33 451L202 274L269 316L386 170L542 350L627 292L727 430L859 347L968 198L1084 278L1163 117L1465 451', brass, 8);
    fill('M190 305L270 322L390 174L350 298L402 260L363 370L267 352L227 365Z', brass);
    fill('M972 199L1084 274L1164 117L1221 234L1170 197L1115 332L1070 306L985 347Z', brass);
    c.beginPath();
    c.arc(510, 149, 49, 0, pi * 2);
    c.fillStyle = brass;
    c.fill();
    for (let i = 0; i < 4; i++) {
      const y = 446 + i * 32;
      stroke('M34 ' + y + ' Q217 ' + (y - 115 + i * 32) + ' 459 ' + (y + 22) +
        ' T856 ' + y + ' Q1137 ' + (y - 131 + i * 28) + ' 1466 ' + y, brass, 6);
    }
    c.clearRect(419, 332, 634, 272);
    stroke('M945 392 C1106 330 1082 539 894 522', ink, 30);
    fill('M492 343 H972 Q951 559 816 579 H648 Q520 554 492 343Z', ink);
    stroke('M398 587 Q715 656 1091 587', ink, 22);
    c.fillStyle = '#482714';
    c.beginPath();
    c.ellipse(732, 343, 240, 26, 0, 0, pi * 2);
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 12;
    c.stroke();
    for (const [x, y] of [[624, 145], [730, 42], [832, 110]]) {
      c.save();
      c.translate(x, 274);
      c.scale(1, (274 - y) / 230);
      stroke('M0 0 C87 -99 -87 -131 0 -230', ink, 19);
      c.restore();
    }
  });
  plane(0.959, 0.444, basic({ map: illustration, transparent: true }), 0, 0.529, 0.763);
  // Haut-parleur à lames métalliques et grille tissée en retrait.
  box(0.607, 0.212, 0.028, 0.031, gold, -0.153, 0.154, 0.763);
  box(0.581, 0.188, 0.03, 0.023, rubber, -0.153, 0.154, 0.769);
  const weave = paint(1152, 236, (ctx, w, h) => {
    ctx.fillStyle = '#282727';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#090d0d';
    for (let j = 0; j < h; j += 8) {
      for (let i = j % 16 ? 0 : 4; i < w; i += 8) {
        ctx.beginPath();
        ctx.arc(i, j, 3, 0, 2 * pi);
        ctx.fill();
      }
    }
  });
  plane(0.548, 0.16, basic({ map: weave }), -0.153, 0.154, 0.785);
  for (let j = -3; j <= 3; j++) {
    box(0.55 - 0.003 * j ** 2, 0.008, 0.013, 0.004, gold, -0.153, 0.154 + 0.022 * j, 0.789);
  }
  for (let i = -3; i <= 3; i++)
    box(0.008, 0.153, 0.006, 0.002, black, -0.153 + 0.076 * i, 0.154, 0.786);
  // TPE sans contact : marquage imprimé, quatre voyants et aucune touche.
  const readerX = 0.335;
  box(0.249, 0.284, 0.05, 0.025, rubber, readerX, 0.157, 0.771);
  box(0.245, 0.277, 0.04, 0.019, gold, readerX, 0.157, 0.799);
  box(0.228, 0.263, 0.038, 0.017, black, readerX, 0.157, 0.816);
  const contactless = paint(512, 512, (ctx, w, h) => {
    ctx.strokeStyle = ctx.fillStyle = '#fff1cb';
    ctx.lineWidth = 19;
    ctx.lineCap = 'round';
    ctx.save();
    ctx.translate(173, 200);
    ctx.rotate(-0.2);
    ctx.beginPath();
    ctx.roundRect(-123, -80, 246, 160, 20);
    ctx.stroke();
    ctx.fillRect(-120, -40, 240, 28);
    ctx.fillRect(-92, 26, 54, 18);
    ctx.restore();
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(267, 176, 82 + 38 * i, -0.61, 0.61);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.font = 'bold 55px Arial';
    ctx.fillText('PAIEMENT', w / 2, 399);
    ctx.font = 'bold 44px Arial';
    ctx.fillText('SANS CONTACT', w / 2, 458);
  });
  plane(0.202, 0.202, basic({ map: contactless, transparent: true }), readerX, 0.138, 0.836);
  const lamps = Array.from({ length: 4 }, (_, n) => {
    const lamp = basic({ color: 0x526159 });
    box(0.034, 0.012, 0.004, 0.002, lamp, readerX + (n - 1.5) * 0.045, 0.258, 0.836);
    return lamp;
  });
  // La carte virtuelle n’apparaît que sur acceptation du paiement simulé.
  const card = box(0.224, 0.142, 0.005, 0.003, dark, 0, 0, 0);
  const cardPrint = paint(640, 396, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#577971');
    bg.addColorStop(1, '#132f2b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#efc77a';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(616, 480, 235 + 21 * i, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffedca';
    ctx.font = 'italic bold 60px Georgia';
    ctx.fillText('U Baristu', 36, 85);
    ctx.font = 'bold 27px Arial';
    ctx.fillText('CARTE DÉMO', 38, 348);
    ctx.fillStyle = '#ebc37a';
    ctx.beginPath();
    ctx.roundRect(43, 149, 114, 88, 14);
    ctx.fill();
    ctx.strokeStyle = '#9b6e3d';
    ctx.strokeRect(77, 165, 47, 56);
    ctx.beginPath();
    for (let y = 172; y < 225; y += 21) {
      ctx.moveTo(43, y);
      ctx.lineTo(77, y);
      ctx.moveTo(124, y);
      ctx.lineTo(157, y);
    }
    ctx.stroke();
  });
  add(new T.PlaneGeometry(0.222, 0.14), basic({ map: cardPrint }), 0, 0, 0.003, card);
  function updateTerminal(t, mode, elapsed) {
    const waiting = mode === 'paiement';
    const accepted = mode === 'preparation' && elapsed >= 0.58;
    lamps.forEach((lamp, index) => {
      const lit = waiting && index <= Math.floor((t * 5) % 4);
      lamp.color.set(accepted ? 0x7aff8d : lit ? 0xffc258 : 0x4c5a51);
    });
    card.visible = mode === 'preparation' && elapsed < 1.65;
    if (card.visible) {
      const approach = T.MathUtils.smoothstep(elapsed, 0, 0.65) - T.MathUtils.smoothstep(elapsed, 1, 1.65);
      const gap = 1 - approach;
      card.position.set(readerX + 0.055 + gap * 0.38, 0.137 - gap * 0.5, 0.914 + gap * 0.54);
      card.rotation.set(0.15 + gap * 0.24, -0.12 - gap * 0.38, -0.14 + gap * 0.22);
    }
  }
  // Capteur de proximité affleurant sous l’enseigne et témoin d’écoute.
  box(0.12, 0.027, 0.006, 0.003, rubber, 0, 0.78, 0.762);
  disc(0.009, 0.004, black, -0.044, 0.78, 0.766);
  const led = basic({ color: 0xffe98a });
  box(0.075, 0.009, 0.004, 0.002, led, 0.009, 0.78, 0.767);
  const glowMap = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.31, '#ffffff6b');
    g.addColorStop(1, '#ffffff00');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const glow = plane(
    0.187, 0.085,
    basic({ map: glowMap, blending: T.AdditiveBlending, transparent: true, depthWrite: false }),
    0.009, 0.78, 0.771,
  );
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
  light.position.set(0, -0.126, 0.731);
  root.add(light);
  const outlets = [-0.154, 0.154];
  for (const x of outlets) {
    cylinder(0.081, 0.055, dark, x, -0.091, 0.636);
    cylinder(0.06, 0.064, chrome, x, -0.139, 0.636);
    cylinder(0.062, 0.012, gold, x, -0.161, 0.636);
    cylinder(0.039, 0.03, rubber, x, -0.184, 0.636);
    const rim = add(new T.TorusGeometry(0.031, 0.006, 10, 32), chrome, x, -0.198, 0.636);
    rim.rotation.x = pi / 2;
  }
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
  // Chaque buse possède son propre gobelet, sa couleur et son niveau de liquide.
  const cream = new T.Color(0xcc8041);
  function createServing(x, index) {
    const cup = new T.Group();
    cup.name = `Tasse ${index + 1}`;
    root.add(cup);
    cup.position.set(x, -0.521, 0.636);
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
    stream.name = `Écoulement ${index + 1}`;
    const steam = [];
    for (let i = 0; i < 6; i++) {
      const s = new T.Sprite(
        new T.SpriteMaterial({ map: glowMap, opacity: 0.2, transparent: true, depthWrite: false }),
      );
      root.add(s);
      steam.push(s);
    }

    let taken = null;
    return function serve(t, elapsed, mode, item, collected) {
      const brewing = mode === 'preparation';
      const ready = mode === 'remerciement';
      if (collected && taken === null) taken = t;
      if (!collected) taken = null;
      const lift = collected ? T.MathUtils.smoothstep(t - taken, 0, 0.62) : 0;
      cup.visible = lift < 1 && (index === 0 || !!item);
      cup.position.set(x * (1 + lift * 0.42), -0.521 + lift * 0.12, 0.636 + lift * 0.75);
      cup.scale.setScalar(1 - lift ** 5);

      const type = item?.type;
      const short = type === 'court';
      const duration = short ? 3.12 : 4.24;
      const fill = ready ? 1 : brewing ? T.MathUtils.clamp((elapsed - 1.22) / duration, 0, 1) : 0;
      drink.color.set(
        type === 'blanc' ? 0xffdfa8 :
        type === 'cappuccino' ? 0xe3b577 :
        item?.family === 'the' ? 0x9e5914 :
        item?.milk ? 0xaf6737 : 0x69300e
      );
      if (item?.intensity === 'corsé') drink.color.multiplyScalar(0.58);
      if (item?.intensity === 'doux') drink.color.lerp(cream, 0.25);
      liquid.visible = fill > 0;
      liquid.position.y = 0.034 + fill * (short ? 0.055 : 0.097);
      liquid.scale.x = liquid.scale.z = 0.81 + fill * 0.19;

      stream.visible = !!item && brewing && elapsed > 1.06 && fill < 1;
      if (stream.visible) {
        const length = (0.326 - liquid.position.y) * T.MathUtils.smoothstep(elapsed, 1.06, 1.22);
        stream.scale.x = stream.scale.z = 1 + 0.09 * Math.sin(t * 35 + index);
        stream.scale.y = length / 0.26;
        stream.position.set(x, -0.195 - length / 2, 0.636);
      }
      steam.forEach((s, i) => {
        s.visible = !!item && fill > 0.4 && !collected;
        if (!s.visible) return;
        const p = (t * 0.65 + i / steam.length + index * 0.33) % 1;
        s.position.set(x + Math.sin(i * 9 + t * 2) * 0.04, -0.37 + p * 0.173, 0.66);
        s.scale.set(0.075 + p * 0.075, 0.11, 1);
        s.material.opacity = 0.19 * Math.sin(Math.PI * p);
      });
    };
  }
  const servings = outlets.map(createServing);
  let start = 0, lastMode;
  function update(t, mode, audio, servedCount, orders) {
    if (mode !== lastMode) {
      lastMode = mode;
      start = t;
    }
    const pulse = 0.56 + 0.32 * Math.sin(t * (audio === 'speaking' ? 10 : 3));
    led.color.set(audio === 'listening' ? 0xb7ff94 : audio === 'speaking' ? 0xffe5a5 : 0xaa7542);
    glow.material.color.copy(led.color);
    glow.material.opacity = pulse;
    updateTerminal(t, mode, t - start);
    servings.forEach((serve, index) => serve(t, t - start, mode, orders[index], index < servedCount));
  }
  return { root, update };
}
