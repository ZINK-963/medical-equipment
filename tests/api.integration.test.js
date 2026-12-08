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

const [{ default: express }, { default: api }, { default: config }, repository, { seedDatabase }] = await Promise.all([
  import('../backend/node_modules/express/index.js'),
  import('../backend/src/routes/api.js'),
  import('../backend/src/config/index.js'),
  import('../backend/src/repositories/jsonRepository.js'),
  import('../backend/src/services/seedService.js')
]);

const nativeFetch = globalThis.fetch;
let gatewayRequestPayload;
let gatewayRequestCount = 0;
let gatewayAuthority;
let verificationAttempts = 0;
let rejectNextGatewayRequest = false;
let rejectNextVerification = false;
globalThis.fetch = async (input, options) => {
  const url = String(input);
  if (url === 'https://payment.zarinpal.com/pg/v4/payment/request.json') {
    gatewayRequestPayload = JSON.parse(options.body);
    if (rejectNextGatewayRequest) {
      rejectNextGatewayRequest = false;
      return Response.json({ data: { code: -9 } });
    }
    gatewayRequestCount += 1;
    gatewayAuthority = `A000000000000000000000000000000000${gatewayRequestCount}`;
    return Response.json({ data: { code: 100, authority: gatewayAuthority } });
  }
  if (url === 'https://payment.zarinpal.com/pg/v4/payment/verify.json') {
    const request = JSON.parse(options.body);
    verificationAttempts += 1;
    if (rejectNextVerification) {
      rejectNextVerification = false;
      return Response.json({ data: { code: -51 } });
    }
    return Response.json({
      data: {
        code: 100,
        amount: verificationAttempts === 1 ? request.amount + 1 : request.amount,
        ref_id: 123456
      }
    });
  }
  return nativeFetch(input, options);
};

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
  globalThis.fetch = nativeFetch;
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
  for (let index = 1; index <= 5; index += 1) {
    imageForm.append('images', new Blob([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0])], { type: 'image/png' }), `equipment-${index}.png`);
  }
  const uploadResponse = await fetch(`${origin}/admin/uploads`, { method: 'POST', headers: { Cookie: adminCookie }, body: imageForm });
  assert.equal(uploadResponse.status, 200);
  const uploadedImages = (await uploadResponse.json()).data;
  assert.equal(uploadedImages.length, 5);
  const [uploadedImage] = uploadedImages;
  assert.match(uploadedImage, /^\/uploads\/[a-f0-9-]+\.png$/);
  const createdProductResponse = await fetch(`${origin}/admin/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      name: 'محصول پنل مدیریت', sku: 'ADMIN-NEW-1', slug: 'admin-new-product',
      categoryId: 'home', price: 80000, originalPrice: 100000, discountPercentage: 95, stockQuantity: 4,
      onSale: true, bestSeller: true, newArrival: true,
      model: 'M-1', countryOfOrigin: 'ژاپن', specifications: { نوع: 'دیجیتال' },
      images: uploadedImages, adminManagedImages: true
    })
  });
  assert.equal(createdProductResponse.status, 200);
  const createdProduct = (await createdProductResponse.json()).data;
  assert.equal(createdProduct.model, 'M-1');
  assert.equal(createdProduct.discountPercentage, 20);
  assert.equal(createdProduct.onSale, true);
  assert.equal(createdProduct.bestSeller, true);
  assert.equal(createdProduct.newArrival, true);
  assert.deepEqual(createdProduct.images, uploadedImages);
  const tooManyImagesResponse = await fetch(`${origin}/admin/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      name: 'محصول شش تصویر', sku: 'ADMIN-NEW-2', slug: 'too-many-images',
      price: 1, stockQuantity: 1, images: ['/one', '/two', '/three', '/four', '/five', '/six']
    })
  });
  assert.equal(tooManyImagesResponse.status, 400);
  const tooManyUploads = new FormData();
  for (let index = 1; index <= 6; index += 1) {
    tooManyUploads.append('images', new Blob([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0])], { type: 'image/png' }), `too-many-${index}.png`);
  }
  const tooManyUploadsResponse = await fetch(`${origin}/admin/uploads`, { method: 'POST', headers: { Cookie: adminCookie }, body: tooManyUploads });
  assert.equal(tooManyUploadsResponse.status, 400);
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
  config.zarinpalMerchantId = '';
  config.zarinpalCallbackUrl = '';
  const missingGatewayConfiguration = await fetch(`${origin}/checkout`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify(checkoutPayload)
  });
  assert.equal(missingGatewayConfiguration.status, 503);
  assert.equal((await repository.readJson('orders.json')).length, 0);
  assert.equal((await repository.readJson('products.json')).find(product => product.id === 'prd-test').stockQuantity, 2);

  config.zarinpalMerchantId = '00000000-0000-0000-0000-000000000000';
  config.zarinpalCallbackUrl = 'http://127.0.0.1:3001/api/payments/zarinpal/callback';
  const firstOrderResponse = await fetch(`${origin}/checkout`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify(checkoutPayload)
  });
  const firstOrder = (await firstOrderResponse.json()).data;
  assert.equal(firstOrderResponse.status, 200);
  assert.equal(firstOrder.payment.status, 'pending');
  assert.match(firstOrder.payment.redirectUrl, /^https:\/\/payment\.zarinpal\.com\/pg\/StartPay\//);
  assert.equal(gatewayRequestPayload.amount, firstOrder.total);
  assert.equal(gatewayRequestPayload.currency, 'IRT');
  assert.equal('returnTokenHash' in firstOrder.payment, false);
  assert.equal('customer' in firstOrder, false);

  const repeatedCheckoutResponse = await fetch(`${origin}/checkout`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify(checkoutPayload)
  });
  const repeatedOrder = (await repeatedCheckoutResponse.json()).data;
  assert.equal(repeatedCheckoutResponse.status, 200);
  assert.equal(repeatedOrder.id, firstOrder.id);
  assert.equal(repeatedOrder.payment.redirectUrl, firstOrder.payment.redirectUrl);
  assert.equal((await repository.readJson('carts.json')).some(cart => cart.id === 'test-cart'), true);

  const callback = new URL(gatewayRequestPayload.callback_url);
  const callbackUrl = `${origin.replace(/\/api$/, '')}${callback.pathname}${callback.search}&Authority=${encodeURIComponent(gatewayAuthority)}&Status=OK`;
  const invalidCallback = await fetch(callbackUrl.replace(callback.searchParams.get('token'), '0'.repeat(64)), { redirect: 'manual' });
  assert.equal(invalidCallback.status, 404);
  const amountMismatchCallback = await fetch(callbackUrl, { redirect: 'manual' });
  assert.equal(amountMismatchCallback.status, 303);
  const paymentStatusUrl = `${origin}/payments/zarinpal/status?${new URLSearchParams({ orderId: firstOrder.id, token: callback.searchParams.get('token') })}`;
  const unverifiedPayment = (await (await fetch(paymentStatusUrl)).json()).data;
  assert.equal(unverifiedPayment.paymentStatus, 'pending');
  assert.equal((await repository.readJson('carts.json')).some(cart => cart.id === 'test-cart'), true);
  const retriedVerification = await fetch(`${origin}/payments/zarinpal/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId: firstOrder.id, token: callback.searchParams.get('token') })
  });
  assert.equal((await retriedVerification.json()).data.paymentStatus, 'paid');
  const verifiedCallback = await fetch(callbackUrl, { redirect: 'manual' });
  assert.equal(verifiedCallback.status, 303);
  assert.match(verifiedCallback.headers.get('location'), /\/payment-result\?/);
  const verifiedPayment = (await (await fetch(paymentStatusUrl)).json()).data;
  assert.equal(verifiedPayment.paymentStatus, 'paid');
  assert.equal(verifiedPayment.number, firstOrder.number);
  assert.equal((await repository.readJson('carts.json')).some(cart => cart.id === 'test-cart'), false);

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

  const cancelCart = await fetch(`${origin}/cart/cancel-cart`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: [{ productId: 'prd-test', quantity: 1 }] })
  });
  assert.equal(cancelCart.status, 200);
  const cancelCheckout = await fetch(`${origin}/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ ...checkoutPayload, cartId: 'cancel-cart', idempotencyKey: 'checkout-cancel-request-0002' })
  });
  assert.equal(cancelCheckout.status, 200);
  const cancelCallback = new URL(gatewayRequestPayload.callback_url);
  const canceledReturn = `${origin.replace(/\/api$/, '')}${cancelCallback.pathname}${cancelCallback.search}&Authority=${encodeURIComponent(gatewayAuthority)}&Status=NOK`;
  rejectNextVerification = true;
  assert.equal((await fetch(canceledReturn, { redirect: 'manual' })).status, 303);
  const canceledStatusUrl = `${origin}/payments/zarinpal/status?${new URLSearchParams({
    orderId: (await cancelCheckout.json()).data.id,
    token: cancelCallback.searchParams.get('token')
  })}`;
  assert.equal((await (await fetch(canceledStatusUrl)).json()).data.paymentStatus, 'failed');
  assert.equal((await repository.readJson('products.json')).find(product => product.id === 'prd-test').stockQuantity, 1);
  assert.equal((await repository.readJson('carts.json')).some(cart => cart.id === 'cancel-cart'), true);

  const failedCart = await fetch(`${origin}/cart/failed-cart`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: [{ productId: 'prd-test', quantity: 1 }] })
  });
  assert.equal(failedCart.status, 200);
  rejectNextGatewayRequest = true;
  const rejectedPayment = await fetch(`${origin}/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ ...checkoutPayload, cartId: 'failed-cart', idempotencyKey: 'checkout-failed-request-0003' })
  });
  assert.equal(rejectedPayment.status, 502);
  assert.equal((await rejectedPayment.json()).code, 'PAYMENT_REQUEST_FAILED');
  assert.equal((await repository.readJson('products.json')).find(product => product.id === 'prd-test').stockQuantity, 1);
  assert.equal((await repository.readJson('carts.json')).some(cart => cart.id === 'failed-cart'), true);

  const cancelOrder = await fetch(`${origin}/admin/orders/${encodeURIComponent(firstOrder.id)}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'لغو شده' })
  });
  assert.equal(cancelOrder.status, 409);
  assert.equal((await cancelOrder.json()).code, 'REFUND_REQUIRED');
  assert.equal((await repository.readJson('products.json')).find(product => product.id === 'prd-test').stockQuantity, 1);
  const invalidTransition = await fetch(`${origin}/admin/orders/${encodeURIComponent(firstOrder.id)}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'تحویل شده' })
  });
  assert.equal(invalidTransition.status, 409);
  assert.equal((await repository.readJson('products.json')).find(product => product.id === 'prd-test').stockQuantity, 1);
});
