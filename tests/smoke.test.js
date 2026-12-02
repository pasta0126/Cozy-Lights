import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('frontend entry point exists and has a transparent body', () => {
  const html = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  assert.match(html, /<title>Cozy Lights<\/title>/);
  assert.match(css, /background:\s*transparent/);
});
