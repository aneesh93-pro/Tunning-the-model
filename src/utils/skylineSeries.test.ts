import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDailyActivitySeries,
  computeStreakMetrics,
  getMiniMindSkylinePalette,
} from './skylineSeries';

test('buildDailyActivitySeries creates zero-filled series when no timestamps are given', () => {
  const end = new Date(2026, 11, 6, 15, 0, 0);
  const series = buildDailyActivitySeries([], end, 14);
  assert.equal(series.length, 14);
  assert.deepEqual(series, new Array(14).fill(0));
});

test('buildDailyActivitySeries aggregates multiple timestamps onto their local day bucket', () => {
  const end = new Date(2026, 11, 6, 15, 0, 0);
  const todayMorning = new Date(2026, 11, 6, 9, 30, 0).toISOString();
  const todayEvening = new Date(2026, 11, 6, 21, 15, 0).toISOString();
  const threeDaysAgo = new Date(2026, 11, 3, 12, 0, 0).toISOString();
  const outOfRange = new Date(2025, 0, 1, 12, 0, 0).toISOString();

  const series = buildDailyActivitySeries(
    [todayMorning, todayEvening, threeDaysAgo, 'invalid-date', outOfRange],
    end,
    7
  );

  assert.equal(series.length, 7);
  assert.equal(series[6], 2);
  assert.equal(series[3], 1);
  assert.equal(series.reduce((a, b) => a + b, 0), 3);
});

test('computeStreakMetrics computes current, longest, and busiest day accurately', () => {
  const metrics = computeStreakMetrics([0, 2, 4, 3, 0, 1, 5, 2]);
  assert.equal(metrics.total, 17);
  assert.deepEqual(metrics.longest, { from: 1, to: 3 });
  assert.deepEqual(metrics.current, { from: 5, to: 7 });
  assert.equal(metrics.bestIndex, 6);
  assert.equal(metrics.max, 5);
});

test('computeStreakMetrics handles all-zero series gracefully', () => {
  const metrics = computeStreakMetrics([0, 0, 0]);
  assert.equal(metrics.total, 0);
  assert.equal(metrics.longest.to - metrics.longest.from + 1, 0);
  assert.equal(metrics.current.to - metrics.current.from + 1, 0);
  assert.equal(metrics.max, 1);
});

test('getMiniMindSkylinePalette returns 5 valid hex colors for both themes', () => {
  const light = getMiniMindSkylinePalette(false);
  const dark = getMiniMindSkylinePalette(true);
  assert.equal(light.length, 5);
  assert.equal(dark.length, 5);
  for (const hex of [...light, ...dark]) {
    assert.match(hex, /^#[0-9a-fA-F]{6}$/);
  }
  assert.notEqual(light[0], dark[0]);
});
