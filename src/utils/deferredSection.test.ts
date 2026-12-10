import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeMinFrameIntervalMs,
  isWithinViewportMargin,
  shouldActivateOnMount,
  shouldPauseAmbientRender,
} from './deferredSection';

test('shouldActivateOnMount honors eager flag and missing IntersectionObserver fallback', () => {
  assert.equal(shouldActivateOnMount(true, false), false);
  assert.equal(shouldActivateOnMount(true, true), true);
  assert.equal(shouldActivateOnMount(false, false), true);
});

test('isWithinViewportMargin triggers inside viewport and within preload margin only', () => {
  // Visible inside 900px viewport
  assert.equal(isWithinViewportMargin(100, 500, 900, 350), true);
  // Just below viewport within 350px preload buffer
  assert.equal(isWithinViewportMargin(1200, 1600, 900, 350), true);
  // Far below fold (beyond 900 + 350 = 1250px)
  assert.equal(isWithinViewportMargin(1400, 1900, 900, 350), false);
  // Far above scrolled-past region
  assert.equal(isWithinViewportMargin(-900, -400, 900, 350), false);
  // Non-finite guard
  assert.equal(isWithinViewportMargin(Number.NaN, 100, 900, 350), false);
});

test('shouldPauseAmbientRender pauses when hidden, offscreen, or occluded by welcome intro', () => {
  assert.equal(shouldPauseAmbientRender(false, true, false), false);
  assert.equal(shouldPauseAmbientRender(true, true, false), true);
  assert.equal(shouldPauseAmbientRender(false, false, false), true);
  assert.equal(shouldPauseAmbientRender(false, true, true), true);
});

test('computeMinFrameIntervalMs computes clean pacing interval for capped FPS', () => {
  assert.equal(computeMinFrameIntervalMs(undefined), 0);
  assert.equal(computeMinFrameIntervalMs(60), 0);
  assert.equal(Math.round(computeMinFrameIntervalMs(30)), 33);
  assert.equal(computeMinFrameIntervalMs(20), 50);
  assert.equal(computeMinFrameIntervalMs(-5), 0);
});
