import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FLAPS,
  RIDGE_N,
  START,
  XS,
  easeTear,
  flapOpen,
  flapPoly,
  introYs,
  makeTear,
  mixHex,
  morphYs,
  polyD,
  ridgeFloor,
  rng,
  sheetD,
} from '../components/ui/pushpin-tear-footer';

test('rng produces deterministic values in [0, 1)', () => {
  const a = rng(7);
  const b = rng(7);
  const c = rng(8);
  const seqA = [a(), a(), a(), a()];
  const seqB = [b(), b(), b(), b()];
  const seqC = [c(), c(), c(), c()];

  assert.deepEqual(seqA, seqB);
  assert.notDeepEqual(seqA, seqC);
  for (const v of seqA) {
    assert.ok(v >= 0 && v < 1);
  }
});

test('makeTear produces bounded ridge coordinates and valid flaps', () => {
  const tear = makeTear(7);
  assert.equal(tear.ys.length, RIDGE_N);
  assert.equal(tear.rim.length, RIDGE_N);
  assert.equal(tear.lag.length, RIDGE_N);
  assert.equal(tear.flaps.length, FLAPS);

  for (let i = 0; i < RIDGE_N; i++) {
    const x = XS[i];
    const y = tear.ys[i];
    assert.ok(y >= ridgeFloor(x) - 1e-9, `y (${y}) should respect ridgeFloor at x=${x}`);
    assert.ok(y <= 0.8 + 1e-9, `y (${y}) should be <= 0.8`);
    assert.ok(tear.rim[i] >= 1.2 && tear.rim[i] <= 4.8);
    assert.ok(tear.lag[i] >= 0 && tear.lag[i] <= 0.5);
  }

  for (const f of tear.flaps) {
    assert.ok(f.at >= 0 && f.at < RIDGE_N);
    assert.ok(f.span >= 3 && f.at + f.span < RIDGE_N);
    assert.ok(f.dir === 1 || f.dir === -1);
    assert.ok(f.len > 0);
    assert.equal(f.jag.length, 4);
  }
});

test('introYs and morphYs interpolate cleanly from start/from to target ridge', () => {
  const tearA = makeTear(7);
  const tearB = makeTear(8);

  const atZero = introYs(tearA, 0);
  for (const y of atZero) {
    assert.equal(y, START);
  }

  const atEnd = introYs(tearA, 1);
  for (let i = 0; i < RIDGE_N; i++) {
    assert.ok(Math.abs(atEnd[i] - tearA.ys[i]) < 1e-9);
  }

  const morphedStart = morphYs(tearA.ys, tearB, 0);
  const morphedEnd = morphYs(tearA.ys, tearB, 1);
  for (let i = 0; i < RIDGE_N; i++) {
    assert.ok(Math.abs(morphedStart[i] - tearA.ys[i]) < 1e-9);
    assert.ok(Math.abs(morphedEnd[i] - tearB.ys[i]) < 1e-9);
  }
});

test('easeTear, flapOpen, flapPoly, polyD, and sheetD build valid SVG geometry', () => {
  assert.equal(easeTear(0), 0);
  assert.equal(easeTear(1), 1);

  const tear = makeTear(13);
  assert.equal(flapOpen(tear, tear.flaps[0], 1), 1);

  const pts = flapPoly(tear.ys, tear.flaps[0], 1200, 720, 1);
  assert.ok(pts.length >= 6);
  const dFlap = polyD(pts);
  assert.ok(dFlap.startsWith('M'));
  assert.ok(dFlap.endsWith('Z'));
  assert.equal(polyD([]), '');

  const dSheet = sheetD(tear.ys, 1200, 720, tear.rim);
  assert.ok(dSheet.startsWith('M-20 -20L1220 -20'));
  assert.ok(dSheet.endsWith('Z'));
});

test('mixHex handles 3-digit and 6-digit hex colors accurately', () => {
  assert.equal(mixHex('#000000', '#ffffff', 0), '#000000');
  assert.equal(mixHex('#000000', '#ffffff', 1), '#ffffff');
  assert.equal(mixHex('#000', '#fff', 0.5), '#808080');
  assert.equal(mixHex('#1a7ff0', '#ffffff', 0), '#1a7ff0');
});
