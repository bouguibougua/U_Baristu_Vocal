const test = require('node:test');
const assert = require('node:assert/strict');
const { preparation, sounds } = require('../bar.js');

const cup = sugar => ({ family: 'cafe', type: 'long', sugar });
const drops = orders => preparation(orders).filter(e => e.sound === 'sugar');

test('Un impact par morceau, aucune chute ni cuillère dans un café sans sucre', () => {
  for (let n = 0; n <= 3; n++) assert.equal(drops([cup(n)]).length, n);
  assert.ok(!preparation([cup(0)]).some(e => e.sound === 'spoon'));
});

test('Les 16 dosages doubles restent dénombrables et localisés dans la bonne tasse', () => {
  for (let left = 0; left <= 3; left++) for (let right = 0; right <= 3; right++) {
    const events = drops([cup(left), cup(right)]);
    assert.equal(events.filter(e => e.pan < 0).length, left);
    assert.equal(events.filter(e => e.pan > 0).length, right);
    events.forEach((e, i) => {
      assert.ok(e.time > 1.22 && e.time + 0.4 < 6);
      if (i) assert.ok(e.time - events[i - 1].time > 0.4);
    });
  }
});

test('Le moulin et la vapeur suivent la recette et le débit suit les buses', () => {
  const has = (drink, sound) => preparation([drink]).some(e => e.sound === sound);
  assert.ok(has(cup(0), 'grinder'));
  assert.ok(!has({ family: 'the', sugar: 0 }, 'grinder'));
  assert.ok(has({ ...cup(2), milk: true }, 'steam'));
  assert.ok(!has(cup(2), 'steam'));
  for (const type of ['court', 'long']) {
    const pour = preparation([{ ...cup(0), type }]).find(e => e.sound === 'pour');
    assert.equal(pour.time, 1.06);
    assert.ok(Math.abs(pour.time + 4.4 / pour.rate - (type === 'court' ? 4.34 : 5.46)) < 0.001);
  }
});

test('Les sons générés contiennent tous un signal audio exploitable', () => {
  const samples = sounds({ sampleRate: 32000, createBuffer(_, length) {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  } });
  for (const [name, buffer] of Object.entries(samples)) {
    const data = buffer.getChannelData(0);
    assert.ok(data.every(Number.isFinite), name);
    assert.ok(data.some(x => Math.abs(x) > 0.01), name);
  }
});
