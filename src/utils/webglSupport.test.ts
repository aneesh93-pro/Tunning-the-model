import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearWebGLSupportCache,
  detectWebGLSupport,
  prefersReducedMotion,
} from './webglSupport';

test('detectWebGLSupport fails gracefully without DOM in Node SSR', () => {
  clearWebGLSupportCache();
  const support = detectWebGLSupport();
  assert.equal(support.supported, false);
  assert.equal(support.webgl2, false);
  assert.equal(support.webgl1, false);
  assert.equal(support.rendererName, null);
  assert.equal(support.isSoftwareRenderer, false);
});

test('prefersReducedMotion returns boolean safely without window', () => {
  assert.equal(prefersReducedMotion(), false);
});
