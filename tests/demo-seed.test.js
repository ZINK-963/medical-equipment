import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';

const dataDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'sina-demo-seed-'));
process.env.DATA_DIR = dataDirectory;
process.env.NODE_ENV = 'production';
process.env.DEMO_CATALOG = 'true';
process.env.ADMIN_PHONE = '09120000000';
process.env.ADMIN_PASSWORD = 'isolated-demo-admin-password';

const [repository, { seedDatabase }] = await Promise.all([
  import('../backend/src/repositories/jsonRepository.js'),
  import('../backend/src/services/seedService.js')
]);

before(async () => seedDatabase());
after(() => {
  repository.closeRepository();
  fs.rmSync(dataDirectory, { recursive: true, force: true });
});

test('seeds a production demo catalogue without remote placeholder images', async () => {
  const products = await repository.readJson('products.json');
  assert.equal(products.length, 80);
  assert.ok(products.every(product => product.demoData === true));
  assert.ok(products.every(product => Array.isArray(product.images) && product.images.length === 0));
});
