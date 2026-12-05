import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clamp,
  hash,
  layoutScript,
  place,
  round,
  starPath,
  stickerSpots,
} from '../components/ui/sticker-slap-footer';

test('hash, round, and clamp behave deterministically', () => {
  const h1 = hash(42);
  const h2 = hash(42);
  assert.equal(h1, h2);
  assert.ok(h1 >= 0 && h1 < 1);

  assert.equal(round(3.14159), 3.14);
  assert.equal(clamp(50, 0, 100), 50);
  assert.equal(clamp(-10, 0, 100), 0);
  assert.equal(clamp(150, 0, 100), 100);
  assert.equal(clamp(Number.NaN, 5, 10), 5);
});

test('place shifts x coordinates while preserving y coordinates', () => {
  const shifted = place('M0 -1L10 -5', 20, 2);
  assert.equal(shifted, 'M20 -1L40 -5');
});

test('layoutScript produces continuous stroke, extras, and bounding boxes for minimind', () => {
  const word = layoutScript('MiniMind');
  assert.ok(word.main.startsWith('M'));
  assert.equal(word.boxes.length, 8);
  assert.equal(word.extra.length, 3); // three i dots
  assert.ok(word.width > 80);
  assert.ok(word.top < 0);
});

test('layoutScript handles unknown characters as word gaps and ignores accents', () => {
  const accented = layoutScript('café!');
  assert.equal(accented.boxes.length, 5);
  const twoWords = layoutScript('lora ai');
  assert.equal(twoWords.boxes.length, 6);
  assert.ok(twoWords.width > layoutScript('loraai').width);
});

test('starPath generates closed polygon path with expected spike count', () => {
  const path = starPath(5, 50, 25, 60, 60, 0, 1);
  assert.ok(path.startsWith('M'));
  assert.ok(path.endsWith('Z'));
  const vertices = path.slice(1, -1).split('L');
  assert.equal(vertices.length, 10);
});

test('stickerSpots returns evenly distributed deterministic spots', () => {
  const word = layoutScript('minimind');
  const spots = stickerSpots(word, 6, 3);
  assert.equal(spots.length, 6);
  for (let i = 0; i < spots.length; i++) {
    assert.ok(Number.isFinite(spots[i].x));
    assert.ok(spots[i].y <= -4);
    assert.ok(spots[i].size > 0);
    if (i > 0) {
      assert.ok(spots[i].x > spots[i - 1].x - 3);
    }
  }
  assert.deepEqual(stickerSpots(word, 0), []);
});
