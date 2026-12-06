import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ApiError,
  getRetryDelayMs,
  isHtmlPayload,
  parseApiJsonResponse,
  shouldRetryApiRequest,
} from './apiResponse';

test('isHtmlPayload detects doctype, html tags, and text/html content type', () => {
  assert.equal(isHtmlPayload('<!doctype html><html></html>', 'text/html; charset=utf-8'), true);
  assert.equal(isHtmlPayload('  <!DOCTYPE html><body>Booting...</body>', 'application/json'), true);
  assert.equal(isHtmlPayload('{"ok":true}', 'text/html'), true);
  assert.equal(isHtmlPayload('{"ok":true}', 'application/json'), false);
  assert.equal(isHtmlPayload('[1,2,3]', null), false);
});

test('parseApiJsonResponse returns parsed JSON on valid OK response', () => {
  const result = parseApiJsonResponse<{ id: string; count: number }>(
    '{"id":"ds_1","count":42}',
    200,
    true,
    'application/json'
  );
  assert.deepEqual(result, { id: 'ds_1', count: 42 });
});

test('parseApiJsonResponse turns <!doctype html> into friendly retryable ApiError instead of SyntaxError', () => {
  assert.throws(
    () =>
      parseApiJsonResponse(
        '<!doctype html><html><head><title>Loading</title></head></html>',
        200,
        true,
        'text/html'
      ),
    (err: unknown) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.isHtml, true);
      assert.equal(err.isRetryable, true);
      assert.match(err.message, /returned HTML instead of JSON/i);
      assert.doesNotMatch(err.message, /Unexpected token/i);
      return true;
    }
  );
});

test('parseApiJsonResponse extracts server error message on non-OK JSON responses', () => {
  assert.throws(
    () =>
      parseApiJsonResponse(
        '{"error":"Dataset file not found"}',
        404,
        false,
        'application/json'
      ),
    (err: unknown) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 404);
      assert.equal(err.isRetryable, false);
      assert.equal(err.message, 'Dataset file not found');
      return true;
    }
  );
});

test('parseApiJsonResponse handles empty or malformed OK responses without raw SyntaxError dumps', () => {
  assert.throws(
    () => parseApiJsonResponse('   ', 200, true, 'application/json'),
    /empty response/i
  );
  assert.throws(
    () => parseApiJsonResponse('{not-valid-json', 200, true, 'application/json'),
    /invalid JSON/i
  );
});

test('shouldRetryApiRequest retries transient GET/HEAD errors only and blocks POST retries', () => {
  assert.equal(shouldRetryApiRequest('GET', 0, 2, { isHtml: true, status: 200 }), true);
  assert.equal(shouldRetryApiRequest(undefined, 1, 2, { status: 503 }), true);
  assert.equal(shouldRetryApiRequest('HEAD', 0, 2, { isNetworkError: true }), true);
  assert.equal(shouldRetryApiRequest('GET', 2, 2, { status: 503 }), false);
  assert.equal(shouldRetryApiRequest('GET', 0, 2, { status: 404 }), false);
  assert.equal(shouldRetryApiRequest('POST', 0, 2, { isHtml: true, status: 503 }), false);
  assert.equal(shouldRetryApiRequest('DELETE', 0, 2, { isNetworkError: true }), false);
});

test('getRetryDelayMs increases between retry attempts', () => {
  assert.equal(getRetryDelayMs(0) < getRetryDelayMs(1), true);
});
