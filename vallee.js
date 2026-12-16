/* Le domaine s'étend du pâturage à la serre. Les reliefs lointains sont
   construits avec des anneaux de sommets, sans panorama ni fond photographique. */
function createValley(w) {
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
    pebble,
    clay,
    foliage,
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
    stops,
    animations,
  } = w;
  const { smoothstep, clamp } = T.MathUtils,
    pi = Math.PI,
    tau = 2 * pi;
  scene.fog = new T.FogExp2(0xc2dcdf, 0.021);
  const sky = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 dir;
      void main(){
        vec3 n=normalize(dir);
        float h=pow(max(0.,n.y),.48);
        float s=max(0.,dot(n,normalize(vec3(-.72,.59,-.57))));
        vec3 col=mix(vec3(1.,.927,.735),vec3(.077,.428,.97),smoothstep(.0,.92,h));
        col+=vec3(1.,.75,.4)*(.47*pow(s,14.)+pow(s,350.)+.98*smoothstep(.9986,.9995,s));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  mesh(new T.SphereGeometry(123, 36, 22), sky);
  const mountains = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide });
  for (let k = 0; k < 3; k++) {
    const count = 218,
      rings = 9,
      g = new T.PlaneGeometry(1, 1, count, rings);
    const p = g.attributes.position,
      colors = [];
    for (let i = 0; i < p.count; i++) {
      const n = (i % (count + 1)) % count,
        t = (n / count) * tau,
        j = Math.floor(i / (count + 1)) / rings;
      const rough =
        Math.sin(t * 7 + k * 2.7) * 0.23 +
        Math.sin(17 * t + k * 3) * 0.153 +
        Math.cos(31 * t + k) * 0.11 +
        Math.sin(83 * t) * 0.049;
      const elev = [5.85, 10.48, 18.64][k] * (1.07 + rough) * Math.sin(j * pi) - 4.5;
      const r = 19 + k * 15 + 23 * j + 2.6 * Math.sin(6 * t + k + 1) + Math.cos(12 * t) * 1.6;
      p.setXYZ(i, Math.sin(t) * r, elev, Math.cos(t) * r);
      const color = new T.Color([0x5e733f, 0x527267, 0x839caa][k]).lerp(
        new T.Color(0xd7b797),
        smoothstep(elev + k, 8, 21),
      );
      color.multiplyScalar(0.63 + 0.3 * Math.cos(t * 37 + j * 4));
      colors.push(...color.toArray());
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    mesh(g, mountains);
  }
  const cloud = new T.MeshBasicMaterial({ color: 0xfff7e6, fog: false });
  for (let i = 0; i < 25; i++) {
    const a = range(0, tau),
      y = range(17, 35);
    for (let j = 0; j < 7; j++) {
      const b = a + j * 0.023;
      inst(
        ball,
        Math.cos(b) * 71,
        y + range(-0.34, 0.4),
        Math.sin(b) * 71,
        range(3, 8),
        range(1, 3.8),
        range(3, 9),
        0xfff8ec,
        0,
        b,
        0,
        cloud,
        false,
      );
    }
  }
  function inside(x, z) {
    return Math.abs(x) < 3.92 && z > -0.26 && z < 6.87;
  }
  function path(x, z) {
    // Walkways to both doorways and around the house.
    const arch =
      z < 0
        ? Math.abs(x + 2.04 + Math.sin(z * 0.64) * 0.72)
        : z > 6.5
          ? Math.abs(x - 1.6 + Math.sin((z - 6.5) * 0.81) * 0.44)
          : 20;
    const ring = Math.abs(Math.max(Math.abs(x) / 5.05, Math.abs(z - 3.3) / 6.92) - 1) * 5.5;
    return Math.min(
      arch,
      ring,
      x > 3 && x < 10 && z < 0 ? Math.abs(x - 6.85) : 20,
      z < 0 ? Math.abs(z + 9) : 20,
    );
  }
  const ground = new T.PlaneGeometry(68, 68, 254, 254);
  const colors = [],
    p = ground.attributes.position;
  const grass = [0x8b9b42, 0x698242, 0xb6b443, 0x9aa349, 0xc0ad57, 0x73893e];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = -p.getY(i),
      d = path(x, z);
    const n =
      0.45 +
      0.21 * Math.sin(x * 1.6 + z * 0.55) +
      0.13 * Math.cos(z * 2.45) +
      0.18 * Math.sin(z * 0.7 - x * 0.88);
    const dist = Math.max(Math.abs(x), Math.abs(z));
    p.setZ(i, -0.014 + smoothstep(dist, 14.7, 25) * (n * 2.56 - 0.48));
    const col = new T.Color(0x719233).lerp(new T.Color(0xc3b95d), n);
    col.lerp(new T.Color(0xcfaa76), 1 - smoothstep(d + rand() * 0.28, 0.68, 1.41));
    col.multiplyScalar(range(0.83, 1.04));
    colors.push(...col.toArray());
  }
  ground.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  // Fine ground grain, pebbles and meadow speckles.
  const earth = paint(512, 512, (c) => {
    c.fillStyle = '#fffbec';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 35040; i++) {
      const n = Math.random();
      c.fillStyle = n > 0.11 ? '#653f2414' : '#40291828';
      c.fillRect(Math.random() * 512, Math.random() * 512, 1 + n * 2, 1 + n);
    }
  });
  earth.wrapS = earth.wrapT = T.RepeatWrapping;
  earth.repeat.set(18, 18);
  const meadow = mesh(ground, new T.MeshLambertMaterial({ map: earth, vertexColors: true }));
  meadow.rotation.x = -pi / 2;
  meadow.receiveShadow = true;
  const blade = new T.BufferGeometry();
  blade.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.58, 1, 0.34], 3));
  blade.computeVertexNormals();
  const wind = { value: 0 };
  foliage.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = wind;
    shader.vertexShader =
      'uniform float windTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      transformed.x+=.39*position.y*sin(windTime*1.7+instanceMatrix[3].x*1.4+instanceMatrix[3].z*.56);
      `,
      );
  };
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    animations.push((t) => {
      wind.value = t;
    });
  const amber = [0xffe7a3, 0xffd12b, 0xf2672a, 0xfff7dc, 0xf9cb4b];
  for (let i = 0; i < 13650; i++) {
    const x = range(-18, 18),
      z = range(-18, 18);
    if (inside(x, z) || (x > 3.32 && x < 10.36 && z < -0.41 && z > -8.57)) continue;
    const d = path(x, z);
    if (d < range(0.5, 1.21)) {
      if (rand() < 0.115)
        inst(
          pebble,
          x,
          -0.01,
          z,
          range(0.033, 0.19),
          range(0.019, 0.046),
          range(0.061, 0.18),
          pick([0x997c5c, 0xdeb887, 0xb89c79]),
          0,
          rand() * 3,
          0,
          clay,
          false,
        );
      continue;
    }
    const h = range(0.073, 0.25) * (1 + 0.26 * Math.cos(x * 3 + z));
    const c = pick(grass);
    for (let j = 0; j < 4; j++)
      inst(
        blade,
        x + range(-0.083, 0.08),
        -0.022,
        z + range(-0.08, 0.08),
        range(0.024, 0.068),
        h * range(0.64, 1.15),
        0.14,
        c,
        0,
        rand() * tau,
        0,
        foliage,
        false,
      );
    if (i % 16 === 0) {
      inst(cyl, x, 0.135, z, 0.013, 0.285, 0.013, 0x607732, 0, 0, 0, clay, false);
      inst(pebble, x, 0.28, z, 0.089, 0.057, 0.091, pick(amber), 0.58, rand() * tau, 0, clay, false);
    }
  }
  // Cypress trees, maritime pines and olive trees with twisted trunks.
  function tree(x, z, h, species) {
    const c = 0x695038,
      r = 0.048 * h;
    if (Math.abs(x) < 14.6 && Math.abs(z) < 14.6) {
      solid(x, z, r * 2, r * 2);
      shadow(x, 0.004, z, h * 0.93, h * 0.67);
    }
    rod(x, 0.24 * h, z, r, 0.57 * h, c);
    if (species === 0) {
      for (let j = 0; j < 3; j++) {
        const s = (1 - 0.19 * j) * h;
        oval(
          x,
          0.449 * h + j * h * 0.143,
          z,
          s * 0.231,
          s * 0.625,
          s * 0.211,
          [0x2d5534, 0x42673a, 0x5c773b][j],
        );
      }
    } else if (species === 1) {
      for (let j = 0; j < 4; j++)
        inst(
          cone,
          x,
          h * (0.45 + 0.145 * j),
          z,
          h * (0.62 - 0.114 * j),
          h * (0.5 - 0.034 * j),
          h * (0.62 - 0.114 * j),
          [0x28583b, 0x376543, 0x44784c, 0x507f50][j],
          0,
          rand(),
          0,
          clay,
          h < 6,
        );
    } else {
      for (let j = 0; j < 6; j++) {
        const a = j * 1.36,
          l = range(0.17, 0.34) * h;
        const u = x + Math.sin(a) * l,
          q = z + Math.cos(a) * l,
          b = h * range(0.56, 0.846);
        limb([x, h * 0.344, z], [u, b, q], 0.029 * h, c);
        for (let i = 0; i < 6; i++)
          rock(
            u + range(-0.59, 0.59),
            b + range(-0.24, 0.39),
            q + range(-0.5, 0.5),
            h * range(0.271, 0.46),
            h * range(0.18, 0.337),
            h * 0.323,
            pick([0x677e41, 0x51713a, 0x7e954f, 0x8a9e49, 0x9aa959]),
            rand(),
            rand(),
            rand(),
          );
      }
    }
  }
  for (let i = 0; i < 172; i++) {
    const a = range(0, tau),
      r = range(18.86, 28);
    tree(Math.sin(a) * r, Math.cos(a) * r, range(2.6, 5.75), i % 4 ? 1 : 0);
  }
  for (const p of [
    [-8.91, -8.4, 4.35],
    [-9.2, 2.1, 4.2],
    [-7.5, 9.3, 4],
    [-1.3, 12.6, 4.2],
    [11.3, -4.5, 4.75],
    [10, 8.8, 4.49],
    [2.5, -11.8, 4.75],
  ])
    tree(...p, 2);
  for (const [x, z] of [
    [-11, -9],
    [-10, 7],
    [-5, 12],
    [4.3, 11.8],
    [5.3, 12.2],
    [9.94, 1.5],
    [10.49, 2.3],
    [1.16, -5.7],
    [0.52, -6.14],
    [-13, -1],
  ])
    tree(x, z, range(4.2, 6.7), 0);
  for (let i = 0; i < 176; i++) {
    const a = rand() * tau,
      r = range(13, 17),
      x = r * Math.sin(a),
      z = r * Math.cos(a);
    if (path(x, z) < 1.17) continue;
    rock(
      x,
      0.085,
      z,
      range(0.78, 1.71),
      range(0.66, 1.49),
      range(0.77, 1.62),
      pick([0x878170, 0x857669, 0x839049, 0x636e39]),
      rand(),
      rand(),
      rand(),
    );
    solid(x, z, 0.94, 0.89);
  }
  function fence(x, z, len, turn = false, outer = false) {
    const n = Math.ceil(len / 1.76),
      a = turn ? 0 : 1,
      b = 1 - a;
    for (let i = 0; i <= n; i++)
      post(x + (a * len * i) / n, 0.489, z + (b * len * i) / n, 0.131, range(0.923, 1.077), 0.127, 0xe9c69e);
    for (const y of [0.34, 0.75])
      board(x + (a * len) / 2, y, z + (b * len) / 2, len, 0.104, 0.062, 0xf2d6ac, (b * pi) / 2);
    if (!outer) solid(x + (a * len) / 2, z + (b * len) / 2, a * len + 0.13, b * len + 0.13);
  }
  for (const d of [-1, 1]) {
    fence(-14.76, d * 14.76, 29.52, false, true);
    fence(d * 14.76, -14.76, 29.52, true, true);
  }
  fence(-10.6, -10.51, 7.36);
  fence(-10.6, -10.51, 9, true);
  fence(-10.6, -1.51, 4.89);
  fence(-3.24, -10.51, 4.09, true);
  // A low trough and the dairy beside the path.
  const metal = new T.MeshStandardMaterial({ color: 0xa8adac, metalness: 0.7, roughness: 0.36 });
  for (const d of [-1, 1]) board(-7.3, 0.26, -2.324 + d * 0.28, 2.1, 0.322, 0.059);
  for (const d of [-1, 1]) board(-7.3 + d * 1.03, 0.236, -2.324, 0.57, 0.45, 0.071, 0xf1d3ac, pi / 2);
  box(-7.3, 0.359, -2.324, 2.05, 0.08, 0.54, 0x529995);
  solid(-7.3, -2.324, 2.14, 0.6);
  for (const [x, z, h] of [
    [-4.1, -1.85, 0.78],
    [-4.8, -1.67, 0.66],
  ]) {
    const can = new T.LatheGeometry(
      [
        [0, 0],
        [0.28, 0],
        [0.28, 0.73],
        [0.19, 0.84],
        [0.19, 0.94],
        [0.238, 0.96],
        [0.238, 1],
        [0, 1],
      ].map((p) => new T.Vector2(...p)),
      28,
    );
    inst(can, x, 0, z, h, h, h, 0xffffff, 0, 0, 0, metal);
    inst(
      new T.TorusGeometry(0.093, 0.016, 8, 20),
      x,
      h * 0.8,
      z + h * 0.26,
      1,
      1,
      1,
      0xffffff,
      0,
      0,
      0,
      metal,
    );
    solid(x, z, 0.4, 0.4);
    shadow(x, 0.006, z, 0.82, 0.82);
  }
  function placard(x, z, text, small, detail, turn = 0, y = 0.83) {
    post(x, y / 2, z, 0.085, y, 0.088);
    label(x + Math.sin(turn) * 0.08, y, z + Math.cos(turn) * 0.08, 1.08, 0.394, text, turn, small);
    label(x - Math.sin(turn) * 0.08, y, z - Math.cos(turn) * 0.08, 1.08, 0.394, text, turn + pi, small);
    solid(x, z, 1.09, 0.12);
    stops.push({ x, z, text, detail });
  }
  placard(
    -5.029,
    -1.195,
    'Les chèvres',
    'LAIT',
    'Les chèvres broutent dans le pré. Le lait apporte sa douceur au café au lait et sa mousse au cappuccino.',
    pi,
  );
  createGoats(w);
  // Wildflowers beside the two paths, with a central disc and separate petals.
  for (let i = 0; i < 155; i++) {
    const x = range(-12.4, 11.8),
      z = range(-12.42, 11);
    if (inside(x, z) || path(x, z) < 0.97 || (x > 3 && x < 10.5 && z < -0.5)) continue;
    const c = pick([0xfffaf0, 0xef8d2d, 0xffd457, 0xf5dfb0]);
    for (let j = 0; j < 4; j++) {
      const px = x + range(-0.34, 0.34),
        pz = z + range(-0.23, 0.23),
        h = range(0.205, 0.55);
      inst(cyl, px, h / 2, pz, 0.009, h, 0.009, 0x597035, 0, 0, 0, clay, false);
      for (let k = 0; k < 5; k++) {
        const a = (tau * k) / 5;
        inst(
          pebble,
          px + 0.038 * Math.cos(a),
          h + 0.009,
          pz + 0.038 * Math.sin(a),
          0.068,
          0.022,
          0.038,
          c,
          0,
          -a,
          0.26,
          clay,
          false,
        );
      }
      inst(pebble, px, h + 0.019, pz, 0.045, 0.04, 0.045, 0xca7321, 0, 0, 0, clay, false);
    }
  }
  // Glasshouse for a small teaching collection of tropical crops.
  const emerald = 0x265347,
    glass = new T.MeshPhongMaterial({
      color: 0xa3eddc,
      transparent: true,
      opacity: 0.156,
      depthWrite: false,
      side: T.DoubleSide,
      shininess: 85,
    });
  for (const x of [3.58, 10.05]) {
    for (let i = 0; i <= 4; i++) box(x, 1.351, -8.16 + i * 1.645, 0.101, 2.7, 0.092, emerald);
    for (const y of [0.113, 1.3, 2.68]) box(x, y, -4.87, 0.098, 0.09, 6.67, emerald);
    mesh(new T.BoxGeometry(0.012, 2.66, 6.58), glass, x, 1.344, -4.87);
    solid(x, -4.87, 0.12, 6.7);
  }
  for (let i = 0; i <= 4; i++) {
    const z = -8.16 + i * 1.645;
    box(6.815, 2.68, z, 6.55, 0.079, 0.084, emerald);
    for (const d of [-1, 1]) box(6.815 + d * 1.62, 3.185, z, 3.46, 0.092, 0.103, emerald, 0, 0, -0.309 * d);
  }
  for (const d of [-1, 1]) {
    const x = 6.815 + d * 1.62;
    mesh(new T.BoxGeometry(3.43, 0.018, 6.6), glass, x, 3.19, -4.87).rotation.z = -0.309 * d;
    box(x + d * 0.57, 1.306, -1.58, 2.16, 0.065, 0.062, emerald);
    for (const z of [-8.16, -1.58]) {
      box(x - d * 0.55, 1.35, z, 0.107, 2.7, 0.098, emerald);
      mesh(new T.BoxGeometry(2.12, 2.65, 0.019), glass, x + d * 0.55, 1.351, z);
      solid(x + d * 0.55, z, 2.12, 0.098);
    }
  }
  box(6.815, 3.72, -4.87, 0.115, 0.099, 6.7, emerald);
  label(6.815, 2.742, -1.492, 2.22, 0.577, 'La serre', 0, 'CAFÉ  •  THÉ  •  CACAO  •  SUCRE');
  const leafGeo = new T.IcosahedronGeometry(0.5, 0);
  function bed(x, z, width, depth) {
    box(x, 0.183, z, width, 0.371, depth, 0x4c3019);
    for (let i = 0; i < 3; i++) {
      for (const d of [-1, 1]) {
        board(x, i * 0.136 + 0.073, z + (d * depth) / 2, width + 0.053, 0.129, 0.072);
        board(x + (d * width) / 2, i * 0.136 + 0.073, z, depth + 0.059, 0.129, 0.072, 0xe5cc98, pi / 2);
      }
    }
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        post(x + a * width * 0.5, 0.221, z + b * depth * 0.5, 0.102, 0.442, 0.103, 0xb59767);
    solid(x, z, width + 0.125, depth + 0.125);
  }
  function plant(x, z, h, kind) {
    const cacao = kind === 'cacao',
      coffee = kind === 'cafe',
      tea = kind === 'the';
    const stem = 0x74512f;
    if (kind === 'canne') {
      for (let i = 0; i < 15; i++) {
        const u = x + range(-0.44, 0.44),
          q = z + range(-0.59, 0.59),
          size = h * range(0.63, 1.12);
        for (let n = 0; n < 6; n++)
          rod(u, 0.36 + ((n + 0.5) * size) / 6, q, 0.032, size / 6 - 0.008, n % 2 ? 0xa9a540 : 0xbbbe6a);
        for (let n = 0; n < 7; n++)
          inst(
            leafGeo,
            u,
            0.35 + size,
            q,
            0.096,
            range(0.63, 1.21),
            0.029,
            pick(grass),
            range(-0.92, 1.12),
            rand() * tau,
          );
      }
      return;
    }
    rod(x, h * 0.48 + 0.37, z, h * 0.039, h * 0.98, stem);
    for (let j = 0; j < 17; j++) {
      const a = 2.4 * j,
        l = h * (cacao ? 0.298 : 0.369) * range(0.68, 1);
      const y = 0.38 + h * (0.24 + j * 0.042),
        u = x + l * Math.cos(a),
        q = z + l * Math.sin(a);
      limb([x, y, z], [u, y + h * 0.09, q], h * 0.013, stem);
      for (let n = 0; n < 10; n++) {
        const k = range(0.35, 1.13),
          u2 = x + (u - x) * k,
          q2 = z + (q - z) * k;
        inst(
          leafGeo,
          u2 + range(-0.11, 0.11),
          y + range(0.04, 0.21),
          q2 + range(-0.11, 0.11),
          h * 0.157,
          h * 0.065,
          h * 0.273,
          pick([0x3d7c32, 0x63962f, 0x99b939, 0x285831]),
          range(-0.97, 0.8),
          a + rand() * 2,
        );
        if (coffee && n % 2)
          oval(u2, y + 0.016 + rand() * 0.07, q2, 0.073, 0.085, 0.075, pick([0xc4260e, 0xe84c21, 0x982217]));
        if (tea && n === 2) rock(u2, y + 0.189, q2, 0.084, 0.093, 0.092, 0xfff5cc);
      }
      if (cacao && j % 2)
        oval(
          x + 0.104 * Math.cos(a),
          y,
          z + 0.111 * Math.sin(a),
          0.172,
          0.38,
          0.177,
          pick([0xc97827, 0xd78e33, 0xa94a22]),
          0.34,
          a,
          0.18,
        );
    }
  }
  for (const [x, z, key, title, subtitle, detail, h] of [
    [
      4.87,
      -3.643,
      'cafe',
      'Caféier',
      'CAFÉ',
      'Les fruits rouges du caféier sont les cerises. Leurs graines sont séchées, torréfiées, puis moulues pour le café.',
      1.61,
    ],
    [
      8.764,
      -3.643,
      'cacao',
      'Cacaoyer',
      'CHOCOLAT',
      'Les cabosses contiennent les fèves de cacao. Après fermentation, séchage et torréfaction, elles servent à faire le chocolat.',
      1.99,
    ],
    [
      4.87,
      -6.55,
      'the',
      'Théier',
      'THÉ',
      'Le thé vert et le thé noir viennent du même arbuste. La transformation des feuilles leur donne des goûts différents.',
      1.03,
    ],
    [
      8.764,
      -6.55,
      'canne',
      'Canne à sucre',
      'SUCRE',
      'On presse les tiges de canne pour en extraire un jus sucré. Une fois concentré, il donne des cristaux de sucre.',
      1.86,
    ],
  ]) {
    bed(x, z, 1.78, 1.84);
    plant(x, z, h, key);
    placard(x, z + 1.08, title, subtitle, detail, 0, 0.89);
  }
  for (const [z, name, desc] of [
    [1.14, 'Népita', 'Cette plante aromatique du maquis donne une note mentholée au thé vert de Petru.'],
    [4.13, 'Myrte', 'Dans le thé noir de la bergerie, le myrte apporte un parfum de maquis.'],
  ]) {
    bed(7.5, z, 2.404, 1.824);
    for (let i = 0; i < 270; i++) {
      const x = 7.5 + range(-1.06, 1.06),
        q = z + range(-0.78, 0.78),
        a = name === 'Myrte',
        y = range(0.439, a ? 1.047 : 0.762);
      inst(
        leafGeo,
        x,
        y,
        q,
        0.241,
        0.114,
        0.247,
        pick(a ? [0x355d2d, 0x416e37, 0x54833a] : [0x608d48, 0x7da146, 0x81b65b]),
        rand(),
        rand() * 4,
      );
      if (i % 4 === 0) rock(x, y + 0.098, q, 0.072, a ? 0.074 : 0.137, 0.072, a ? 0x262039 : 0xb78ccc);
    }
    placard(7.5, z + 1.092, name, 'MAQUIS', desc, 0, 1.13);
  }
  // Spring and stone basin on the return path.
  const fx = 4.46,
    fz = 8.51;
  inst(cyl, fx, 0.318, fz, 1.67, 0.621, 1.67, 0x9d8c77);
  rod(fx, 0.645, fz, 0.773, 0.049, 0x428f92);
  for (let i = 0; i < 22; i++) {
    const a = (tau * i) / 22;
    box(fx + Math.sin(a) * 0.821, 0.656, fz + Math.cos(a) * 0.821, 0.229, 0.208, 0.18, 0xc9b592, 0, a);
  }
  rod(fx, 1.08, fz, 0.187, 0.873, 0xc7ab83);
  rod(fx, 1.473, fz, 0.224, 0.128, 0x927453);
  oval(fx, 1.571, fz, 0.428, 0.225, 0.428, 0xcbab82);
  rod(fx, 1.409, fz + 0.365, 0.047, 0.094, 0xb89047);
  rod(fx, 1.451, fz + 0.209, 0.052, 0.548, 0xb89047, pi / 2);
  const stream = mesh(
    new T.CylinderGeometry(0.026, 0.043, 0.773, 10),
    new T.MeshBasicMaterial({ color: 0xb9f9ff, transparent: true, opacity: 0.71 }),
    fx,
    1.066,
    fz + 0.365,
  );
  const ripples = [0, 1, 2].map(() => {
    const ring = mesh(
      new T.TorusGeometry(0.098, 0.009, 5, 21),
      new T.MeshBasicMaterial({ color: 0xbce8ef, transparent: true }),
      fx,
      0.672,
      fz + 0.365,
    );
    ring.rotation.x = Math.PI / 2;
    return ring;
  });
  animations.push((t) => {
    stream.scale.x = 1 + 0.096 * Math.sin(22 * t);
    ripples.forEach((ring, i) => {
      const a = (t * 0.84 + i / 3) % 1;
      ring.scale.setScalar(0.52 + a * 2.99);
      ring.material.opacity = (1 - a) * 0.89;
    });
  });
  solid(fx, fz, 1.81, 1.81);
  placard(
    fx - 1.304,
    fz + 0.47,
    'La source',
    'EAU',
    'L’eau chaude traverse le café moulu ou infuse les feuilles de thé.',
  );
}
