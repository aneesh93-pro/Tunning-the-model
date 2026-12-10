import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeExhaustWidth,
  computeRunwayEaseProgress,
  computeRunwayPlanePct,
  resolveRunwayPhase,
  resolveRunwayStatusLabel,
  RUNWAY_WALL_PCT,
} from './runwayLoaderTimeline';

test('computeRunwayEaseProgress maps elapsed ratio to two-stage [0, 100] runway curve', () => {
  assert.equal(computeRunwayEaseProgress(0, 5500), 0);
  assert.equal(computeRunwayEaseProgress(-250, 5500), 0);
  const atTaxiBoundary = computeRunwayEaseProgress(5500 * 0.75, 5500);
  assert.ok(Math.abs(atTaxiBoundary - 82) < 1e-6);
  const midTakeoff = computeRunwayEaseProgress(5500 * 0.875, 5500);
  assert.ok(midTakeoff > 82 && midTakeoff < 100);
  assert.equal(computeRunwayEaseProgress(5500, 5500), 100);
  assert.equal(computeRunwayEaseProgress(9000, 5500), 100);
});

test('computeRunwayPlanePct clamps aircraft travel to takeoff wall threshold', () => {
  assert.equal(computeRunwayPlanePct(-5), 0);
  assert.equal(computeRunwayPlanePct(42), 42);
  assert.equal(computeRunwayPlanePct(91), RUNWAY_WALL_PCT);
  assert.equal(computeRunwayPlanePct(100), RUNWAY_WALL_PCT);
  assert.equal(computeRunwayPlanePct(Number.NaN), 0);
});

test('computeExhaustWidth activates above 30% during taxiing and caps at 56px', () => {
  assert.equal(computeExhaustWidth(10, 'taxiing'), 0);
  assert.equal(computeExhaustWidth(30, 'taxiing'), 0);
  assert.equal(computeExhaustWidth(65, 'taxiing'), 28);
  assert.equal(computeExhaustWidth(100, 'taxiing'), 56);
  assert.equal(computeExhaustWidth(95, 'takeoff'), 0);
  assert.equal(computeExhaustWidth(50, 'resetting'), 0);
});

test('resolveRunwayPhase and resolveRunwayStatusLabel transition cleanly across stages', () => {
  assert.equal(resolveRunwayPhase(50, 'taxiing'), 'taxiing');
  assert.equal(resolveRunwayPhase(91, 'taxiing'), 'takeoff');
  assert.equal(resolveRunwayPhase(100, 'resetting'), 'resetting');

  assert.equal(resolveRunwayStatusLabel('taxiing'), 'Preparing for takeoff');
  assert.equal(resolveRunwayStatusLabel('takeoff'), 'Taking off!');
  assert.equal(resolveRunwayStatusLabel('resetting'), '...');
  assert.equal(
    resolveRunwayStatusLabel('taxiing', 'Training LoRA weights', 'Saving adapter!'),
    'Training LoRA weights'
  );
  assert.equal(
    resolveRunwayStatusLabel('takeoff', 'Training LoRA weights', 'Saving adapter!'),
    'Saving adapter!'
  );
});
