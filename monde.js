/* Construction commune. Une unité représente un mètre et le sol est à y = 0.
   Les objets statiques de même géométrie sont regroupés par matériau. */
function createWorld(T, scene, renderer) {
  let seed = 297613;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const range = (a, b) => a + (b - a) * rand();
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const v = (...p) => new T.Vector3(...p);
  const obstacles = [],
    stops = [],
    animations = [];
  function solid(x, z, w, d, pad = 0.24) {
    obstacles.push({ x, z, rx: w / 2 + pad, rz: d / 2 + pad });
  }
  function canStand(x, z) {
    return (
      x > -14.45 &&
      x < 14.45 &&
      z > -14.45 &&
      z < 14.45 &&
      !obstacles.some((o) => Math.abs(x - o.x) < o.rx && Math.abs(z - o.z) < o.rz)
    );
  }
  function mesh(geo, mat, x = 0, y = 0, z = 0, parent = scene) {
    const o = new T.Mesh(geo, mat);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  const clay = new T.MeshLambertMaterial();
  const foliage = new T.MeshLambertMaterial({ side: T.DoubleSide });
  const buckets = new Map(),
    dummy = new T.Object3D();
  function inst(g, x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0, m = clay, cast = true) {
    const key = g.id + ':' + m.id + ':' + cast;
    let list = buckets.get(key);
    if (!list) {
      list = { g, m, cast, data: [] };
      buckets.set(key, list);
    }
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    if (rx?.isQuaternion) dummy.quaternion.copy(rx);
    else dummy.rotation.set(rx, ry, rz, 'YXZ');
    dummy.updateMatrix();
    list.data.push([dummy.matrix.clone(), new T.Color(color)]);
  }
  function bake() {
    for (const { g, m, cast, data } of buckets.values()) {
      const batch = new T.InstancedMesh(g, m, data.length);
      data.forEach(([matrix, color], i) => {
        batch.setMatrixAt(i, matrix);
        batch.setColorAt(i, color);
      });
      batch.castShadow = cast;
      batch.receiveShadow = true;
      scene.add(batch);
    }
    buckets.clear();
  }
  const cube = new T.BoxGeometry(),
    ball = new T.IcosahedronGeometry(0.5, 1),
    pebble = new T.DodecahedronGeometry(0.5),
    cyl = new T.CylinderGeometry(0.5, 0.5, 1, 12),
    cone = new T.ConeGeometry(0.5, 1, 10);
  const box = (...p) => inst(cube, ...p);
  const oval = (...p) => inst(ball, ...p);
  const rock = (...p) => inst(pebble, ...p);
  const rod = (x, y, z, r, h, c, ...a) => inst(cyl, x, y, z, r * 2, h, r * 2, c, ...a);
  function limb(a, b, r, color, r2 = r, cast = true) {
    const from = v(...a),
      to = v(...b),
      mid = from.clone().lerp(to, 0.5);
    const dir = to.sub(from),
      q = new T.Quaternion().setFromUnitVectors(v(0, 1, 0), dir.clone().normalize());
    inst(r2 === 0 ? cone : cyl, mid.x, mid.y, mid.z, 2 * r, dir.length(), 2 * r, color, q, 0, 0, clay, cast);
  }
  function region(g, x, y, w, h) {
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, x + uv.getX(i) * w, y + uv.getY(i) * h);
    return g;
  }
  const loader = new T.TextureLoader();
  function texture(name) {
    const t = loader.load(
      window[name + 'Locale'] || 'assets/' + name + '.png',
      () => {
        renderer.shadowMap.needsUpdate = true;
      },
      undefined,
      () => (document.getElementById('fallback').hidden = false),
    );
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  const woodMap = texture('floor'),
    graniteMap = texture('walls');
  const woodMat = new T.MeshLambertMaterial({ map: woodMap });
  const stoneMat = new T.MeshLambertMaterial({ map: graniteMap });
  const timber = Array.from({ length: 5 }, (_, i) =>
    region(cube.clone(), 0.012, 0.013 + i * 0.09, 0.972, 0.068),
  );
  function board(x, y, z, w, h, d, c = 0xffeed9, ry = 0, rz = 0, rx = 0) {
    inst(pick(timber), x, y, z, w, h, d, c, rx, ry, rz, woodMat);
  }
  function post(x, y, z, w, h, d, c, turn = 0) {
    board(x, y, z, h, w, d, c, turn, Math.PI / 2);
  }
  function paint(w, h, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d'), w, h);
    const t = new T.CanvasTexture(canvas);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
  function label(x, y, z, width, height, text, turn = 0, subtitle = '', base = '#284238') {
    const map = paint(768, Math.round((768 * height) / width), (c, w, h) => {
      c.fillStyle = base;
      c.fillRect(0, 0, w, h);
      c.lineWidth = 4;
      c.strokeStyle = '#e2bc7c';
      c.strokeRect(12, 12, w - 24, h - 24);
      c.fillStyle = '#ffefd0';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = 'bold ' + Math.min(96, h * (subtitle ? 0.39 : 0.52)) + 'px Georgia';
      c.fillText(text, w / 2, h * (subtitle ? 0.39 : 0.53), w - 68);
      if (subtitle) {
        c.font = 'bold ' + Math.min(45, h * 0.17) + 'px Arial';
        c.fillStyle = '#ffe2a0';
        c.fillText(subtitle, w / 2, h * 0.75, w - 70);
      }
    });
    const sign = mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map }), x, y, z);
    sign.rotation.y = turn;
    board(
      x - Math.sin(turn) * 0.031,
      y,
      z - Math.cos(turn) * 0.031,
      width + 0.037,
      height + 0.04,
      0.06,
      0xc9a784,
      turn,
    );
  }
  const shade = paint(96, 96, (c) => {
    const g = c.createRadialGradient(48, 48, 1, 48, 48, 48);
    g.addColorStop(0, '#1c0c04ca');
    g.addColorStop(0.52, '#1c0c0466');
    g.addColorStop(1, '#10050000');
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
  });
  const shadeMat = new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false });
  function shadow(x, y, z, w, d) {
    const s = mesh(new T.PlaneGeometry(w, d), shadeMat, x, y, z);
    s.rotation.x = -Math.PI / 2;
    return s;
  }
  const world = {
    T,
    scene,
    renderer,
    rand,
    range,
    pick,
    v,
    mesh,
    inst,
    bake,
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
    canStand,
    animals: [],
    stops,
    animations,
  };
  createInterior(world);
  createValley(world);
  bake();
  const skyLight = new T.HemisphereLight(0xfff7eb, 0xecc2aa, 1.48);
  const sun = new T.DirectionalLight(0xffe9ba, 2.96);
  sun.position.set(-11, 11, -8);
  sun.target.position.set(1, 0, 0);
  sun.castShadow = true;
  const size = matchMedia('(pointer:coarse)').matches ? 1536 : 3072;
  sun.shadow.mapSize.set(size, size);
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 18, bottom: -18, near: 0.1, far: 48 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00032;
  sun.shadow.normalBias = 0.018;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const warm = new T.PointLight(0xffc680, 5.6, 4.7, 1.7);
  warm.position.set(1.7, 2.1, 1.35);
  const bounce = new T.DirectionalLight(0xffedc9, 0.49);
  bounce.position.set(6, 4, 8);
  scene.add(skyLight, sun, sun.target, warm, bounce);
  const pmrem = new T.PMREMGenerator(renderer);
  const studio = new T.RoomEnvironment();
  scene.environment = pmrem.fromScene(studio).texture;
  studio.dispose();
  pmrem.dispose();
  scene.environmentIntensity = 0.84;
  return {
    canStand,
    stops,
    animals: world.animals,
    update(t) {
      for (const animate of animations) animate(t);
    },
  };
}
