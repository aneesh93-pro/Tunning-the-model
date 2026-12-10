import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBodyClipPolygon,
  buildCuratedModelPacks,
  buildModelCardArtDataUrl,
  buildRagLinePoints,
  buildStripClipPolygon,
  computeCardDealSpot,
  computeCardWaveGoal,
  computeSliceCylinderTransform,
  doesCardRowFit,
  generateRagPoints,
} from './cardPackMath';
import { getModelById } from '@/ml/modelCatalog';

test('generateRagPoints and clip polygons create deterministic foil tear paths', () => {
  const ragA = generateRagPoints(80);
  const ragB = generateRagPoints(80);
  assert.equal(ragA.length, 81);
  assert.deepEqual(ragA, ragB);
  for (const pt of ragA) {
    assert.ok(pt.y >= 0.875 && pt.y <= 0.985);
  }
  const stripClip = buildStripClipPolygon(ragA);
  const bodyClip = buildBodyClipPolygon(ragA);
  const line = buildRagLinePoints(ragA);
  assert.ok(stripClip.startsWith('polygon('));
  assert.ok(bodyClip.startsWith('polygon('));
  assert.ok(line.split(' ').length === 81);
});

test('computeSliceCylinderTransform leaves untorn slices idle and curls torn slices smoothly', () => {
  const untorn = computeSliceCylinderTransform(40, 20, 12, 10, 0.2);
  assert.equal(untorn.active, false);

  const curling = computeSliceCylinderTransform(40, 52, 12, 10, 0.2);
  assert.equal(curling.active, true);
  assert.ok(curling.theta > 0 && curling.theta <= Math.PI);
  assert.ok(curling.z > 0);
  assert.ok(curling.frontShadeOpacity >= 0 && curling.backShadeOpacity >= 0);

  const flatBack = computeSliceCylinderTransform(10, 120, 12, 10, 0.2);
  assert.equal(flatBack.active, true);
  assert.equal(flatBack.theta, Math.PI);
  assert.equal(flatBack.z, 24);
});

test('doesCardRowFit and computeCardDealSpot switch between row on desktop and fanned hand on mobile', () => {
  assert.equal(doesCardRowFit(5, 1300, 168), true);
  assert.equal(doesCardRowFit(5, 358, 120), false);

  const rowSpots = [0, 1, 2, 3, 4].map((i) => computeCardDealSpot(i, 5, 1300, 168, true));
  assert.equal(rowSpots[2].x, 0);
  assert.equal(rowSpots[2].r, 0);
  assert.ok(rowSpots[0].x < rowSpots[1].x && rowSpots[3].x < rowSpots[4].x);

  const fanSpots = [0, 1, 2, 3, 4].map((i) => computeCardDealSpot(i, 5, 358, 120, false));
  assert.equal(fanSpots[2].x, 0);
  assert.ok(fanSpots[0].y > fanSpots[2].y);
  assert.ok(fanSpots[0].r < 0 && fanSpots[4].r > 0);
});

test('computeCardWaveGoal peaks on center hit and suppresses motion when reducedMotion is true', () => {
  const rect = { left: 100, top: 100, width: 160, height: 224 };
  const peak = computeCardWaveGoal(180, 212, rect, 160, true, true, false);
  assert.ok(peak.lift > 15.9);
  assert.equal(peak.tx, 0);
  assert.equal(peak.ty, 0);

  const reduced = computeCardWaveGoal(180, 212, rect, 160, true, true, true);
  assert.equal(reduced.lift, 10);
  assert.equal(reduced.tx, 0);
  assert.equal(reduced.ty, 0);
});

test('buildCuratedModelPacks links real catalog models with self-contained SVG art', () => {
  const packs = buildCuratedModelPacks();
  assert.equal(packs.length, 2);
  for (const pack of packs) {
    assert.equal(pack.cards.length, 5);
    assert.equal(pack.cards[4].rare, true);
    for (const card of pack.cards) {
      assert.ok(card.modelId);
      assert.ok(getModelById(card.modelId), `Missing model in catalog: ${card.modelId}`);
      assert.ok(card.src.startsWith('data:image/svg+xml'));
    }
  }

  const art = buildModelCardArtDataUrl(
    {
      id: 'test-slm',
      name: 'Test-SLM',
      architecture: 'qwen2',
      parameterCount: '0.5B',
      numLayers: 24,
      hiddenSize: 896,
      aiTool: 'Open SLM',
    },
    '#3b82f6',
    '#60a5fa',
    true
  );
  assert.ok(art.includes('RARE%20HOLO'));
});
