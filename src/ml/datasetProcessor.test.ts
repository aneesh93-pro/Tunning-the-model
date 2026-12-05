import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectDatasetFormat,
  parseCSV,
  parseDatasetContent,
  preprocessAndSplitDataset,
  rowsToCsv,
  rowsToJsonl,
  validateDatasetRows,
  type RawRow,
} from './datasetProcessor';

const SAMPLE_ROWS: RawRow[] = Array.from({ length: 24 }, (_, idx) => {
  const labels = ['billing', 'security', 'transfer'];
  const label = labels[idx % 3];
  return {
    instruction: 'Classify intent',
    input: `${label} query sample number ${idx}`,
    output: label,
  };
});

test('parseCSV and parseDatasetContent parse CSV, JSON, JSONL, and raw text cleanly', () => {
  const csv = 'instruction,input,output\n"Help","Lost my card","card_lost"\n"Help","Check balance","balance"';
  const csvRows = parseCSV(csv);
  assert.equal(csvRows.length, 2);
  assert.equal(csvRows[0].output, 'card_lost');

  const jsonl = '{"instruction":"Hi","output":"Hello"}\n{"instruction":"Bye","output":"Goodbye"}';
  const jsonlRows = parseDatasetContent(jsonl, 'jsonl');
  assert.equal(jsonlRows.length, 2);
  assert.equal(detectDatasetFormat(jsonlRows), 'instruction');

  const rawRows = parseDatasetContent('First paragraph\n\nSecond paragraph', 'txt');
  assert.equal(rawRows.length, 2);
  assert.equal(detectDatasetFormat(rawRows), 'raw_text');
});

test('validateDatasetRows flags duplicates and missing cells accurately', () => {
  const rows: RawRow[] = [
    { instruction: 'Classify', input: 'A', output: 'x' },
    { instruction: 'Classify', input: 'A', output: 'x' },
    { instruction: 'Classify', input: '', output: 'y' },
  ];
  const report = validateDatasetRows(rows);
  assert.equal(report.valid, true);
  assert.equal(report.format, 'instruction');
  assert.equal(report.duplicateCount, 1);
  assert.equal(report.missingValuesTotal, 1);
  assert.ok(report.avgTokenEstimate > 0);
});

test('preprocessAndSplitDataset produces deterministic leakage-free 70/15/15 splits', () => {
  const rowsWithDup: RawRow[] = [...SAMPLE_ROWS, { ...SAMPLE_ROWS[0] }];
  const bundleA = preprocessAndSplitDataset(rowsWithDup, {
    trainRatio: 0.7,
    valRatio: 0.15,
    testRatio: 0.15,
    deduplicate: true,
    dropMissing: true,
    seed: 42,
  });
  const bundleB = preprocessAndSplitDataset(rowsWithDup, {
    trainRatio: 0.7,
    valRatio: 0.15,
    testRatio: 0.15,
    deduplicate: true,
    dropMissing: true,
    seed: 42,
  });

  assert.equal(bundleA.cleanedRows.length, 24);
  assert.equal(bundleA.splits.leakageFree, true);
  assert.ok(bundleA.train.length > 0);
  assert.ok(bundleA.validation.length > 0);
  assert.ok(bundleA.test.length > 0);
  assert.deepEqual(
    bundleA.test.map((e) => e.hash),
    bundleB.test.map((e) => e.hash)
  );

  // Small-dataset fallback (1-2 rows) stays safe
  const single = preprocessAndSplitDataset([SAMPLE_ROWS[0]], { seed: 42 });
  assert.equal(single.train.length, 1);
  assert.equal(single.test.length, 1);

  assert.ok(rowsToJsonl(SAMPLE_ROWS.slice(0, 2)).split('\n').length === 2);
  assert.ok(rowsToCsv(SAMPLE_ROWS.slice(0, 2)).includes('instruction,input,output'));
});
