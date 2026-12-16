function createInterior(world) {
  const {
    T,
    scene,
    rand,
    range,
    pick,
    v,
    mesh,
    inst,
    cube,
    ball,
    cyl,
    cone,
    box,
    oval,
    rock,
    rod,
    limb,
    region,
    woodMat,
    stoneMat,
    board,
    post,
    paint,
    label,
    shadow,
    solid,
  } = world;
  const pi = Math.PI,
    H = 3.24,
    side = 3.65,
    rear = 6.6;
  const stoneColors = [0xf1dfc7, 0xf2e5d7, 0xe9ddd5, 0xc3bbad, 0xe8c5a5, 0xffeee0, 0xcabdb7];
  const blocks = Array.from({ length: 15 }, (_, i) => {
    const g = new T.RoundedBoxGeometry(1, 1, 1, 1, range(0.055, 0.105));
    const a = range(-0.096, 0.096),
      b = range(-0.09, 0.09),
      p = g.attributes.position;
    for (let n = 0; n < p.count; n++) {
      const x = p.getX(n),
        y = p.getY(n),
        z = p.getZ(n);
      p.setXYZ(n, x + a * y * z, y + b * x * z, z);
    }
    g.computeVertexNormals();
    return region(g, range(0.008, 0.384), range(0.51, 0.89), 0.093, 0.082);
  });
  const mortar = 0x856d59;
  function wall(x, z, length, y0, y1, turn = 0) {
    const height = y1 - y0,
      rows = Math.max(1, Math.round(height / 0.29)),
      row = height / rows;
    box(x, (y0 + y1) / 2, z, length, height, 0.29, mortar, 0, turn);
    if (y0 < 1.6) solid(x, z, turn ? 0.43 : length, turn ? length : 0.43);
    for (let i = 0; i < rows; i++) {
      let d = 0;
      while (d < length - 0.001) {
        let w = range(0.32, 0.68);
        if (length - d - w < 0.255) w = length - d;
        const u = d + w / 2 - length / 2;
        inst(
          pick(blocks),
          x + u * Math.cos(turn),
          y0 + row * (i + 0.5),
          z - u * Math.sin(turn),
          w + 0.004,
          row + 0.003,
          range(0.37, 0.445),
          pick(stoneColors),
          0,
          turn,
          range(-0.018, 0.018),
          stoneMat,
        );
        d += w;
      }
    }
  }
  // The doorways are empty space between the piers, with a keystone and a vaulted soffit.
  function arch(cx, z, r) {
    const spring = 1.77,
      count = 15,
      outer = r + 0.245;
    wall(-side + (cx - r + side) / 2, z, cx - r + side, 0, H);
    wall(side - (side - cx - r) / 2, z, side - cx - r, 0, H);
    wall(cx, z, 2 * r, spring + r, H);
    for (let i = 0; i < count; i++) {
      const a = (i * pi) / count,
        b = ((i + 1) * pi) / count;
      const s = new T.Shape();
      s.moveTo(r * Math.cos(a), r * Math.sin(a));
      s.lineTo(r * Math.cos(b), r * Math.sin(b));
      s.lineTo(r * Math.cos(b), r + 0.004);
      s.lineTo(r * Math.cos(a), r + 0.004);
      s.closePath();
      const fillGeo = new T.ExtrudeGeometry(s, { depth: 0.38, bevelEnabled: false });
      const fillUV = fillGeo.attributes.uv,
        points = fillGeo.attributes.position;
      for (let k = 0; k < points.count; k++)
        fillUV.setXY(k, 0.23 + 0.148 * points.getX(k), 0.54 + 0.268 * points.getY(k));
      const infill = mesh(fillGeo, stoneMat, cx, spring, z - 0.19);
      infill.receiveShadow = infill.castShadow = true;
      const o = outer + (i === 7 ? 0.07 : 0),
        block = new T.Shape(),
        aa = a + 0.005,
        bb = b - 0.005;
      block.moveTo((r - 0.02) * Math.cos(aa), (r - 0.02) * Math.sin(aa));
      block.lineTo(o * Math.cos(aa), o * Math.sin(aa));
      block.lineTo(o * Math.cos(bb), o * Math.sin(bb));
      block.lineTo((r - 0.02) * Math.cos(bb), (r - 0.02) * Math.sin(bb));
      block.closePath();
      const geo = new T.ExtrudeGeometry(block, {
        depth: 0.52,
        bevelThickness: 0.009,
        bevelSize: 0.006,
        bevelSegments: 1,
      });
      const { uv, position: p } = geo.attributes;
      for (let j = 0; j < p.count; j++) {
        const side = Math.abs(geo.attributes.normal.getZ(j)) < 0.5;
        const u = side ? p.getZ(j) : p.getX(j);
        const v = side ? p.getX(j) * Math.sin(a) - p.getY(j) * Math.cos(a) : p.getY(j);
        uv.setXY(j, 0.24 + u * 0.129, 0.56 + v * 0.24);
      }
      inst(geo, cx, spring, z - 0.26, 1, 1, 1, pick([0xffedd7, 0xffefcf, 0xfff3e7]), 0, 0, 0, stoneMat);
    }
    for (const dir of [-1, 1]) {
      const x = cx + dir * (r + 0.128);
      for (let i = 0; i < 6; i++)
        inst(
          pick(blocks),
          x,
          ((i + 0.5) * spring) / 6,
          z,
          0.285,
          spring / 6,
          0.53,
          0xffeddb,
          0,
          0,
          0,
          stoneMat,
        );
      inst(blocks[5], x, spring - 0.074, z, 0.345, 0.115, 0.61, 0xd4bfab, 0, 0, 0, stoneMat);
    }
  }
  arch(-2.04, 0, 1.035);
  arch(1.59, rear, 0.98);
  const wood = 0xf0cdac,
    dark = 0x957664,
    iron = 0x372d28,
    brass = 0xb88b47;
  for (const s of [-1, 1]) {
    const x = side * s;
    wall(x, 0.94, 2.24, 0, H, pi / 2);
    wall(x, 5.665, 2.23, 0, H, pi / 2);
    wall(x, 3.305, 2.49, 0, 1.01, pi / 2);
    wall(x, 3.305, 2.49, 2.56, H, pi / 2);
    board(x, 1.024, 3.305, 2.7, 0.135, 0.58, wood, pi / 2);
    board(x, 2.56, 3.305, 2.75, 0.195, 0.53, wood, pi / 2);
    for (const d of [-1, 1]) {
      post(x, 1.8, 3.305 + d * 1.17, 0.145, 1.56, 0.45, wood, pi / 2);
      for (let i = 0; i < 6; i++)
        post(x + s * 0.29, 1.78, 3.305 + d * (1.34 + 0.14 * i), 0.134, 1.46, 0.079, 0x829783, pi / 2);
      for (const y of [1.32, 2.26])
        board(x + s * 0.345, y, 3.305 + d * 1.69, 0.85, 0.093, 0.05, dark, pi / 2);
    }
    post(x, 1.8, 3.305, 0.084, 1.51, 0.115, wood);
    for (const z of [0.3, 1.97, 4.64, 6.32]) post(s * 3.4, 1.57, z, 0.21, 3.14, 0.205, wood);
    for (const z of [0, rear]) {
      const angle = z === 0 ? 0 : pi;
      const signX = z === 0 ? -2.04 : 1.59;
      if (s === 1) {
        // Exterior location plaque above the entrance.
        label(signX, 3.06, z + (z === 0 ? -0.29 : 0.29), 1.29, 0.306, 'U Baristu', angle + pi, '', '#703728');
      }
    }
  }
  // Flagstones and the pitched timber roof.
  const floorGeo = region(new T.PlaneGeometry(7.5, 3.32), 0.004, 0.507, 0.992, 0.483);
  for (const z of [1.65, 4.95]) {
    const slab = mesh(floorGeo, woodMat, 0, 0.001, z);
    slab.rotation.x = -pi / 2;
    slab.receiveShadow = true;
  }
  for (const z of [0.29, 1.98, 4.64, 6.3]) {
    board(0, 2.976, z, 7.2, 0.19, 0.235, dark);
    for (const d of [-1, 1]) board(d * 2.99, 2.69, z, 1.14, 0.125, 0.14, wood, 0, -d * 0.72);
  }
  for (let i = -6; i <= 6; i++) board(i * 0.537, 3.098, 3.3, 6.91, 0.158, 0.157, wood, pi / 2);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) board(s * 1.85, 3.18, 0.475 + i * 0.947, 3.72, 0.092, 0.952, wood);
    board(s * 1.991, 3.73, 3.3, 4.24, 0.15, 7.55, wood, 0, -s * 0.309);
    for (let i = 0; i < 39; i++)
      inst(
        cyl,
        s * 2.04,
        3.805,
        -0.424 + i * 0.196,
        0.222,
        4.28,
        0.222,
        pick([0x9d4a2d, 0xaf5937, 0xc87546, 0xb46548]),
        0,
        0,
        pi / 2 - s * 0.309,
      );
    for (const z of [0, rear]) {
      for (let i = 0; i < 6; i++)
        board(s * (1.75 - i * 0.3), 3.29 + i * 0.188, z, 3.56 - i * 0.596, 0.19, 0.24, wood);
      board(1.99 * s, 3.7, z + (z === 0 ? -0.37 : 0.37), 4.21, 0.165, 0.13, wood, 0, -s * 0.309);
    }
  }
  inst(cyl, 0, 4.43, 3.3, 0.24, 7.75, 0.24, 0xad5031, pi / 2);
  box(2.62, 4.06, 5.3, 0.61, 1.88, 0.59, 0x836452);
  for (let i = 0; i < 6; i++)
    inst(pick(blocks), 2.62, 3.64 + i * 0.25, 5.3, 0.665, 0.258, 0.66, 0xe7d2c0, 0, 0, 0, stoneMat);
  box(2.62, 5.06, 5.3, 0.78, 0.13, 0.78, 0x9a7456);
  // Joinery, drawers and brass pulls.
  function cabinet(x, z, w, h, d) {
    solid(x, z, w, d);
    shadow(x, 0.008, z, w + 0.92, d + 0.68);
    box(x, h / 2, z, w - 0.08, h - 0.075, d - 0.065, 0x442718);
    for (let i = 0; i < Math.round(w / 0.111); i++) {
      const n = Math.round(w / 0.111);
      post(x - w / 2 + ((i + 0.5) * w) / n, h / 2, z, w / n - 0.005, h - 0.095, d - 0.048, wood);
    }
    for (const y of [0.11, h - 0.118]) board(x, y, z, w, 0.099, d, dark);
    board(x, h - 0.046, z, w + 0.102, 0.092, d + 0.09, 0xffe6be);
    for (const l of [-1, 1]) {
      const px = x + l * w * 0.237;
      board(px, h - 0.241, z + d / 2, w * 0.449, 0.16, 0.047, wood);
      rod(px, h - 0.24, z + d / 2 + 0.043, 0.026, 0.057, brass, pi / 2);
    }
  }
  solid(0, 0.689, 1.19, 0.914);
  shadow(0, 0.006, 0.673, 2, 1.64);
  cabinet(2.16, 0.592, 2.55, 0.826, 0.763);
  for (const y of [1.73, 2.44]) {
    board(2.256, y, 0.405, 2.25, 0.075, 0.405, wood);
    for (const x of [1.32, 3.179]) board(x, y - 0.145, 0.369, 0.39, 0.066, 0.059, dark, pi / 2, pi * 0.24);
  }
  function pot(x, y, z, s, color) {
    inst(cyl, x, y + s * 0.39, z, s * 0.92, s * 0.78, s * 0.92, color);
    rod(x, y + s * 0.78, z, s * 0.54, s * 0.14, color);
    rod(x, y + s * 0.851, z, s * 0.468, s * 0.015, 0x452a17);
  }
  function flowers(x, y, z, s) {
    pot(x, y, z, s, 0xa4492c);
    for (let j = 0; j < 20; j++) {
      const theta = rand() * 6.28,
        dx = Math.sin(theta),
        dz = Math.cos(theta),
        r = range(0.18, 0.69) * s;
      oval(
        x + dx * r,
        y + s * range(0.87, 1.43),
        z + dz * r,
        s * 0.52,
        s * 0.225,
        s * 0.42,
        pick([0x496733, 0x69813c, 0x375733]),
        0.5,
        theta,
      );
      if (j % 2)
        rock(
          x + dx * r,
          y + s * range(1.38, 1.91),
          z + dz * r,
          s * 0.27,
          s * 0.19,
          s * 0.26,
          pick([0xe24928, 0xff8e43, 0xfcf0ce]),
        );
    }
  }
  for (const d of [-1, 1]) for (const z of [2.52, 3.99]) flowers(d * 3.59, 1.095, z, 0.285);
  flowers(1.2, 0.829, 0.605, 0.298);
  flowers(3.037, 2.48, 0.39, 0.213);
  const ivory = 0xffeed1,
    terra = 0xb85237;
  function vessel(x, y, z, r, h, c) {
    const profile = [
      [0, 0],
      [0.75, 0],
      [0.92, 0.1],
      [1, 0.55],
      [0.92, 0.74],
      [0.52, 0.835],
      [0.48, 0.95],
      [0.6, 0.96],
      [0.58, 1],
      [0.41, 1],
      [0.32, 0.82],
      [0, 0.76],
    ];
    inst(
      new T.LatheGeometry(
        profile.map(([u, f]) => new T.Vector2(u, f)),
        22,
      ),
      x,
      y,
      z,
      r,
      h,
      r,
      c,
    );
  }
  vessel(1.41, 2.48, 0.41, 0.145, 0.384, terra);
  vessel(1.72, 2.48, 0.41, 0.125, 0.313, ivory);
  for (let i = 0; i < 3; i++) {
    const x = 1.45 + i * 0.389;
    rod(x, 1.951, 0.4, 0.139, 0.366, [0xaa4827, 0xd1a370, 0x6a764a][i]);
    rod(x, 2.145, 0.4, 0.147, 0.045, brass);
    oval(x, 2.19, 0.4, 0.062, 0.047, 0.062, brass);
    label(x, 1.953, 0.553, 0.202, 0.095, ['Caffè', 'Cacao', 'Tè'][i], 0, '', '#57372a');
  }
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) {
      const x = 2.697 + i * 0.231;
      rod(x, 1.84 + j * 0.123, 0.458, 0.089, 0.133, ivory);
      inst(new T.TorusGeometry(0.045, 0.012, 6, 12), x + 0.08, 1.84 + j * 0.123, 0.458, 1, 1, 1, ivory);
    }
  for (let i = 0; i < 3; i++) rod(2.4, 0.861 + i * 0.068, 0.668, 0.172 - i * 0.012, 0.065, ivory);
  vessel(2.89, 0.83, 0.62, 0.166, 0.478, 0xc75c36);
  // Small still life with dried wild herbs hanging from the rack.
  for (let j = 0; j < 3; j++) {
    const x = 1.59 + j * 0.325;
    for (let i = 0; i < 23; i++) {
      const end = [x + range(-0.108, 0.108), range(1.25, 1.415), range(0.4, 0.565)];
      limb([x, 1.7, 0.515], end, 0.005, 0x756731);
      oval(
        ...end,
        0.035,
        0.149,
        0.032,
        pick(
          [
            [0x758848, 0x4e6035],
            [0xb49048, 0xe5ac46],
            [0x836381, 0x906588],
          ][j],
        ),
        rand() * 0.41,
        0.24,
        range(-0.3, 0.3),
      );
    }
  }
  // Turned wood bench below the west window.
  for (const d of [-1, 1]) {
    solid(3.061 * d, 3.36, 0.512, 2.18);
    board(3.06 * d, 0.479, 3.36, 2.18, 0.106, 0.521, wood, pi / 2);
    for (const j of [-1, 1]) board(3.06 * d, 0.223, 3.36 + j * 0.79, 0.435, 0.451, 0.114, wood);
    shadow(3.03 * d, 0.009, 3.36, 1.16, 2.96);
  }
  function barrel(x, z, h) {
    const g = region(
      new T.LatheGeometry(
        [
          [0.321, 0],
          [0.393, 0.5],
          [0.32, 1],
        ].map((p) => new T.Vector2(...p)),
        28,
      ),
      0.012,
      0.011,
      0.974,
      0.47,
    );
    inst(g, x, 0, z, h, h, h, wood, 0, 0, 0, woodMat);
    for (const a of [0.06, 0.26, 0.735, 0.94])
      rod(x, h * a, z, (a === 0.06 || a === 0.94 ? 0.338 : 0.37) * h, 0.05 * h, iron);
    inst(
      region(cyl.clone(), 0.01, 0.01, 0.95, 0.43),
      x,
      h,
      z,
      0.64 * h,
      0.033,
      0.64 * h,
      wood,
      0,
      0,
      0,
      woodMat,
    );
    solid(x, z, 0.724 * h, 0.724 * h);
    shadow(x, 0.008, z, h * 1.41, h * 1.41);
  }
  barrel(-2.87, 5.809, 1.18);
  barrel(-1.981, 5.89, 0.821);
  barrel(2.985, 5.84, 1.04);
  barrel(-3.676, -1.276, 1.03);
  barrel(3.37, -1.063, 0.99);
  // Lit pendants.
  const bulb = new T.MeshBasicMaterial({ color: 0xffe398 });
  const lightMap = paint(96, 96, (c) => {
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, '#ffb74ad4');
    g.addColorStop(0.28, '#ffae382f');
    g.addColorStop(1, '#ff9b2300');
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
  });
  for (const [x, y, z] of [
    [1.12, 2.52, 1.09],
    [-1.137, 2.495, 1.09],
    [-1.16, 2.4, 5.521],
  ]) {
    rod(x, (y + 3.3) / 2, z, 0.013, 3.18 - y, iron);
    rod(x, y + 0.13, z, 0.068, 0.121, brass);
    inst(cone, x, y + 0.064, z, 0.405, 0.184, 0.405, iron);
    rod(x, y - 0.022, z, 0.202, 0.021, brass);
    mesh(new T.SphereGeometry(0.081, 16, 10), bulb, x, y - 0.086, z);
    const flare = new T.Sprite(
      new T.SpriteMaterial({
        map: lightMap,
        transparent: true,
        opacity: 0.91,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    flare.position.set(x, y - 0.09, z + 0.077);
    flare.scale.setScalar(0.841);
    scene.add(flare);
  }
  // Tasting counter at the far end.
  cabinet(-0.689, 5.86, 1.54, 0.892, 0.7);
  flowers(-1.1, 0.895, 5.97, 0.325);
  vessel(-0.42, 0.896, 5.914, 0.162, 0.443, ivory);
  label(-0.523, 1.974, 6.335, 1.813, 0.593, 'A Bergeria', pi, 'LAIT  •  CAFÉ  •  MAQUIS');
}
