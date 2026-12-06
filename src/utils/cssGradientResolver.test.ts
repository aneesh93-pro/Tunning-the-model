import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveCssVarExpression } from './cssGradientResolver';

test('resolveCssVarExpression expands named gradient CSS variables', () => {
  const vars: Record<string, string> = {
    '--zai-filter-gradient': 'linear-gradient(135deg, hsl(192, 90%, 48%), hsl(218, 86%, 44%))',
  };
  const resolved = resolveCssVarExpression('var(--zai-filter-gradient)', (k) => vars[k] ?? '');
  assert.equal(resolved, 'linear-gradient(135deg, hsl(192, 90%, 48%), hsl(218, 86%, 44%))');
});

test('resolveCssVarExpression supports nested CSS variables and fallbacks', () => {
  const vars: Record<string, string> = {
    '--accent-start': 'hsl(192, 90%, 56%)',
  };
  const resolved = resolveCssVarExpression(
    'linear-gradient(135deg, var(--accent-start), var(--missing-end, hsl(218, 86%, 52%)))',
    (k) => vars[k] ?? ''
  );
  assert.equal(
    resolved,
    'linear-gradient(135deg, hsl(192, 90%, 56%), hsl(218, 86%, 52%))'
  );
});

test('resolveCssVarExpression leaves plain literals untouched', () => {
  const literal = 'linear-gradient(135deg, #2563eb, #06b6d4)';
  assert.equal(resolveCssVarExpression(literal, () => ''), literal);
});
