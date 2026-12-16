const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const scope = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../deplacement.js'), 'utf8'), scope);
const { walkingPath } = scope;
const start = { x: 0, z: 4 };
const destination = { x: 0, z: -4 };

test('Le trajet guidé reste direct lorsque le passage est libre', () => {
  const waypoints = walkingPath(start, destination, () => true);
  assert.equal(waypoints.length, 1);
  assert.equal(waypoints[0], destination);
});

test('Le retour passe par l’ouverture et ne traverse pas le mur', () => {
  const free = (x, z) => Math.abs(z) > 0.42 || (x > -2.72 && x < -1.32);
  const waypoints = walkingPath(destination, start, free);
  assert.equal(waypoints.at(-1), start);
  let p = destination;
  for (const q of waypoints) {
    for (let i = 0; i <= 200; i++) {
      const t = i / 200;
      assert.ok(free(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t));
    }
    p = q;
  }
});

test('Une destination inaccessible ne provoque pas de téléportation', () => {
  assert.equal(walkingPath(start, destination, (_, z) => Math.abs(z) > 0.4).length, 0);
});

test('Présence devant le meuble, y compris un peu de côté et face aux buses', () => {
  const { devantDistributeur } = scope;
  assert.ok(devantDistributeur({ x: 0.72, z: 2.71 }, 0, -0.5));
  assert.ok(devantDistributeur({ x: 0.4, z: 1.4 }, 0, -0.7));
  assert.ok(devantDistributeur({ x: -0.62, z: 1.9 }, -0.61, 0));
  assert.ok(devantDistributeur({ x: 0, z: 2.74 }, Math.PI * 2, 0));
  assert.ok(!devantDistributeur({ x: 0, z: 3.97 }, 0, 0));
  assert.ok(!devantDistributeur({ x: 1.1, z: 2 }, 0.82, 0));
  assert.ok(!devantDistributeur({ x: 0, z: 2.74 }, Math.PI, 0));
  assert.ok(!devantDistributeur({ x: 0, z: 0 }, 0, 0));
});
