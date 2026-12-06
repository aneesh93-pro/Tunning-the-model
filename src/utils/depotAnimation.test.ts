import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Channel,
  DEPOT_CONSTANTS,
  DEPOT_EASES,
  bezier,
  computeShutterCutY,
  getDepotButtonAriaLabel,
} from './depotAnimation';

test('bezier clamps endpoints and preserves monotonic arrival curve without overshoot', () => {
  const curve = bezier(0.24, 0.62, 0.3, 1);
  assert.equal(curve(-0.2), 0);
  assert.equal(curve(0), 0);
  assert.equal(curve(1), 1);
  assert.equal(curve(1.3), 1);

  let prev = 0;
  for (let i = 1; i <= 20; i++) {
    const val = curve(i / 20);
    assert.ok(val >= prev && val <= 1.0001, `expected monotonic curve at step ${i}, got ${val}`);
    prev = val;
  }
});

test('Channel interpolates smoothly toward target and stops on completion', () => {
  const vx = new Channel(DEPOT_CONSTANTS.OFF_LEFT);
  vx.to(DEPOT_CONSTANTS.PARKED, 100, DEPOT_EASES.LINEAR);

  assert.equal(vx.tick(50), true);
  assert.equal(vx.v, -40);

  assert.equal(vx.tick(50), true);
  assert.equal(vx.v, DEPOT_CONSTANTS.PARKED);

  assert.equal(vx.tick(16), false);
});

test('computeShutterCutY keeps parcel unclipped off-van and clips cleanly under closed shutter', () => {
  assert.equal(computeShutterCutY(1, false), -47.5);
  assert.equal(computeShutterCutY(0, true), -7.5);
  assert.equal(computeShutterCutY(1, true), 7.5);
});

test('getDepotButtonAriaLabel returns accurate labels per animation phase', () => {
  assert.equal(getDepotButtonAriaLabel('idle', 'Exporting package', 'Exported'), undefined);
  assert.equal(getDepotButtonAriaLabel('running', 'Exporting package', 'Exported'), 'Exporting package');
  assert.equal(
    getDepotButtonAriaLabel('done', 'Exporting package', 'Exported'),
    'Exported — click to reset'
  );
});
