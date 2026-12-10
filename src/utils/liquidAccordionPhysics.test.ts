import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCanvasSteppedHeight,
  computeGapThinFactor,
  computePhysicsSubSteps,
  computePoolShape,
  createPoolBody,
  isSoftwareWebGLRenderer,
  resolveAccordionKeyNav,
  resolveAccordionToggle,
} from './liquidAccordionPhysics';

test('computeGapThinFactor returns bounded [0, 1] stretch factor', () => {
  assert.equal(computeGapThinFactor({ y: 100, h: 50 }, { y: 100, h: 50 }), 0);
  assert.equal(computeGapThinFactor({ y: 100, h: 40 }, { y: 300, h: 40 }), 1);
  const mid = computeGapThinFactor({ y: 100, h: 50 }, { y: 160, h: 50 });
  assert.ok(mid > 0 && mid < 1);
});

test('computePoolShape narrows width and preserves valid corner radius', () => {
  const unstretched = computePoolShape({ w: 280, h: 60 }, 0, 0.22, 20);
  assert.deepEqual(unstretched, { w: 280, h: 60, r: 20 });

  const stretched = computePoolShape({ w: 280, h: 60 }, 1, 0.5, 20);
  assert.equal(stretched.w, 140);
  assert.equal(stretched.h, 60);
  assert.equal(stretched.r, 60);
});

test('computeCanvasSteppedHeight rounds up in fixed increments', () => {
  assert.equal(computeCanvasSteppedHeight(0, 14, 96), 96);
  assert.equal(computeCanvasSteppedHeight(160, 14, 96), 192);
  assert.equal(computeCanvasSteppedHeight(250, 14, 96), 288);
});

test('resolveAccordionToggle respects collapsible flag', () => {
  assert.equal(resolveAccordionToggle(0, 1, true), 1);
  assert.equal(resolveAccordionToggle(1, 1, true), null);
  assert.equal(resolveAccordionToggle(1, 1, false), 1);
  assert.equal(resolveAccordionToggle(null, 2, false), 2);
});

test('resolveAccordionKeyNav wraps and jumps cleanly', () => {
  assert.equal(resolveAccordionKeyNav('ArrowDown', 3, 4), 0);
  assert.equal(resolveAccordionKeyNav('ArrowUp', 0, 4), 3);
  assert.equal(resolveAccordionKeyNav('Home', 2, 4), 0);
  assert.equal(resolveAccordionKeyNav('End', 1, 4), 3);
  assert.equal(resolveAccordionKeyNav('Enter', 1, 4), null);
  assert.equal(resolveAccordionKeyNav('ArrowDown', 0, 0), null);
});

test('createPoolBody and isSoftwareWebGLRenderer behave deterministically', () => {
  const b = createPoolBody();
  assert.equal(b.x, 0);
  assert.equal(b.vh, 0);
  assert.equal(isSoftwareWebGLRenderer('Google SwiftShader'), true);
  assert.equal(isSoftwareWebGLRenderer('ANGLE (NVIDIA RTX 4090)'), false);
});

test('computePhysicsSubSteps preserves real-time integration across frame rates', () => {
  const fast = computePhysicsSubSteps(0.016);
  assert.equal(fast.steps, 1);
  assert.ok(Math.abs(fast.dt - 0.016) < 1e-6);

  const slow = computePhysicsSubSteps(0.06);
  assert.equal(slow.steps, 4);
  assert.ok(slow.dt <= 1 / 60 + 1e-6);
  assert.ok(Math.abs(slow.steps * slow.dt - 0.06) < 1e-6);

  const stalled = computePhysicsSubSteps(0.5);
  assert.ok(Math.abs(stalled.steps * stalled.dt - 0.12) < 1e-6);
});
