import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after, before } from 'node:test';

const dataDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'sina-api-test-'));
process.env.DATA_DIR = dataDirectory;
process.env.UPLOADS_DIR = path.join(dataDirectory, 'uploads');
process.env.JWT_SECRET = 'test-secret-with-more-than-thirty-two-characters';
process.env.ADMIN_PHONE = '09120000000';
process.env.ADMIN_PASSWORD = 'integration-admin-password';

for (const [name, value] of Object.entries({
  'products.json': [{
    id: 'prd-test', sku: 'TEST-1', slug: 'test-product', name: 'محصول آزمایشی',
    brand: 'آزمایشی', categoryId: 'home', category: 'خانگی', price: 100000,
    originalPrice: 100000, costPrice: 42000, stockQuantity: 2, minimumOrderQuantity: 1,
    maximumOrderQuantity: 5, published: true, images: [], specifications: {}
  }],
  'users.json': [],
  'carts.json': [],
  'orders.json': [],
  'checkout-requests.json': [],
  'favorites.json': [],
  'shopping-lists.json': [],
  'quote-requests.json': [],
  'categories.json': [{ id: 'home', name: 'خانگی', slug: 'home', visible: true, sort: 1 }],
  'brands.json': [],
  'settings.json': [{ id: 'store', shippingFee: 10000, freeShippingThreshold: 500000 }],
  'banners.json': []
})) {
  fs.writeFileSync(path.join(dataDirectory, name), JSON.stringify(value));
}

const [{ default: express }, { default: api }, repository, { seedDatabase }] = await Promise.all([
  import('../backend/node_modules/express/index.js'),
  import('../backend/src/routes/api.js'),
  import('../backend/src/repositories/jsonRepository.js'),
  import('../backend/src/services/seedService.js')
]);

const app = express();
app.use(express.json());
app.use('/api', api);
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : 'خطای داخلی سرور',
    code: error.code || 'INTERNAL_ERROR'
  });
});

let server;
let origin;
before(async () => {
  await seedDatabase();
  server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  origin = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  repository.closeRepository();
  fs.rmSync(dataDirectory, { recursive: true, force: true });
});

test('protects customer data and commits checkout exactly once', async () => {
  const registration = await fetch(`${origin}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'مشتری آزمایشی', phone: '09123456789', password: 'a-strong-test-password' })
  });
  assert.equal(registration.status, 200);
  assert.match(registration.headers.get('set-cookie'), /HttpOnly/);
  const registeredBody = await registration.json();
  assert.equal('token' in registeredBody.data, false);
  assert.equal(registeredBody.data.user.role, 'customer');
  const cookie = registration.headers.get('set-cookie').split(';')[0];

  const deniedAdminRequest = await fetch(`${origin}/admin/stats`, { headers: { Cookie: cookie } });
  assert.equal(deniedAdminRequest.status, 403);
  const adminLogin = await fetch(`${origin}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: process.env.ADMIN_PHONE, password: process.env.ADMIN_PASSWORD })
  });
  assert.equal(adminLogin.status, 200);
  const adminCookie = adminLogin.headers.get('set-cookie').split(';')[0];
  const adminStats = await fetch(`${origin}/admin/stats`, { headers: { Cookie: adminCookie } });
  assert.equal(adminStats.status, 200);
  const trends = (await adminStats.json()).data;
  assert.equal(trends.monthlySalesTrend.length, 6);
  assert.equal(trends.monthlyLoginTrend.length, 6);
  assert.ok(trends.monthlyLoginTrend[5] >= 1);
  const imageForm = new FormData();
  imageForm.append('images', new Blob([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0])], { type: 'image/png' }), 'equipment.png');
  const uploadResponse = await fetch(`${origin}/admin/uploads`, { method: 'POST', headers: { Cookie: adminCookie }, body: imageForm });
  assert.equal(uploadResponse.status, 200);
  const [uploadedImage] = (await uploadResponse.json()).data;
  assert.match(uploadedImage, /^\/uploads\/[a-f0-9-]+\.png$/);
  const createdProductResponse = await fetch(`${origin}/admin/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      name: 'محصول پنل مدیریت', sku: 'ADMIN-NEW-1', slug: 'admin-new-product',
      categoryId: 'home', price: 80000, originalPrice: 100000, stockQuantity: 4,
      model: 'M-1', countryOfOrigin: 'ژاپن', specifications: { نوع: 'دیجیتال' },
      images: [uploadedImage], adminManagedImages: true
    })
  });
  assert.equal(createdProductResponse.status, 200);
  const createdProduct = (await createdProductResponse.json()).data;
  assert.equal(createdProduct.model, 'M-1');
  assert.equal(createdProduct.discountPercentage, 20);
  assert.deepEqual(createdProduct.images, [uploadedImage]);
  const tooManyImagesResponse = await fetch(`${origin}/admin/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      name: 'محصول تصاویر زیاد', sku: 'ADMIN-NEW-2', slug: 'too-many-images',
      price: 1, stockQuantity: 1, images: ['/one', '/two', '/three', '/four']
    })
  });
  assert.equal(tooManyImagesResponse.status, 400);
  const adminUsers = await fetch(`${origin}/admin/users`, { headers: { Cookie: adminCookie } });
  const userRows = (await adminUsers.json()).data;
  assert.equal(userRows.some(user => 'passwordHash' in user), false);
  const publicProduct = await fetch(`${origin}/products/prd-test`);
  assert.equal('costPrice' in (await publicProduct.json()).data, false);
  const viewsBeforeCompare = (await repository.readJson('products.json')).find(product => product.id === 'prd-test').viewCount;
  const comparedProducts = await fetch(`${origin}/products/compare?ids=prd-test`);
  const comparedProduct = (await comparedProducts.json()).data[0];
  assert.equal(comparedProducts.status, 200);
  assert.equal(comparedProduct.id, 'prd-test');
  assert.equal('costPrice' in comparedProduct, false);
  assert.equal((await repository.readJson('products.json')).find(product => product.id === 'prd-test').viewCount, viewsBeforeCompare);

  const cartResponse = await fetch(`${origin}/cart/test-cart`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: [{ productId: 'prd-test', quantity: 1 }] })
  });
  assert.equal(cartResponse.status, 200);
  const hydratedCart = await fetch(`${origin}/cart/test-cart`);
  const cartItem = (await hydratedCart.json()).data.items[0];
  assert.equal(cartItem.product.id, 'prd-test');
  assert.equal(cartItem.price, 100000);
  assert.equal('costPrice' in cartItem.product, false);

  const checkoutPayload = {
    cartId: 'test-cart',
    idempotencyKey: 'checkout-test-request-0001',
    customer: {
      fullName: 'مشتری آزمایشی', mobile: '09123456789',
      address: 'نشانی محرمانهٔ آزمایشی', city: 'تهران'
    }
  };
  const firstOrderResponse = await fetch(`${origin}/checkout`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify(checkoutPayload)
  });
  const firstOrder = (await firstOrderResponse.json()).data;
  assert.equal(firstOrderResponse.status, 200);
  assert.equal(firstOrder.payment.status, 'not_configured');
  assert.equal('customer' in firstOrder, false);

  const repeatedCheckoutResponse = await fetch(`${origin}/checkout`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify(checkoutPayload)
  });
  const repeatedOrder = (await repeatedCheckoutResponse.json()).data;
  assert.equal(repeatedCheckoutResponse.status, 200);
  assert.equal(repeatedOrder.id, firstOrder.id);
  assert.equal((await repository.readJson('products.json')).find(product => product.id === 'prd-test').stockQuantity, 1);
  assert.equal((await repository.readJson('orders.json')).length, 1);

  const missingPhone = await fetch(`${origin}/orders/track/${encodeURIComponent(firstOrder.id)}`, { method: 'POST' });
  assert.equal(missingPhone.status, 400);
  const trackOrder = phone => fetch(`${origin}/orders/track/${encodeURIComponent(firstOrder.id)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone })
  });
  const wrongPhone = await trackOrder('09111111111');
  assert.equal(wrongPhone.status, 404);
  const tracked = await trackOrder('09123456789');
  const trackedOrder = (await tracked.json()).data;
  assert.equal(tracked.status, 200);
  assert.equal('customer' in trackedOrder, false);
  assert.equal(JSON.stringify(trackedOrder).includes('نشانی محرمانه'), false);

  const accountOrders = await fetch(`${origin}/account/orders`, { headers: { Cookie: cookie } });
  assert.equal((await accountOrders.json()).data.length, 1);

  const cancelOrder = await fetch(`${origin}/admin/orders/${encodeURIComponent(firstOrder.id)}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'لغو شده' })
  });
  assert.equal(cancelOrder.status, 200);
  assert.equal((await repository.readJson('products.json')).find(product => product.id === 'prd-test').stockQuantity, 2);
  const invalidTransition = await fetch(`${origin}/admin/orders/${encodeURIComponent(firstOrder.id)}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'ارسال شده' })
  });
  assert.equal(invalidTransition.status, 409);
  assert.equal((await repository.readJson('products.json')).find(product => product.id === 'prd-test').stockQuantity, 2);
});
