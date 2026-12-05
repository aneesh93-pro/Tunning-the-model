import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampCursorPressScale,
  computeFollowOffset,
  computeFollowTarget,
} from './cursorFollow';

test('cursorFollow utilities', async (t) => {
  await t.test('computes offsets cleanly for all 9 alignments', () => {
    assert.deepEqual(computeFollowOffset('center', 100, 30, 12), { x: 50, y: 15 });
    assert.deepEqual(computeFollowOffset('top', 100, 30, 12), { x: 50, y: 42 });
    assert.deepEqual(computeFollowOffset('top-left', 100, 30, 12), { x: 112, y: 42 });
    assert.deepEqual(computeFollowOffset('top-right', 100, 30, 12), { x: -12, y: 42 });
    assert.deepEqual(computeFollowOffset('bottom', 100, 30, 12), { x: 50, y: -12 });
    assert.deepEqual(computeFollowOffset('bottom-left', 100, 30, 12), { x: 112, y: -12 });
    assert.deepEqual(computeFollowOffset('bottom-right', 100, 30, 12), { x: -12, y: -12 });
    assert.deepEqual(computeFollowOffset('left', 100, 30, 12), { x: 112, y: 15 });
    assert.deepEqual(computeFollowOffset('right', 100, 30, 12), { x: -12, y: 15 });
  });

  await t.test('bottom-right follow position never overlaps cursor arrow in tip or center mode', () => {
    const tipTarget = computeFollowTarget(
      { x: 200, y: 150 },
      { width: 24, height: 24 },
      { width: 120, height: 28 },
      'bottom-right',
      14,
      'tip',
    );
    assert.ok(tipTarget.x > 200 + 20, 'follow tag should sit to the right of pointer tip');
    assert.ok(tipTarget.y > 150 + 20, 'follow tag should sit below pointer tip');

    const centerTarget = computeFollowTarget(
      { x: 200, y: 150 },
      { width: 24, height: 24 },
      { width: 120, height: 28 },
      'bottom-right',
      15,
      'center',
    );
    assert.deepEqual(centerTarget, { x: 227, y: 177 });
  });

  await t.test('top-left follow position places tag left and above pointer', () => {
    const target = computeFollowTarget(
      { x: 300, y: 300 },
      { width: 24, height: 24 },
      { width: 100, height: 28 },
      'top-left',
      10,
      'tip',
    );
    assert.equal(target.x + 100 < 310, true);
    assert.equal(target.y + 28 < 310, true);
  });

  await t.test('clamps press scale within safe bounds', () => {
    assert.equal(clampCursorPressScale(false, 0.9), 1);
    assert.equal(clampCursorPressScale(true, 0.9), 0.9);
    assert.equal(clampCursorPressScale(true, 0.2), 0.7);
    assert.equal(clampCursorPressScale(true, 1.4), 1);
  });
});
