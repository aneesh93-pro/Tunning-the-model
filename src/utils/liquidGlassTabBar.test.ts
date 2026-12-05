import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeActiveScrollLeft,
  computeHorizontalTabLayout,
  computeHoverSpotlight,
  computeScrollNavState,
  dampedSpringProgress,
} from './liquidGlassTabBar';

test('dampedSpringProgress starts at 0, overshoots near 0.33s, and settles at 1', () => {
  assert.equal(dampedSpringProgress(-0.1), 0);
  assert.equal(dampedSpringProgress(0), 0);
  const peak = dampedSpringProgress(0.33);
  assert.ok(peak > 1.05 && peak < 1.25, `expected ~1.14 overshoot, got ${peak}`);
  assert.equal(dampedSpringProgress(1.25), 1);
});

test('computeHorizontalTabLayout places N tabs monotonically and centers lens on active tab', () => {
  const layout = computeHorizontalTabLayout(11, 3, 1100, 128);
  assert.equal(layout.x.length, 11);
  assert.equal(layout.lensX, layout.x[3]);
  for (let i = 1; i < layout.x.length; i++) {
    assert.ok(layout.x[i] > layout.x[i - 1], `tab ${i} must be right of tab ${i - 1}`);
  }
  assert.deepEqual(computeHorizontalTabLayout(0, 0, 1000, 120), { lensX: 0, x: [] });
});

test('computeActiveScrollLeft returns 0 when track fits and clamps when overflowing', () => {
  assert.equal(computeActiveScrollLeft(400, 1200, 1100), 0);
  assert.equal(computeActiveScrollLeft(50, 390, 968), 0);
  assert.equal(computeActiveScrollLeft(500, 390, 968), 305);
  assert.equal(computeActiveScrollLeft(950, 390, 968), 578);
});

test('computeHoverSpotlight hides on null or active tab and centers on hovered inactive tab', () => {
  const centers = [100, 200, 300];
  assert.deepEqual(computeHoverSpotlight(null, 0, centers, 88), { visible: false, left: 0, width: 0 });
  assert.deepEqual(computeHoverSpotlight(0, 0, centers, 88), { visible: false, left: 0, width: 0 });
  assert.deepEqual(computeHoverSpotlight(2, 0, centers, 88), { visible: true, left: 260, width: 80 });
});

test('computeScrollNavState hides arrows when bar fits and enables left/right on overflow', () => {
  assert.deepEqual(computeScrollNavState(0, 1200, 1100), {
    canScrollLeft: false,
    canScrollRight: false,
  });
  assert.deepEqual(computeScrollNavState(0, 390, 968), {
    canScrollLeft: false,
    canScrollRight: true,
  });
  assert.deepEqual(computeScrollNavState(200, 390, 968), {
    canScrollLeft: true,
    canScrollRight: true,
  });
  assert.deepEqual(computeScrollNavState(578, 390, 968), {
    canScrollLeft: true,
    canScrollRight: false,
  });
});
