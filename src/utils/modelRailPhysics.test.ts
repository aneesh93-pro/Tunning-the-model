import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampRailOffset,
  computeCardRailPose,
  formatModelTagText,
  getModelDeckTheme,
} from './modelRailPhysics';

test('computeCardRailPose centers and lifts hovered card while swinging with velocity', () => {
  const pose = computeCardRailPose({
    cardCenterX: 400,
    pointerX: 400,
    pointerVelocityX: 25,
    isFlipped: false,
    isSelected: false,
  });

  assert.equal(pose.rotateY, 0);
  assert.ok(pose.rotateZ > 0 && pose.rotateZ <= 8);
  assert.equal(pose.translateY, -10);
  assert.equal(pose.scale, 1.075);
  assert.ok(pose.zIndex >= 20);
});

test('computeCardRailPose angles adjacent cards toward pointer and isolates far cards', () => {
  const leftCard = computeCardRailPose({
    cardCenterX: 300,
    pointerX: 400,
    pointerVelocityX: 0,
    isFlipped: false,
    isSelected: false,
  });
  const rightCard = computeCardRailPose({
    cardCenterX: 500,
    pointerX: 400,
    pointerVelocityX: 0,
    isFlipped: false,
    isSelected: false,
  });
  const farCard = computeCardRailPose({
    cardCenterX: 900,
    pointerX: 400,
    pointerVelocityX: 40,
    isFlipped: false,
    isSelected: false,
  });

  assert.ok(leftCard.rotateY > 0);
  assert.ok(rightCard.rotateY < 0);
  assert.equal(farCard.rotateY, 0);
  assert.equal(farCard.rotateZ, 0);
  assert.equal(farCard.translateY, 0);
});

test('computeCardRailPose flips card 180deg and prioritizes zIndex when lifted', () => {
  const flipped = computeCardRailPose({
    cardCenterX: 200,
    pointerX: 400,
    pointerVelocityX: 50,
    isFlipped: true,
    isSelected: true,
  });

  assert.equal(flipped.rotateY, 180);
  assert.equal(flipped.rotateZ, 0);
  assert.equal(flipped.translateY, -14);
  assert.equal(flipped.scale, 1.08);
  assert.equal(flipped.zIndex, 35);
});

test('computeCardRailPose disables tilt and swing when reducedMotion is true', () => {
  const pose = computeCardRailPose({
    cardCenterX: 300,
    pointerX: 400,
    pointerVelocityX: 60,
    isFlipped: false,
    isSelected: true,
    reducedMotion: true,
  });

  assert.equal(pose.rotateY, 0);
  assert.equal(pose.rotateZ, 0);
  assert.equal(pose.translateY, -4);
});

test('getModelDeckTheme cycles through all 8 visual deck styles and formats tags cleanly', () => {
  const first = getModelDeckTheme(
    { id: 'qwen2.5-0.5b', parameterCount: '0.5B', trainableLocally: true },
    0
  );
  const fifth = getModelDeckTheme(
    { id: 'gpt-4o', parameterCount: 'Frontier', trainableLocally: false },
    4
  );
  const sixth = getModelDeckTheme(
    { id: 'smollm2-360m', parameterCount: '360M', trainableLocally: true },
    5
  );

  assert.equal(first.artwork, 'sunset');
  assert.equal(first.tagText, '0.5B');
  assert.equal(fifth.artwork, 'eyes');
  assert.equal(fifth.tagText, 'API');
  assert.equal(sixth.artwork, 'woodgrain');
  assert.equal(sixth.labelInk, 'dark');
  assert.equal(
    formatModelTagText({ parameterCount: '70B Instruct', trainableLocally: false }),
    '70B'
  );
  assert.equal(
    formatModelTagText({ parameterCount: 'Compact', trainableLocally: false }),
    'Mini'
  );
});

test('clampRailOffset keeps horizontal slide within valid track bounds', () => {
  assert.equal(clampRailOffset(-50, 1600, 900), 0);
  assert.equal(clampRailOffset(350, 1600, 900), 350);
  assert.equal(clampRailOffset(999, 1600, 900), 700);
  assert.equal(clampRailOffset(100, 600, 900), 0);
});
