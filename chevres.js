/* Each goat has a shoulder, neck, head, four articulated legs and a tail.
   The grazing cycle alternates with short walks within the pasture. */
function createGoats(w) {
  const { T, scene, mesh, shadow, animations, v } = w;
  const pi = Math.PI;
  const hair = new T.IcosahedronGeometry(1, 1);
  const hoof = 0x392d26,
    horn = 0x9e8866;
  function goat(x, z, size, coat, patch, phase, turn, pace) {
    const materials = new Map();
    function part(parent, g, c, x, y, z) {
      if (!materials.has(c)) materials.set(c, new T.MeshLambertMaterial({ color: c }));
      const o = mesh(g, materials.get(c), x, y, z, parent);
      o.receiveShadow = true;
      return o;
    }
    function joint(parent, x, y, z) {
      const o = new T.Group();
      parent.add(o);
      o.position.set(x, y, z);
      return o;
    }
    function oval(parent, c, x, y, z, a, b, d, tilt = 0) {
      const o = part(parent, hair, c, x, y, z);
      o.scale.set(a, b, d);
      o.rotation.z = tilt;
      return o;
    }
    function spindle(parent, c, x, y, z, r, R, h, angle = 0) {
      const o = part(parent, new T.CylinderGeometry(r, R, h, 9), c, x, y, z);
      o.rotation.z = angle;
      return o;
    }
    const root = joint(scene, x, 0, z);
    root.scale.setScalar(size);
    const belly = joint(root, 0, 0.654, 0);
    oval(belly, coat, -0.034, 0, 0, 0.57, 0.316, 0.232);
    oval(belly, patch, -0.35, 0.014, 0, 0.269, 0.291, 0.229);
    oval(belly, coat, 0.319, 0.03, 0, 0.215, 0.265, 0.204);
    const tail = joint(belly, -0.521, 0.167, 0);
    oval(tail, coat, -0.057, 0.069, 0, 0.062, 0.141, 0.06, 0.65);
    const neck = joint(belly, 0.337, 0.082, 0);
    oval(neck, coat, 0.112, 0.166, 0, 0.169, 0.347, 0.159, -0.546);
    const collar = spindle(neck, 0x96402b, 0.18, 0.263, 0, 0.145, 0.154, 0.064, -0.57);
    const bell = joint(neck, 0.296, 0.16, 0);
    spindle(bell, 0xe2a84e, 0, -0.032, 0, 0.025, 0.054, 0.084);
    oval(bell, 0x825a24, 0, -0.081, 0, 0.015, 0.022, 0.015);
    const head = joint(neck, 0.252, 0.382, 0);
    oval(head, patch, 0.037, 0.048, 0, 0.178, 0.174, 0.149, -0.34);
    oval(head, coat, 0.162, -0.022, 0, 0.183, 0.124, 0.111, -0.454);
    oval(head, hoof, 0.285, -0.058, 0, 0.078, 0.073, 0.105, -0.5);
    const jaw = oval(head, coat, 0.202, -0.113, 0, 0.107, 0.041, 0.092, -0.356);
    spindle(head, patch, 0.163, -0.193, 0, 0.055, 0.005, 0.146, -0.28);
    const legs = [],
      ears = [],
      eyes = [];
    for (const s of [-1, 1]) {
      const ear = joint(head, -0.047, 0.096, 0.117 * s);
      oval(ear, patch, -0.064, 0.024, 0.077 * s, 0.074, 0.046, 0.128, -0.23).rotation.y = -s * 0.51;
      oval(ear, 0xc38977, -0.022, 0.028, 0.096 * s, 0.04, 0.031, 0.087, -0.24).rotation.y = -s * 0.51;
      ears.push(ear);
      oval(head, coat, 0.094, 0.084, s * 0.113, 0.077, 0.061, 0.033, -0.31);
      oval(head, 0x9c6926, 0.123, 0.07, 0.131 * s, 0.03, 0.026, 0.016);
      eyes.push(oval(head, 0x191310, 0.129, 0.072, 0.144 * s, 0.022, 0.011, 0.007));
      oval(head, 0xfffcf4, 0.138, 0.081, 0.151 * s, 0.005, 0.005, 0.004);
      const curve = new T.CatmullRomCurve3([
        v(-0.003, 0.168, 0.069 * s),
        v(-0.084, 0.336, 0.097 * s),
        v(-0.209, 0.405, 0.113 * s),
        v(-0.255, 0.414, 0.126 * s),
      ]);
      for (let j = 0; j < 7; j++) {
        const a = curve.getPoint(j / 7),
          b = curve.getPoint((j + 1) / 7),
          mid = a.clone().lerp(b, 0.5);
        const o = spindle(
          head,
          j % 2 ? horn : 0x796549,
          mid.x,
          mid.y,
          mid.z,
          0.053 - (j + 1) * 0.0074,
          0.055 - j * 0.0074,
          a.distanceTo(b) + 0.003,
        );
        o.quaternion.setFromUnitVectors(v(0, 1, 0), b.sub(a).normalize());
      }
      for (const f of [-1, 1]) {
        const upper = joint(belly, f * 0.35, -0.056, s * 0.133);
        oval(
          upper,
          f === 1 ? coat : patch,
          -0.008,
          -0.099,
          0,
          f === 1 ? 0.105 : 0.147,
          0.213,
          0.093,
          f * 0.085,
        );
        const knee = joint(upper, 0, -0.289, 0);
        spindle(knee, coat, 0, -0.096, 0, 0.055, 0.033, 0.263);
        oval(knee, hoof, 0.015, -0.258, 0, 0.068, 0.054, 0.049);
        legs.push({ upper, knee, offset: f * s > 0 ? 0 : pi });
      }
    }
    const shade = shadow(x, 0.009, z, 1.94 * size, 0.872 * size);
    const title = {
      x,
      z,
      text: 'Les chèvres',
      detail:
        'Observe le troupeau et les bidons près de la bergerie. Le lait accompagne le café et le chocolat.',
    };
    w.stops.push(title);
    w.animals.push(root);
    animations.push((t) => {
      t += phase;
      const a = 0.317 * t,
        moving = pace * Math.pow(Math.sin(a), 6);
      root.position.x = x + pace * Math.cos(a);
      root.rotation.y =
        turn + Math.sin(0.317 * t) * 0.075 + (pace ? pi * 0.5 * (1 + Math.tanh(Math.sin(a) * 8)) : 0);
      title.x = root.position.x;
      shade.position.x = root.position.x;
      shade.rotation.z = root.rotation.y;
      const walk = t * 5;
      for (const leg of legs) {
        leg.upper.rotation.z = moving * Math.cos(walk + leg.offset) * 0.34;
        leg.knee.rotation.z = -moving * Math.max(0, Math.sin(walk + leg.offset)) * 0.396;
      }
      const graze = T.MathUtils.smoothstep(Math.sin(t * 0.91), -0.51, 0.67) * (1 - moving);
      belly.position.y = 0.654 + moving * 0.018 * Math.abs(Math.sin(walk));
      neck.rotation.z = -1.98 * graze + 0.066 * Math.sin(t * 2.15);
      head.rotation.z = 1.36 * graze + 0.071 * Math.cos(t * 2);
      head.rotation.y = 0.35 * Math.sin(t * 1.41);
      jaw.position.y = -0.115 + 0.008 * Math.sin(10 * t);
      bell.rotation.z = -neck.rotation.z + 0.11 * Math.cos(walk);
      ears[0].rotation.x = 0.16 * Math.sin(6 * t);
      ears[1].rotation.x = 0.13 * Math.cos(4 * t);
      for (const eye of eyes) eye.scale.y = 0.011 * (Math.sin(t * 1.76) > 0.99 ? 0.1 : 1);
      tail.rotation.x = 0.52 * Math.sin(5.3 * t);
    });
  }
  goat(-4.84, -4.32, 1.01, 0xfff0cf, 0x6a4830, 4.4, -0.54, 0);
  goat(-6.64, -5.81, 0.94, 0xaf6733, 0x3c2a23, 1, 0.04, 0.93);
  goat(-4.6, -7.95, 0.79, 0xdb994c, 0x614435, 3.8, 0.26, 0.61);
  goat(-8.27, -3.96, 1.03, 0x59423c, 0xf2d6ae, 2, -0.77, 0);
  goat(-7.3, -7.79, 0.65, 0xfff1de, 0xe9cc9c, 5.3, 1.07, 0);
}
