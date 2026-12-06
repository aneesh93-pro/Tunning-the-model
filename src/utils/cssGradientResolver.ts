/**
 * Expands CSS `var(--token[, fallback])` references using a caller-supplied
 * property lookup so canvas/WebGL gradient parsers can consume theme tokens.
 */
export function resolveCssVarExpression(
  input: string,
  lookupVar: (name: string) => string,
  maxDepth = 4
): string {
  let current = String(input ?? '').trim();
  for (let depth = 0; depth < maxDepth; depth++) {
    let changed = false;
    let out = '';
    let i = 0;

    while (i < current.length) {
      if (current.startsWith('var(', i)) {
        const startArgs = i + 4;
        let parenDepth = 1;
        let j = startArgs;
        while (j < current.length && parenDepth > 0) {
          if (current[j] === '(') parenDepth++;
          else if (current[j] === ')') parenDepth--;
          j++;
        }

        if (parenDepth === 0) {
          const inner = current.slice(startArgs, j - 1);
          const commaIdx = findTopLevelComma(inner);
          const varName = (commaIdx === -1 ? inner : inner.slice(0, commaIdx)).trim();
          const fallback = commaIdx === -1 ? '' : inner.slice(commaIdx + 1).trim();
          const resolved = varName.startsWith('--') ? lookupVar(varName).trim() : '';
          const replacement = resolved || fallback;
          if (replacement) {
            out += replacement;
            changed = true;
            i = j;
            continue;
          }
        }
      }
      out += current[i];
      i++;
    }

    current = out;
    if (!changed || !current.includes('var(')) break;
  }
  return current.trim();
}

function findTopLevelComma(text: string): number {
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')') depth--;
    else if (text[i] === ',' && depth === 0) return i;
  }
  return -1;
}
