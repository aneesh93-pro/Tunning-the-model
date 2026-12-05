import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  isTerminalExperimentStatus,
  isWithinDirectory,
  sanitizeDownloadFilename,
} from './routeHelpers.ts';

test('isTerminalExperimentStatus identifies completed, failed, and cancelled only', () => {
  assert.equal(isTerminalExperimentStatus('completed'), true);
  assert.equal(isTerminalExperimentStatus('failed'), true);
  assert.equal(isTerminalExperimentStatus('cancelled'), true);
  assert.equal(isTerminalExperimentStatus('running'), false);
  assert.equal(isTerminalExperimentStatus('paused'), false);
  assert.equal(isTerminalExperimentStatus('preparing'), false);
});

test('sanitizeDownloadFilename strips control chars, quotes, and traversal paths', () => {
  assert.equal(sanitizeDownloadFilename('my model\r\n"v1".zip'), 'my_modelv1.zip');
  assert.equal(sanitizeDownloadFilename('../../etc/passwd'), 'passwd');
  assert.equal(sanitizeDownloadFilename('....hidden.csv'), 'hidden.csv');
  assert.equal(sanitizeDownloadFilename('   ', 'fallback.zip'), 'fallback.zip');
});

test('isWithinDirectory confines paths safely inside base directory', () => {
  const base = path.resolve('/tmp/minimind-test/datasets');
  assert.equal(isWithinDirectory(path.join(base, 'ds_1.jsonl'), base), true);
  assert.equal(isWithinDirectory(path.join(base, '../secrets.db'), base), false);
  assert.equal(isWithinDirectory(`${base}-other/file.txt`, base), false);
  assert.equal(isWithinDirectory('', base), false);
});
