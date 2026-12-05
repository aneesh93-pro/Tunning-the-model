import test from 'node:test';
import assert from 'node:assert/strict';
import {
  approach,
  clamp01,
  noise,
  perimeterPoint,
  resolveGradientStops,
  signed,
  smoothstep,
} from './techTextMath';

test('clamp01 bounds values and handles non-finite inputs safely', () => {
  assert.equal(clamp01(-0.5), 0);
  assert.equal(clamp01(0.42), 0.42);
  assert.equal(clamp01(2.5), 1);
  assert.equal(clamp01(Number.NaN), 0);
});

test('smoothstep returns smooth cubic interpolation in [0, 1]', () => {
  assert.equal(smoothstep(0, 1, -1), 0);
  assert.equal(smoothstep(0, 1, 0.5), 0.5);
  assert.equal(smoothstep(0, 1, 2), 1);
  assert.ok(smoothstep(0, 1, 0.25) < 0.25);
  assert.ok(smoothstep(0, 1, 0.75) > 0.75);
});

test('approach converges exponentially toward target', () => {
  const next = approach(0, 100, 0.1, 0.1);
  assert.ok(next > 60 && next < 65);
  assert.equal(approach(50, 50, 0.016, 0.1), 50);
});

test('noise is deterministic in [0, 1)', () => {
  const a = noise(1, 4, 17);
  const b = noise(1, 4, 17);
  const c = noise(2, 4, 17);
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.ok(a >= 0 && a < 1);
});

test('signed formats positive, negative with typographic minus, and zero', () => {
  assert.equal(signed(14), '+14');
  assert.equal(signed(-9), '−9');
  assert.equal(signed(0), '0');
});

test('perimeterPoint walks top, right, bottom, and left frame edges with outward normals', () => {
  assert.deepEqual(perimeterPoint(5, 10, 20, 50, 40), [15, 20, 0, -1]);
  assert.deepEqual(perimeterPoint(45, 10, 20, 50, 40), [50, 25, 1, 0]);
  assert.deepEqual(perimeterPoint(70, 10, 20, 50, 40), [40, 40, 0, 1]);
  assert.deepEqual(perimeterPoint(105, 10, 20, 50, 40), [10, 35, -1, 0]);
  assert.deepEqual(perimeterPoint(-5, 10, 20, 50, 40), [10, 25, -1, 0]);
});

test('resolveGradientStops trims and filters empty color entries', () => {
  assert.deepEqual(resolveGradientStops([' #0F172A ', '', '  #2563EB']), ['#0F172A', '#2563EB']);
  assert.deepEqual(resolveGradientStops(undefined), []);
});
