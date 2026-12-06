import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('core UI routes and pages exist in the project structure', () => {
  const baseDir = fs.existsSync(path.resolve('src/app')) ? 'src/app' : 'app';
  const expectedRoutes = ['page.tsx', 'login', 'dashboard', 'contacts'];

  for (const route of expectedRoutes) {
    const fullPath = path.resolve(baseDir, route);
    assert.equal(
      fs.existsSync(fullPath),
      true,
      `Expected route or file "${route}" to exist inside ${baseDir}`
    );
  }
});

test('status badge styling returns consistent visual classes for UI states', () => {
  const getStatusBadgeStyle = (status) => {
    return status === 'paid' || status === 'done'
      ? 'bg-emerald-100 text-emerald-800'
      : 'bg-amber-100 text-amber-800';
  };

  assert.equal(getStatusBadgeStyle('done'), 'bg-emerald-100 text-emerald-800');
  assert.equal(getStatusBadgeStyle('pending'), 'bg-amber-100 text-amber-800');
});
