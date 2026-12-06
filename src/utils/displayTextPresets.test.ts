import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveDisplayTextConfig } from './displayTextPresets';

test('hero-brand preset uses BlurText load zoom config and light/dark foreground', () => {
  const dark = resolveDisplayTextConfig('hero-brand', { isDark: true, reducedMotion: false });
  const light = resolveDisplayTextConfig('hero-brand', { isDark: false, reducedMotion: false });

  assert.equal(dark.primitive, 'blur');
  assert.equal(dark.renderStatic, false);
  assert.equal(dark.trigger, 'load');
  assert.equal(dark.color, '#F8FAFC');
  assert.equal(light.primitive, 'blur');
  assert.equal(light.color, '#0F172A');
});

test('hero-subtitle preset applies consistent ShinyText speed and disables loop under reduced motion', () => {
  const normal = resolveDisplayTextConfig('hero-subtitle', { isDark: false, reducedMotion: false });
  const reduced = resolveDisplayTextConfig('hero-subtitle', { isDark: false, reducedMotion: true });

  assert.equal(normal.primitive, 'shiny');
  assert.equal(normal.trigger, 'loop');
  assert.equal(normal.disabled, false);

  assert.equal(reduced.primitive, 'shiny');
  assert.equal(reduced.renderStatic, true);
  assert.equal(reduced.trigger, 'view');
  assert.equal(reduced.disabled, true);
});

test('section-heading and repo-tag standardize DecryptedText trigger and timing', () => {
  const heading = resolveDisplayTextConfig('section-heading', {
    isDark: false,
    reducedMotion: false,
    accentColor: '#06B6D4',
  });
  const repo = resolveDisplayTextConfig('repo-tag', {
    isDark: true,
    reducedMotion: false,
  });

  assert.equal(heading.primitive, 'decrypt');
  assert.equal(heading.animateOn, 'hover');
  assert.equal(heading.maxIterations, 8);
  assert.equal(heading.speed, 28);
  assert.equal(heading.scrambleColor, '#06B6D4');

  assert.equal(repo.primitive, 'decrypt');
  assert.equal(repo.animateOn, 'hover');
  assert.equal(repo.scrambleColor, '#38BDF8');
});
