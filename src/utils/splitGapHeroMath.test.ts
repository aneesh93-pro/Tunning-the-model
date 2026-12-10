import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSplitGapFontSizeExpr,
  computeSplitGapPointerNorm,
  computeSplitGapThemeTokens,
  stepSplitGapTilt,
} from './splitGapHeroMath';

test('computeSplitGapFontSizeExpr produces bounded clamp container-query formula', () => {
  const expr = computeSplitGapFontSizeExpr('Train compact.', 'Verify every output.');
  assert.ok(expr.startsWith('clamp(24px,'));
  assert.ok(expr.includes('0.634'));
  assert.ok(expr.endsWith('150px)'));

  const emptySafe = computeSplitGapFontSizeExpr('', '');
  assert.ok(emptySafe.includes('/ 1.00)'));
});

test('computeSplitGapPointerNorm normalizes and clamps pointer coords to [-1, 1]', () => {
  const rect = { left: 100, top: 50, width: 400, height: 200 };
  assert.deepEqual(computeSplitGapPointerNorm(300, 150, rect), { tx: 0, ty: 0 });
  assert.deepEqual(computeSplitGapPointerNorm(100, 50, rect), { tx: -1, ty: -1 });
  assert.deepEqual(computeSplitGapPointerNorm(500, 250, rect), { tx: 1, ty: 1 });
  assert.deepEqual(computeSplitGapPointerNorm(999, -200, rect), { tx: 1, ty: -1 });
});

test('stepSplitGapTilt converges smoothly and signals settled threshold', () => {
  const moving = stepSplitGapTilt(0, 0, 1, -1, 0.07);
  assert.equal(moving.settled, false);
  assert.ok(moving.x > 0.06 && moving.x < 0.08);
  assert.ok(moving.y < -0.06 && moving.y > -0.08);

  const nearZero = stepSplitGapTilt(0.0002, -0.0002, 0, 0, 0.07);
  assert.equal(nearZero.settled, true);
});

test('computeSplitGapThemeTokens returns light/dark defaults and respects overrides', () => {
  const light = computeSplitGapThemeTokens(false);
  assert.equal(light.ink, '#0F172A');
  assert.equal(light.sky.length, 3);

  const dark = computeSplitGapThemeTokens(true);
  assert.equal(dark.ink, '#F8FAFC');
  assert.equal(dark.field, '#0D1119');

  const custom = computeSplitGapThemeTokens(true, ['#111', '#222', '#333'], '#eee', '#000');
  assert.deepEqual(custom, {
    sky: ['#111', '#222', '#333'],
    field: '#eee',
    ink: '#000',
  });
});
