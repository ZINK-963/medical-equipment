import assert from 'node:assert/strict';
import test from 'node:test';

const storage = new Map();
globalThis.localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: key => storage.delete(key)
};

const { demoApi } = await import('../frontend/src/services/demoApi.js');

test('demo admin creates, edits, lists, and deletes products with up to three images', async () => {
  const product = await demoApi.createProduct({
    name: 'محصول پنل نمایشی',
    sku: 'DEMO-ADMIN-IMAGE-1',
    slug: 'demo-admin-image-1',
    categoryId: 'home',
    price: 80000,
    originalPrice: 100000,
    stockQuantity: 3,
    images: ['/uploads/one.jpg', '/uploads/two.jpg', '/uploads/three.jpg'],
    adminManagedImages: true
  });

  assert.equal(product.discountPercentage, 20);
  assert.equal((await demoApi.adminProducts()).items.some(item => item.id === product.id), true);

  const updated = await demoApi.updateProduct(product.id, { stockQuantity: 8, featured: true });
  assert.equal(updated.stockQuantity, 8);
  assert.equal(updated.featured, true);

  await demoApi.deleteProduct(product.id);
  assert.equal((await demoApi.adminProducts()).items.some(item => item.id === product.id), false);
  assert.equal((await demoApi.products({ search: product.name })).pagination.total, 0);
});

test('demo admin rejects more than three product images', async () => {
  await assert.rejects(
    demoApi.createProduct({
      name: 'محصول چهار تصویر',
      sku: 'DEMO-ADMIN-IMAGE-4',
      slug: 'demo-admin-image-4',
      price: 1000,
      stockQuantity: 1,
      images: ['/1', '/2', '/3', '/4']
    }),
    /حداکثر سه تصویر/
  );
});
