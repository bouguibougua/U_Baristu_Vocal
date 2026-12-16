// Le visiteur doit faire face à la façade et s'arrêter. Un passage latéral
// ne doit ni attirer la caméra vers la machine, ni ouvrir le microphone.
function devantDistributeur(position, yaw, pitch) {
  const { x, z } = position;
  const distance = z - 1;
  if (distance < 0.18 || Math.hypot(x, distance) > 2.12 || Math.abs(x) > 0.86) return false;
  if (pitch < -0.82 || pitch > 0.6) return false;
  const versCentre = yaw - Math.atan2(x, distance);
  const ecart = Math.abs(Math.atan2(Math.sin(versCentre), Math.cos(versCentre)));
  return ecart < 0.7 || (Math.abs(x) < 0.55 && Math.cos(yaw) > 0.88);
}

/* A route is optional. Walking and the guided shortcuts use the very same
   collision test, including the two openings through the stone walls. */
function walkingPath(start, goal, free) {
  function visible(a, b) {
    const count = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.06);
    for (let i = 1; i <= count; i++)
      if (!free(a.x + ((b.x - a.x) * i) / count, a.z + ((b.z - a.z) * i) / count)) return false;
    return true;
  }
  if (visible(start, goal)) return [goal];
  const size = 121,
    scale = 4,
    index = (i, j) => j * size + i;
  const point = (k) => ({ x: ((k % size) - 60) / scale, z: (Math.floor(k / size) - 60) / scale });
  const parents = new Int32Array(size * size).fill(-1);
  const stack = [];
  const ax = Math.round(start.x * scale) + 60,
    az = Math.round(start.z * scale) + 60;
  for (let i = ax - 1; i <= ax + 1; i++)
    for (let j = az - 1; j <= az + 1; j++) {
      const k = index(i, j);
      if (visible(start, point(k))) {
        parents[k] = k;
        stack.push(k);
      }
    }
  for (let n = 0; n < stack.length; n++) {
    const k = stack[n],
      p = point(k);
    if (Math.hypot(p.x - goal.x, p.z - goal.z) < 0.5 && visible(p, goal)) {
      const raw = [goal];
      for (let node = k; ; node = parents[node]) {
        raw.push(point(node));
        if (parents[node] === node) break;
      }
      const path = [];
      let current = start;
      while (raw.length) {
        const i = raw.findIndex((target) => visible(current, target));
        if (i < 0) return [];
        path.push((current = raw[i]));
        raw.length = i;
      }
      return path;
    }
    for (const next of [k - 1, k + 1, k - size, k + size]) {
      if (parents[next] !== -1) continue;
      const q = point(next);
      if (free(q.x, q.z)) {
        parents[next] = k;
        stack.push(next);
      }
    }
  }
  return [];
}
