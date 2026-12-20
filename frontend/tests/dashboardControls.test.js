import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const dashboardSource = await readFile(new URL('../src/pages/Dashboard.jsx', import.meta.url), 'utf8');

test('decorative notifications icon is not exposed as an inert button', () => {
  const topbar = dashboardSource.match(/<div className="topbar-actions">([\s\S]*?)<\/div>/)?.[1];

  assert.ok(topbar);
  assert.match(topbar, /<span className="topbar-icon" aria-hidden="true">/);
  assert.doesNotMatch(topbar, /<button[^>]*className="topbar-icon"/);
});
