import test from 'node:test';
import assert from 'node:assert/strict';
import { isChunkLoadError, loadModuleWithRetry } from './lazyWithRetry';

test('isChunkLoadError recognizes dynamic import and chunk load error messages', () => {
  assert.equal(
    isChunkLoadError(
      new Error(
        'Failed to fetch dynamically imported module: https://example.run.app/src/views/DatasetManagerView.tsx'
      )
    ),
    true
  );
  assert.equal(isChunkLoadError('Importing a module script failed.'), true);
  assert.equal(isChunkLoadError('ChunkLoadError: Loading chunk 12 failed.'), true);
  assert.equal(isChunkLoadError(new Error('Dataset validation failed')), false);
});

test('loadModuleWithRetry retries transient failures and resolves when import succeeds', async () => {
  let calls = 0;
  const mod = await loadModuleWithRetry(
    async () => {
      calls += 1;
      if (calls < 3) {
        throw new Error('Failed to fetch dynamically imported module');
      }
      return { default: 'ok' };
    },
    { maxRetries: 2, delayMs: () => 1 }
  );

  assert.equal(calls, 3);
  assert.deepEqual(mod, { default: 'ok' });
});

test('loadModuleWithRetry throws final error after exhausting retries', async () => {
  let calls = 0;
  await assert.rejects(
    () =>
      loadModuleWithRetry(
        async () => {
          calls += 1;
          throw new Error('Failed to fetch dynamically imported module');
        },
        { maxRetries: 2, delayMs: () => 1 }
      ),
    /Failed to fetch dynamically imported module/
  );
  assert.equal(calls, 3);
});
