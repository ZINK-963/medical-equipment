import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import config from '../config/index.js';
import { readJson, transactJson } from '../repositories/jsonRepository.js';
import { authenticate, clearAuthCookie, optionalAuthenticate, requireAdmin, setAuthCookie } from '../middleware/auth.js';
import { queryProductCatalog } from '../services/productCatalog.js';

const router = Router();
const uploadsDirectory = process.env.UPLOADS_DIR || fileURLToPath(new URL('../../uploads/', import.meta.url));
const imageUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 3 * 1024 * 1024, files: 5 } });
const ok = (res, data, message = 'عملیات انجام شد') => res.json({ success: true, data, message });
const productName = 'products.json';
const orderStatuses = ['در انتظار پرداخت', 'در حال پردازش', 'ارسال شده', 'تحویل شده', 'لغو شده'];
const zarinpalRequestUrl = 'https://payment.zarinpal.com/pg/v4/payment/request.json';
const zarinpalVerifyUrl = 'https://payment.zarinpal.com/pg/v4/payment/verify.json';
const zarinpalStartUrl = 'https://payment.zarinpal.com/pg/StartPay/';

class HttpError extends Error {
  constructor(status, message, code = 'REQUEST_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const asyncHandler = handler => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const register = (method, path, ...handlers) => router[method](path, ...handlers.map(handler => asyncHandler(handler)));

function digits(value) {
  return String(value ?? '')
    .replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
}

function normalizePhone(value) {
  return digits(value).replace(/[\s()-]/g, '');
}

function requireText(value, label, maxLength = 200) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text || text.length > maxLength) throw new HttpError(400, `${label} معتبر الزامی است`, 'VALIDATION_ERROR');
  return text;
}

function requirePhone(value) {
  const phone = normalizePhone(value);
  if (!/^09\d{9}$/.test(phone)) throw new HttpError(400, 'شماره موبایل معتبر نیست', 'VALIDATION_ERROR');
  return phone;
}

function getZarinpalCallbackUrl() {
  if (!config.zarinpalMerchantId || !config.zarinpalCallbackUrl) {
    throw new HttpError(503, 'درگاه پرداخت آنلاین پیکربندی نشده است', 'PAYMENT_NOT_CONFIGURED');
  }
  let callbackUrl;
  try {
    callbackUrl = new URL(config.zarinpalCallbackUrl);
  } catch {
    throw new HttpError(503, 'نشانی بازگشت درگاه پرداخت معتبر نیست', 'PAYMENT_NOT_CONFIGURED');
  }
  if ((config.isProduction && callbackUrl.protocol !== 'https:') ||
    !callbackUrl.pathname.endsWith('/api/payments/zarinpal/callback')) {
    throw new HttpError(503, 'نشانی بازگشت درگاه باید HTTPS و به مسیر callback زرین‌پال ختم شود', 'PAYMENT_NOT_CONFIGURED');
  }
  return callbackUrl;
}

function hashPaymentToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function matchesPaymentToken(order, token) {
  if (!/^[a-f0-9]{64}$/i.test(token || '') || !/^[a-f0-9]{64}$/i.test(order.payment?.returnTokenHash || '')) return false;
  const expected = Buffer.from(order.payment.returnTokenHash, 'hex');
  const actual = Buffer.from(hashPaymentToken(token), 'hex');
  return timingSafeEqual(expected, actual);
}

function releaseOrderReservation(documents, order) {
  if (order.stockReserved === false) return;
  for (const line of order.items) {
    const product = documents[productName].find(item => item.id === line.productId);
    if (product) {
      product.stockQuantity += line.quantity;
      product.stockStatus = product.stockQuantity > 0 ? 'available' : 'unavailable';
    }
  }
  order.stockReserved = false;
}

function restoreOrderCart(documents, order) {
  if (documents['carts.json'].some(cart => cart.id === order.cartId)) return;
  documents['carts.json'].push({
    id: order.cartId,
    userId: order.userId,
    items: order.items.map(({ productId, quantity }) => ({ productId, quantity })),
    updatedAt: new Date().toISOString()
  });
}

function removeReservedItemsFromCart(documents, order) {
  const cart = documents['carts.json'].find(item => item.id === order.cartId);
  if (!cart) return;
  for (const reserved of order.items) {
    const item = cart.items.find(line => line.productId === reserved.productId);
    if (!item) continue;
    item.quantity -= reserved.quantity;
    if (item.quantity <= 0) cart.items = cart.items.filter(line => line !== item);
  }
  if (!cart.items.length) {
    documents['carts.json'] = documents['carts.json'].filter(item => item.id !== cart.id);
  }
}

async function verifyZarinpalPayment(order) {
  let verification;
  try {
    const response = await fetch(zarinpalVerifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        merchant_id: config.zarinpalMerchantId,
        amount: order.total,
        currency: 'IRT',
        authority: order.payment.authority
      }),
      signal: AbortSignal.timeout(10000)
    });
    verification = { response, body: await response.json() };
  } catch (error) {
    console.error('Zarinpal payment verification failed:', error);
    return 'pending';
  }

  const { response, body } = verification;
  const data = body.data;
  if (response.ok && [100, 101].includes(data?.code) &&
    Number(data.amount) === order.total && String(data.ref_id ?? '').trim()) {
    return transactJson(['carts.json', 'orders.json'], documents => {
      const current = documents['orders.json'].find(item => item.id === order.id);
      if (!current) throw new HttpError(404, 'سفارش پیدا نشد', 'NOT_FOUND');
      if (current.payment.status === 'paid') return { result: 'paid' };
      if (current.payment.status !== 'pending' || current.payment.authority !== order.payment.authority ||
        current.total !== order.total) {
        throw new HttpError(409, 'وضعیت پرداخت سفارش تغییر کرده است', 'PAYMENT_STATE_CONFLICT');
      }
      current.payment.status = 'paid';
      current.payment.reference = String(data.ref_id);
      current.payment.paidAt = new Date().toISOString();
      current.status = 'در حال پردازش';
      current.timeline.push({ status: 'پرداخت زرین‌پال با موفقیت تأیید شد', date: current.payment.paidAt });
      removeReservedItemsFromCart(documents, current);
      return {
        result: current.payment.status,
        documents: { 'carts.json': documents['carts.json'], 'orders.json': documents['orders.json'] }
      };
    });
  }

  if (response.ok && Number.isInteger(data?.code) && ![100, 101].includes(data.code)) {
    return transactJson(['carts.json', productName, 'orders.json'], documents => {
      const current = documents['orders.json'].find(item => item.id === order.id);
      if (current && current.payment.status === 'pending') {
        releaseOrderReservation(documents, current);
        restoreOrderCart(documents, current);
        current.status = 'لغو شده';
        current.payment.status = 'failed';
        current.timeline.push({ status: 'درگاه پرداخت را تأیید نکرد؛ موجودی آزاد شد', date: new Date().toISOString() });
      }
      return {
        result: current?.payment.status || 'pending',
        documents: { 'carts.json': documents['carts.json'], [productName]: documents[productName], 'orders.json': documents['orders.json'] }
      };
    });
  }
  return 'pending';
}

function requireNumber(value, label, { minimum = 0, maximum = Number.MAX_SAFE_INTEGER } = {}) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < minimum || number > maximum) {
    throw new HttpError(400, `${label} معتبر نیست`, 'VALIDATION_ERROR');
  }
  return number;
}

function booleanValue(value, fallback, label) {
  if (value === undefined) return fallback;
  if (typeof value !== 'boolean') throw new HttpError(400, `${label} معتبر نیست`, 'VALIDATION_ERROR');
  return value;
}

function publicUser(user) {
  return { id: user.id, name: user.name, phone: user.phone, role: user.role, profile: user.profile || {} };
}

function publicProduct(product) {
  const { costPrice, ...visible } = product;
  return visible;
}

async function storeSettings() {
  const [settings] = await readJson('settings.json', []);
  const configuredNumber = (value, fallback) => Number.isFinite(Number(value)) && Number(value) >= 0
    ? Number(value)
    : fallback;
  return {
    ...settings,
    freeShippingThreshold: configuredNumber(settings?.freeShippingThreshold, 3000000),
    shippingFee: configuredNumber(settings?.shippingFee, 150000)
  };
}

function totals(subtotal, settings) {
  const shipping = subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
  return { subtotal, shipping, total: subtotal + shipping };
}

function productInput(body, existing = {}, categories = [], brands = []) {
  const name = requireText(body.name ?? existing.name, 'نام محصول', 180);
  const price = requireNumber(body.price ?? existing.price, 'قیمت');
  const originalPrice = requireNumber(body.originalPrice ?? existing.originalPrice ?? price, 'قیمت اصلی');
  if (originalPrice < price) throw new HttpError(400, 'قیمت اصلی نمی‌تواند کمتر از قیمت فروش باشد', 'VALIDATION_ERROR');
  const stockQuantity = requireNumber(body.stockQuantity ?? existing.stockQuantity ?? 0, 'موجودی', { maximum: 10000000 });
  const categoryId = String(body.categoryId ?? existing.categoryId ?? '');
  const category = categories.find(item => item.id === categoryId);
  const brandId = String(body.brandId ?? existing.brandId ?? '');
  const brand = brands.find(item => item.id === brandId);
  const images = body.images ?? existing.images ?? [];
  const specifications = body.specifications ?? existing.specifications ?? {};
  if (!Array.isArray(images) || images.length > 5 || images.some(image => typeof image !== 'string' || image.length > 300)) {
    throw new HttpError(400, 'فهرست تصاویر معتبر نیست', 'VALIDATION_ERROR');
  }
  if (!specifications || typeof specifications !== 'object' || Array.isArray(specifications)) {
    throw new HttpError(400, 'مشخصات فنی معتبر نیست', 'VALIDATION_ERROR');
  }
  if (categoryId && !category) throw new HttpError(400, 'دسته‌بندی انتخاب‌شده معتبر نیست', 'VALIDATION_ERROR');
  if (brandId && !brand) throw new HttpError(400, 'برند انتخاب‌شده معتبر نیست', 'VALIDATION_ERROR');
  if (!Number.isInteger(stockQuantity)) throw new HttpError(400, 'موجودی باید عدد صحیح باشد', 'VALIDATION_ERROR');
  const minimumOrderQuantity = requireNumber(body.minimumOrderQuantity ?? existing.minimumOrderQuantity ?? 1, 'حداقل تعداد', { minimum: 1, maximum: 100000 });
  const maximumOrderQuantity = requireNumber(body.maximumOrderQuantity ?? existing.maximumOrderQuantity ?? 99, 'حداکثر تعداد', { minimum: 1, maximum: 100000 });
  if (!Number.isInteger(minimumOrderQuantity) || !Number.isInteger(maximumOrderQuantity) || minimumOrderQuantity > maximumOrderQuantity) {
    throw new HttpError(400, 'محدوده تعداد سفارش معتبر نیست', 'VALIDATION_ERROR');
  }
  const now = new Date().toISOString();
  return {
    ...existing,
    id: existing.id || `prd-${randomUUID()}`,
    sku: requireText(body.sku ?? existing.sku ?? `ST-${randomBytes(4).toString('hex').toUpperCase()}`, 'کد محصول', 80),
    barcode: String(body.barcode ?? existing.barcode ?? '').slice(0, 80),
    name,
    slug: requireText(body.slug ?? existing.slug ?? `product-${randomUUID()}`, 'نشانی محصول', 180),
    brand: String(brand?.name ?? body.brand ?? existing.brand ?? '').trim().slice(0, 120),
    brandId,
    model: String(body.model ?? existing.model ?? '').trim().slice(0, 120),
    countryOfOrigin: String(body.countryOfOrigin ?? existing.countryOfOrigin ?? '').trim().slice(0, 120),
    categoryId,
    category: category?.name || String(body.category ?? existing.category ?? '').trim(),
    shortDescription: String(body.shortDescription ?? existing.shortDescription ?? '').slice(0, 500),
    description: String(body.description ?? existing.description ?? '').slice(0, 10000),
    price,
    originalPrice,
    discountPercentage: originalPrice > price ? Math.round((1 - price / originalPrice) * 100) : 0,
    costPrice: requireNumber(body.costPrice ?? existing.costPrice ?? 0, 'قیمت خرید'),
    stockQuantity,
    stockStatus: stockQuantity > 0 ? 'available' : 'unavailable',
    minimumOrderQuantity,
    maximumOrderQuantity,
    images,
    adminManagedImages: booleanValue(body.adminManagedImages, existing.adminManagedImages ?? images.length > 0, 'وضعیت تصاویر محصول'),
    mainImage: String(body.mainImage ?? existing.mainImage ?? ''),
    imageAlt: String(body.imageAlt ?? existing.imageAlt ?? name).slice(0, 180),
    specifications,
    warranty: String(body.warranty ?? existing.warranty ?? '').slice(0, 1000),
    published: booleanValue(body.published, existing.published ?? true, 'وضعیت انتشار'),
    featured: booleanValue(body.featured, existing.featured ?? false, 'وضعیت منتخب'),
    bestSeller: booleanValue(body.bestSeller, existing.bestSeller ?? false, 'وضعیت پرفروش'),
    newArrival: booleanValue(body.newArrival, existing.newArrival ?? true, 'وضعیت تازه‌وارد'),
    onSale: booleanValue(body.onSale, existing.onSale ?? false, 'وضعیت تخفیف'),
    quoteOnly: booleanValue(body.quoteOnly, existing.quoteOnly ?? false, 'وضعیت استعلام'),
    rating: existing.rating ?? 0,
    reviewCount: existing.reviewCount ?? 0,
    purchaseCount: existing.purchaseCount ?? 0,
    viewCount: existing.viewCount ?? 0,
    createdAt: existing.createdAt || now,
    updatedAt: now
  };
}

register('get', '/health', async (req, res) => ok(res, { status: 'ok' }));

register('get', '/products', async (req, res) => {
  const [products, categories] = await Promise.all([readJson(productName), readJson('categories.json')]);
  const category = categories.find(item => item.slug === req.query.category);
  const result = queryProductCatalog(products, {
    ...req.query,
    category: category?.id || req.query.category
  });
  ok(res, { ...result, items: result.items.map(publicProduct) });
});

register('get', '/products/compare', async (req, res) => {
  const ids = [...new Set(String(req.query.ids || '').split(',').map(value => value.trim()).filter(Boolean))];
  if (!ids.length || ids.length > 4 || ids.some(id => id.length > 100)) {
    throw new HttpError(400, 'فهرست محصولات مقایسه معتبر نیست', 'VALIDATION_ERROR');
  }
  const products = await readJson(productName);
  ok(res, products.filter(product => ids.includes(product.id) && product.published).map(publicProduct));
});

register('get', '/products/:id', async (req, res) => {
  const product = transactJson([productName], documents => {
    const item = documents[productName].find(product =>
      (product.id === req.params.id || product.slug === req.params.id) && product.published
    );
    if (!item) return { result: null };
    item.viewCount = (Number(item.viewCount) || 0) + 1;
    return { result: item, documents: { [productName]: documents[productName] } };
  });
  if (!product) throw new HttpError(404, 'محصول یافت نشد', 'NOT_FOUND');
  ok(res, publicProduct(product));
});

register('get', '/categories', async (req, res) => {
  const categories = await readJson('categories.json');
  ok(res, categories.filter(category => category.visible !== false).sort((a, b) => a.sort - b.sort));
});
register('get', '/brands', async (req, res) => {
  const brands = await readJson('brands.json');
  ok(res, brands.filter(brand => brand.visible !== false).sort((a, b) => a.sort - b.sort));
});
register('get', '/banners', async (req, res) => ok(res, (await readJson('banners.json')).filter(item => item.active)));
register('get', '/settings', async (req, res) => {
  const settings = await storeSettings();
  ok(res, {
    name: settings.name || 'سینا تجهیز',
    currency: settings.currency || 'تومان',
    phone: settings.phone || '',
    address: settings.address || '',
    freeShippingThreshold: settings.freeShippingThreshold,
    shippingFee: settings.shippingFee
  });
});

register('post', '/auth/register', async (req, res) => {
  const name = requireText(req.body?.name, 'نام و نام خانوادگی', 120);
  const phone = requirePhone(req.body?.phone);
  const password = requireText(req.body?.password, 'رمز عبور', 200);
  if (password.length < 10) throw new HttpError(400, 'رمز عبور باید حداقل ۱۰ نویسه داشته باشد', 'VALIDATION_ERROR');
  const user = {
    id: `usr-${randomUUID()}`,
    name,
    phone,
    passwordHash: await bcrypt.hash(password, 12),
    role: 'customer',
    active: true,
    profile: {},
    createdAt: new Date().toISOString()
  };
  const inserted = transactJson(['users.json'], documents => {
    if (documents['users.json'].some(item => normalizePhone(item.phone) === phone)) {
      throw new HttpError(409, 'این شماره قبلاً ثبت شده است', 'DUPLICATE');
    }
    return { result: true, documents: { 'users.json': [...documents['users.json'], user] } };
  });
  if (inserted) setAuthCookie(res, user);
  ok(res, { user: publicUser(user) }, 'ثبت‌نام انجام شد');
});

register('post', '/auth/login', async (req, res) => {
  const phone = normalizePhone(req.body?.phone);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const user = (await readJson('users.json')).find(item => normalizePhone(item.phone) === phone);
  if (!user || typeof user.passwordHash !== 'string' || !await bcrypt.compare(password, user.passwordHash)) {
    throw new HttpError(401, 'شماره موبایل یا رمز عبور نادرست است', 'INVALID_CREDENTIALS');
  }
  if (!user.active) throw new HttpError(403, 'حساب کاربری غیرفعال است', 'INACTIVE_ACCOUNT');
  setAuthCookie(res, user);
  transactJson(['activity-logs.json'], documents => ({
    result: true,
    documents: {
      'activity-logs.json': [...documents['activity-logs.json'], {
        id: `activity-${randomUUID()}`, userId: user.id, action: 'login', createdAt: new Date().toISOString()
      }]
    }
  }));
  ok(res, { user: publicUser(user) }, 'ورود موفق');
});

register('get', '/auth/me', authenticate, async (req, res) => {
  const user = (await readJson('users.json')).find(item => item.id === req.user.id && item.active);
  if (!user) throw new HttpError(401, 'حساب کاربری معتبر نیست', 'INVALID_SESSION');
  ok(res, { user: publicUser(user) });
});

register('put', '/account/profile', authenticate, async (req, res) => {
  const user = transactJson(['users.json'], documents => {
    const account = documents['users.json'].find(item => item.id === req.user.id && item.active);
    if (!account) throw new HttpError(404, 'حساب کاربری پیدا نشد', 'NOT_FOUND');
    account.name = requireText(req.body?.name, 'نام و نام خانوادگی', 120);
    account.profile = {
      ...(account.profile || {}),
      address: String(req.body?.address || '').trim().slice(0, 1000),
      city: String(req.body?.city || '').trim().slice(0, 80),
      province: String(req.body?.province || '').trim().slice(0, 80),
      postalCode: digits(req.body?.postalCode || '').replace(/\D/g, '').slice(0, 10)
    };
    account.updatedAt = new Date().toISOString();
    return { result: publicUser(account), documents: { 'users.json': documents['users.json'] } };
  });
  ok(res, { user }, 'اطلاعات حساب ذخیره شد');
});

register('post', '/auth/logout', async (req, res) => {
  clearAuthCookie(res);
  ok(res, null, 'از حساب خارج شدید');
});

register('get', '/cart/:cartId', async (req, res) => {
  const [carts, products] = await Promise.all([readJson('carts.json'), readJson(productName)]);
  const cart = carts.find(item => item.id === req.params.cartId) || { id: req.params.cartId, items: [] };
  const items = cart.items.map(line => {
    const product = products.find(item => item.id === line.productId && item.published);
    return product ? {
      productId: product.id,
      quantity: line.quantity,
      price: product.price,
      name: product.name,
      product: publicProduct(product)
    } : null;
  }).filter(Boolean);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  ok(res, { ...cart, items, ...totals(subtotal, await storeSettings()) });
});

register('put', '/cart/:cartId', async (req, res) => {
  if (!/^[\w-]{1,100}$/.test(req.params.cartId)) throw new HttpError(400, 'شناسه سبد خرید معتبر نیست', 'VALIDATION_ERROR');
  if (!Array.isArray(req.body?.items) || req.body.items.length > 100) {
    throw new HttpError(400, 'اقلام سبد خرید معتبر نیست', 'VALIDATION_ERROR');
  }
  const cartId = req.params.cartId;
  const response = transactJson(['carts.json', productName], documents => {
    const products = documents[productName];
    const itemsByProduct = new Map();
    for (const line of req.body.items) {
      if (!line || typeof line.productId !== 'string') {
        throw new HttpError(400, 'یکی از اقلام سبد خرید معتبر نیست', 'VALIDATION_ERROR');
      }
      const product = products.find(item => item.id === line.productId && item.published);
      if (!product) throw new HttpError(409, 'یکی از محصولات دیگر در دسترس نیست', 'PRODUCT_UNAVAILABLE');
      const requestedQuantity = requireNumber(line.quantity, 'تعداد کالا', { minimum: 1, maximum: 100000 });
      const quantity = (itemsByProduct.get(product.id)?.quantity || 0) + requestedQuantity;
      const minimum = product.minimumOrderQuantity || 1;
      const maximum = Math.min(product.maximumOrderQuantity || 99, product.stockQuantity);
      if (!Number.isInteger(quantity) || quantity < minimum || quantity > maximum) {
        throw new HttpError(400, `تعداد ${product.name} از محدوده موجودی یا سفارش بیشتر است`, 'INVALID_QUANTITY');
      }
      itemsByProduct.set(product.id, { productId: product.id, quantity, price: product.price, name: product.name });
    }
    const items = [...itemsByProduct.values()];
    const carts = documents['carts.json'];
    const cart = { id: cartId, items, updatedAt: new Date().toISOString() };
    const index = carts.findIndex(item => item.id === cartId);
    if (index >= 0) carts[index] = cart;
    else carts.push(cart);
    return {
      result: cart,
      documents: { 'carts.json': carts }
    };
  });
  const subtotal = response.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  ok(res, { ...response, ...totals(subtotal, await storeSettings()) });
});

register('post', '/checkout', optionalAuthenticate, async (req, res) => {
  const callbackBase = getZarinpalCallbackUrl();
  const customer = {
    fullName: requireText(req.body?.customer?.fullName, 'نام تحویل‌گیرنده', 120),
    mobile: requirePhone(req.body?.customer?.mobile),
    province: String(req.body?.customer?.province || '').trim().slice(0, 80),
    city: String(req.body?.customer?.city || '').trim().slice(0, 80),
    address: requireText(req.body?.customer?.address, 'نشانی', 1000),
    postalCode: digits(req.body?.customer?.postalCode || '').replace(/\D/g, '').slice(0, 10),
    notes: String(req.body?.customer?.notes || '').trim().slice(0, 1000)
  };
  const cartId = requireText(req.body?.cartId, 'شناسه سبد خرید', 100);
  const idempotencyKey = requireText(req.body?.idempotencyKey || randomUUID(), 'شناسه ثبت سفارش', 128);
  if (idempotencyKey.length < 16) throw new HttpError(400, 'شناسه ثبت سفارش معتبر نیست', 'VALIDATION_ERROR');
  const userId = req.user?.id || null;
  const now = new Date();
  const orderId = `ORD-${randomUUID()}`;
  const number = `ST-${randomBytes(5).toString('hex').toUpperCase()}`;
  const returnToken = randomBytes(32).toString('hex');
  const result = transactJson(
    ['carts.json', productName, 'settings.json', 'orders.json', 'checkout-requests.json'],
    documents => {
      const recentCutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
      documents['checkout-requests.json'] = documents['checkout-requests.json']
        .filter(item => new Date(item.createdAt).getTime() >= recentCutoff);
      const previous = documents['checkout-requests.json'].find(item => item.key === idempotencyKey);
      if (previous) {
        const previousOrder = documents['orders.json'].find(item => item.id === previous.orderId);
        if (!previousOrder || previous.cartId !== cartId || previous.userId !== userId ||
          normalizePhone(previousOrder.customer?.mobile) !== customer.mobile) {
          throw new HttpError(409, 'شناسه ثبت سفارش قبلاً استفاده شده است', 'IDEMPOTENCY_CONFLICT');
        }
        if (previousOrder.payment?.status !== 'pending' || !previousOrder.payment.redirectUrl) {
          throw new HttpError(409, 'این تلاش پرداخت دیگر فعال نیست؛ دوباره ثبت سفارش کنید', 'PAYMENT_ATTEMPT_CLOSED');
        }
        return {
          result: {
            id: previousOrder.id, number: previousOrder.number, total: previousOrder.total,
            status: previousOrder.status,
            payment: {
              method: previousOrder.payment.method,
              status: previousOrder.payment.status,
              reference: previousOrder.payment.reference,
              redirectUrl: previousOrder.payment.redirectUrl
            },
            createdAt: previousOrder.createdAt
          }
        };
      }

      const cart = documents['carts.json'].find(item => item.id === cartId);
      if (!cart?.items?.length) throw new HttpError(400, 'سبد خرید خالی است', 'EMPTY_CART');
      let subtotal = 0;
      const items = cart.items.map(line => {
        const product = documents[productName].find(item => item.id === line.productId && item.published);
        if (!product || !Number.isInteger(line.quantity) || product.stockQuantity < line.quantity) {
          throw new HttpError(409, `موجودی ${product?.name || 'یکی از محصولات'} کافی نیست`, 'OUT_OF_STOCK');
        }
        subtotal += product.price * line.quantity;
        product.stockQuantity -= line.quantity;
        product.stockStatus = product.stockQuantity > 0 ? 'available' : 'unavailable';
        return { productId: product.id, name: product.name, sku: product.sku, price: product.price, quantity: line.quantity };
      });
      const settings = documents['settings.json']?.[0] || {};
      const freeShippingThreshold = Number.isFinite(Number(settings.freeShippingThreshold)) ? Number(settings.freeShippingThreshold) : 3000000;
      const shippingFee = Number.isFinite(Number(settings.shippingFee)) ? Number(settings.shippingFee) : 150000;
      const shipping = subtotal >= freeShippingThreshold ? 0 : shippingFee;
      const order = {
        id: orderId,
        number,
        userId,
        cartId,
        customer,
        items,
        subtotal,
        shipping,
        total: subtotal + shipping,
        payment: {
          method: 'zarinpal', status: 'initiating', reference: '',
          returnTokenHash: hashPaymentToken(returnToken)
        },
        status: 'در انتظار پرداخت',
        stockReserved: true,
        timeline: [{ status: 'سفارش ثبت شد؛ در انتظار انتقال به درگاه زرین‌پال', date: now.toISOString() }],
        createdAt: now.toISOString()
      };
      documents['orders.json'].unshift(order);
      documents['checkout-requests.json'].push({
        key: idempotencyKey, orderId: order.id, cartId, userId, createdAt: now.toISOString()
      });
      return {
        result: {
          id: order.id, number: order.number, total: order.total, status: order.status,
          payment: order.payment, createdAt: order.createdAt
        },
        documents: {
          [productName]: documents[productName],
          'orders.json': documents['orders.json'],
          'checkout-requests.json': documents['checkout-requests.json']
        }
      };
    }
  );
  if (result.payment.status === 'pending') {
    ok(res, result, 'ادامه به درگاه پرداخت');
    return;
  }

  const callbackUrl = new URL(callbackBase);
  callbackUrl.searchParams.set('orderId', result.id);
  callbackUrl.searchParams.set('token', returnToken);
  let gatewayResponse;
  try {
    const response = await fetch(zarinpalRequestUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        merchant_id: config.zarinpalMerchantId,
        amount: result.total,
        currency: 'IRT',
        description: `پرداخت سفارش ${result.number}`,
        callback_url: callbackUrl.toString(),
        metadata: { mobile: customer.mobile }
      }),
      signal: AbortSignal.timeout(10000)
    });
    gatewayResponse = await response.json();
    if (!response.ok || gatewayResponse.data?.code !== 100 ||
      typeof gatewayResponse.data?.authority !== 'string' || !gatewayResponse.data.authority) {
      throw new Error('Zarinpal payment request was rejected');
    }
  } catch (error) {
    console.error('Zarinpal payment request failed:', error);
    transactJson(['carts.json', productName, 'orders.json'], documents => {
      const order = documents['orders.json'].find(item => item.id === result.id);
      if (!order || order.payment.status !== 'initiating') return { result: null };
      releaseOrderReservation(documents, order);
      restoreOrderCart(documents, order);
      order.status = 'لغو شده';
      order.payment.status = 'failed';
      order.timeline.push({ status: 'درخواست درگاه ناموفق بود؛ موجودی آزاد شد', date: new Date().toISOString() });
      return { result: null, documents: { 'carts.json': documents['carts.json'], [productName]: documents[productName], 'orders.json': documents['orders.json'] } };
    });
    throw new HttpError(502, 'اتصال به درگاه پرداخت ناموفق بود؛ دوباره تلاش کنید', 'PAYMENT_REQUEST_FAILED');
  }

  const authority = gatewayResponse.data.authority;
  const payment = transactJson(['orders.json'], documents => {
    const order = documents['orders.json'].find(item => item.id === result.id);
    if (!order || order.payment.status !== 'initiating') {
      throw new HttpError(409, 'وضعیت سفارش هنگام آغاز پرداخت تغییر کرد', 'PAYMENT_STATE_CONFLICT');
    }
    order.payment.status = 'pending';
    order.payment.authority = authority;
    order.payment.redirectUrl = `${zarinpalStartUrl}${encodeURIComponent(authority)}`;
    return { result: order.payment, documents: { 'orders.json': documents['orders.json'] } };
  });
  ok(res, {
    ...result,
    payment: {
      method: payment.method,
      status: payment.status,
      reference: payment.reference,
      redirectUrl: payment.redirectUrl
    }
  }, 'انتقال به درگاه زرین‌پال');
});

register('get', '/payments/zarinpal/callback', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.set('Referrer-Policy', 'no-referrer');
  const orderId = String(req.query.orderId || '');
  const token = String(req.query.token || '');
  const authority = String(req.query.Authority || '');
  const orders = await readJson('orders.json');
  const order = orders.find(item => item.id === orderId);
  if (!order || !matchesPaymentToken(order, token) ||
    (order.payment.status !== 'paid' && order.payment.authority !== authority)) {
    throw new HttpError(404, 'درخواست بازگشت پرداخت معتبر نیست', 'PAYMENT_CALLBACK_INVALID');
  }

  const outcome = order.payment.status;
  if (outcome !== 'paid') await verifyZarinpalPayment(order);

  const resultUrl = new URL('payment-result', config.frontendUrl.endsWith('/') ? config.frontendUrl : `${config.frontendUrl}/`);
  resultUrl.searchParams.set('orderId', orderId);
  resultUrl.hash = new URLSearchParams({ token }).toString();
  res.redirect(303, resultUrl.toString());
});

register('get', '/payments/zarinpal/status', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.set('Referrer-Policy', 'no-referrer');
  const orderId = String(req.query.orderId || '');
  const token = String(req.query.token || '');
  const order = (await readJson('orders.json')).find(item => item.id === orderId);
  if (!order || !matchesPaymentToken(order, token)) {
    throw new HttpError(404, 'وضعیت پرداخت پیدا نشد', 'NOT_FOUND');
  }
  ok(res, {
    id: order.id,
    number: order.number,
    total: order.total,
    status: order.status,
    paymentStatus: order.payment.status
  });
});

register('post', '/payments/zarinpal/verify', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const orderId = requireText(req.body?.orderId, 'شناسه سفارش', 100);
  const token = requireText(req.body?.token, 'شناسه پیگیری پرداخت', 64);
  const order = (await readJson('orders.json')).find(item => item.id === orderId);
  if (!order || !matchesPaymentToken(order, token)) {
    throw new HttpError(404, 'وضعیت پرداخت پیدا نشد', 'NOT_FOUND');
  }
  if (order.payment.status === 'pending') await verifyZarinpalPayment(order);
  const latestOrder = (await readJson('orders.json')).find(item => item.id === orderId);
  ok(res, {
    id: latestOrder.id,
    number: latestOrder.number,
    total: latestOrder.total,
    status: latestOrder.status,
    paymentStatus: latestOrder.payment.status
  });
});

register('post', '/orders/track/:id', async (req, res) => {
  const phone = requirePhone(req.body?.phone);
  const orders = await readJson('orders.json');
  const order = orders.find(item =>
    (item.id === req.params.id || item.number === req.params.id) &&
    normalizePhone(item.customer?.mobile) === phone
  );
  if (!order) throw new HttpError(404, 'سفارش با این اطلاعات پیدا نشد', 'NOT_FOUND');
  ok(res, {
    id: order.id,
    number: order.number,
    items: order.items.map(({ productId, name, quantity }) => ({ productId, name, quantity })),
    total: order.total,
    status: order.status,
    timeline: order.timeline.map(({ status, date }) => ({ status, date }))
  });
});

register('post', '/quotes', optionalAuthenticate, async (req, res) => {
  const quote = {
    id: `QT-${randomUUID()}`,
    name: requireText(req.body?.name, 'نام و نام خانوادگی', 120),
    phone: requirePhone(req.body?.phone),
    organization: String(req.body?.organization || '').trim().slice(0, 180),
    city: String(req.body?.city || '').trim().slice(0, 80),
    notes: String(req.body?.notes || '').trim().slice(0, 3000),
    userId: req.user?.id || null,
    status: 'جدید',
    createdAt: new Date().toISOString()
  };
  transactJson(['quote-requests.json'], documents => ({
    result: true,
    documents: { 'quote-requests.json': [quote, ...documents['quote-requests.json']] }
  }));
  ok(res, { id: quote.id, status: quote.status }, 'درخواست استعلام ثبت شد');
});

register('get', '/account/orders', authenticate, async (req, res) => {
  const orders = await readJson('orders.json');
  ok(res, orders.filter(order => order.userId === req.user.id).map(order => ({
    id: order.id, number: order.number, total: order.total, status: order.status,
    createdAt: order.createdAt, items: order.items, timeline: order.timeline
  })));
});

register('get', '/account/quotes', authenticate, async (req, res) => {
  const quotes = await readJson('quote-requests.json');
  ok(res, quotes.filter(quote => quote.userId === req.user.id));
});

register('get', '/account/favorites', authenticate, async (req, res) => {
  const [favorites, products] = await Promise.all([readJson('favorites.json'), readJson(productName)]);
  const ids = new Set(favorites.filter(item => item.userId === req.user.id).map(item => item.productId));
  ok(res, products.filter(product => ids.has(product.id) && product.published).map(publicProduct));
});

register('post', '/account/favorites/:productId', authenticate, async (req, res) => {
  const result = transactJson(['favorites.json', productName], documents => {
    const product = documents[productName].find(item => item.id === req.params.productId && item.published);
    if (!product) throw new HttpError(404, 'محصول یافت نشد', 'NOT_FOUND');
    const favorites = documents['favorites.json'];
    const index = favorites.findIndex(item => item.userId === req.user.id && item.productId === product.id);
    if (index >= 0) favorites.splice(index, 1);
    else favorites.push({ id: `fav-${randomUUID()}`, userId: req.user.id, productId: product.id, createdAt: new Date().toISOString() });
    return { result: index < 0, documents: { 'favorites.json': favorites } };
  });
  ok(res, { saved: result });
});

register('get', '/account/lists', authenticate, async (req, res) => {
  const lists = await readJson('shopping-lists.json');
  ok(res, lists.filter(list => list.userId === req.user.id));
});

register('post', '/account/lists', authenticate, async (req, res) => {
  const list = {
    id: `list-${randomUUID()}`,
    userId: req.user.id,
    name: requireText(req.body?.name || 'لیست خرید', 'نام لیست', 120),
    items: [],
    createdAt: new Date().toISOString()
  };
  transactJson(['shopping-lists.json'], documents => ({
    result: true,
    documents: { 'shopping-lists.json': [list, ...documents['shopping-lists.json']] }
  }));
  ok(res, list, 'لیست خرید ایجاد شد');
});

register('delete', '/account/lists/:id', authenticate, async (req, res) => {
  const result = transactJson(['shopping-lists.json'], documents => {
    const lists = documents['shopping-lists.json'];
    const list = lists.find(item => item.id === req.params.id && item.userId === req.user.id);
    if (!list) throw new HttpError(404, 'لیست خرید پیدا نشد', 'NOT_FOUND');
    return {
      result: true,
      documents: { 'shopping-lists.json': lists.filter(item => item.id !== list.id) }
    };
  });
  ok(res, result);
});

register('get', '/admin/stats', authenticate, requireAdmin, async (req, res) => {
  const [orders, products, users, quotes, activityLogs] = await Promise.all([
    readJson('orders.json'), readJson(productName), readJson('users.json'), readJson('quote-requests.json'), readJson('activity-logs.json')
  ]);
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const month = now.toISOString().slice(0, 7);
  const paidOrders = orders.filter(order => order.payment?.status === 'paid');
  const sumSales = predicate => paidOrders.filter(predicate).reduce((sum, order) => sum + (order.total || 0), 0);
  const trendMonths = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now);
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() - (5 - index));
    const key = date.toISOString().slice(0, 7);
    return {
      key,
      label: date.toLocaleDateString('fa-IR', { month: 'short', timeZone: 'UTC' }),
      sales: sumSales(order => order.createdAt?.slice(0, 7) === key),
      logins: new Set(activityLogs.filter(log => log.action === 'login' && log.createdAt?.slice(0, 7) === key).map(log => log.userId)).size
    };
  });
  ok(res, {
    todayOrders: orders.filter(order => order.createdAt?.slice(0, 10) === today).length,
    todaySales: sumSales(order => order.createdAt?.slice(0, 10) === today),
    monthlySales: sumSales(order => order.createdAt?.slice(0, 7) === month),
    totalProducts: products.length,
    lowStock: products.filter(product => product.published && product.stockQuantity > 0 && product.stockQuantity < 10).length,
    outOfStock: products.filter(product => product.published && product.stockQuantity === 0).length,
    pendingOrders: orders.filter(order => !['تحویل شده', 'لغو شده'].includes(order.status)).length,
    pendingQuotes: quotes.filter(quote => quote.status === 'جدید').length,
    newCustomers: users.filter(user => user.role === 'customer' && user.createdAt?.slice(0, 10) === today).length,
    totalCustomers: users.filter(user => user.role === 'customer').length,
    monthlySalesTrend: trendMonths.map(month => month.sales),
    monthlyLoginTrend: trendMonths.map(month => month.logins),
    trendLabels: trendMonths.map(month => month.label)
  });
});

register('get', '/admin/orders', authenticate, requireAdmin, async (req, res) => {
  ok(res, (await readJson('orders.json')).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
});

register('put', '/admin/orders/:id/status', authenticate, requireAdmin, async (req, res) => {
  const order = transactJson(['orders.json', productName], documents => {
    const orders = documents['orders.json'];
    const current = orders.find(item => item.id === req.params.id);
    if (!current) throw new HttpError(404, 'سفارش یافت نشد', 'NOT_FOUND');
    const status = requireText(req.body?.status, 'وضعیت سفارش', 40);
    if (!orderStatuses.includes(status)) throw new HttpError(400, 'وضعیت انتخاب‌شده معتبر نیست', 'VALIDATION_ERROR');
    const transitions = {
      'در انتظار پرداخت': ['در حال پردازش', 'لغو شده'],
      'در حال پردازش': ['ارسال شده', 'لغو شده'],
      'ارسال شده': ['تحویل شده'],
      'تحویل شده': [],
      'لغو شده': []
    };
    if (current.status !== status && transitions[current.status] && !transitions[current.status].includes(status)) {
      throw new HttpError(409, 'تغییر وضعیت انتخاب‌شده مجاز نیست', 'INVALID_TRANSITION');
    }
    if (current.status !== status && !transitions[current.status] && !['در حال پردازش', 'ارسال شده', 'لغو شده'].includes(status)) {
      throw new HttpError(409, 'تغییر وضعیت انتخاب‌شده مجاز نیست', 'INVALID_TRANSITION');
    }
    if (status === 'لغو شده' && current.status !== status && current.payment?.status === 'paid') {
      throw new HttpError(409, 'لغو سفارش پرداخت‌شده تا زمان ثبت بازپرداخت مجاز نیست', 'REFUND_REQUIRED');
    }
    if (status === 'لغو شده' && current.status !== 'لغو شده' && current.stockReserved !== false) {
      for (const line of current.items) {
        const product = documents[productName].find(item => item.id === line.productId);
        if (product) {
          product.stockQuantity += line.quantity;
          product.stockStatus = 'available';
        }
      }
      current.stockReserved = false;
    }
    if (status === 'تحویل شده' && current.status !== 'تحویل شده' && !current.salesCounted) {
      for (const line of current.items) {
        const product = documents[productName].find(item => item.id === line.productId);
        if (product) product.purchaseCount = (Number(product.purchaseCount) || 0) + line.quantity;
      }
      current.salesCounted = true;
    }
    current.status = status;
    current.timeline.push({
      status,
      date: new Date().toISOString(),
      trackingCode: String(req.body?.trackingCode || '').trim().slice(0, 80)
    });
    return {
      result: current,
      documents: { 'orders.json': orders, [productName]: documents[productName] }
    };
  });
  ok(res, order, 'وضعیت سفارش به‌روزرسانی شد');
});

register('get', '/admin/products', authenticate, requireAdmin, async (req, res) => {
  const products = await readJson(productName);
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
  ok(res, { items: products.slice((page - 1) * limit, page * limit), pagination: { page, limit, total: products.length } });
});

router.post('/admin/uploads', authenticate, requireAdmin, (req, res, next) => {
  imageUpload.array('images', 5)(req, res, error => {
    if (error) return next(new HttpError(400, error.code === 'LIMIT_FILE_SIZE' ? 'حجم هر تصویر حداکثر ۳ مگابایت است' : 'حداکثر پنج تصویر مجاز است', 'VALIDATION_ERROR'));
    next();
  });
}, asyncHandler(async (req, res) => {
  if (!req.files?.length) throw new HttpError(400, 'حداقل یک تصویر انتخاب کنید', 'VALIDATION_ERROR');
  const saved = [];
  try {
    for (const file of req.files) {
      const signature = file.buffer.subarray(0, 12);
      let extension;
      if (signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff) extension = 'jpg';
      else if (signature.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) extension = 'png';
      else if (signature.subarray(0, 4).toString() === 'RIFF' && signature.subarray(8, 12).toString() === 'WEBP') extension = 'webp';
      else throw new HttpError(400, 'فرمت تصویر باید JPEG، PNG یا WebP باشد', 'VALIDATION_ERROR');
      const filename = `${randomUUID()}.${extension}`;
      await mkdir(uploadsDirectory, { recursive: true });
      await writeFile(path.join(uploadsDirectory, filename), file.buffer, { flag: 'wx' });
      saved.push({ filename, url: `/uploads/${filename}` });
    }
    ok(res, saved.map(image => image.url), 'تصاویر بارگذاری شدند');
  } catch (error) {
    await Promise.all(saved.map(image => unlink(path.join(uploadsDirectory, image.filename))));
    throw error;
  }
}));

register('post', '/admin/products', authenticate, requireAdmin, async (req, res) => {
  const product = transactJson([productName, 'categories.json', 'brands.json'], documents => {
    const value = productInput(req.body || {}, {}, documents['categories.json'], documents['brands.json']);
    if (documents[productName].some(item => item.sku === value.sku || item.slug === value.slug)) {
      throw new HttpError(409, 'کد یا نشانی این محصول قبلاً ثبت شده است', 'DUPLICATE');
    }
    return { result: value, documents: { [productName]: [value, ...documents[productName]] } };
  });
  ok(res, product, 'محصول ایجاد شد');
});

register('put', '/admin/products/:id', authenticate, requireAdmin, async (req, res) => {
  const product = transactJson([productName, 'categories.json', 'brands.json'], documents => {
    const products = documents[productName];
    const index = products.findIndex(item => item.id === req.params.id);
    if (index < 0) throw new HttpError(404, 'محصول یافت نشد', 'NOT_FOUND');
    const value = productInput(req.body || {}, products[index], documents['categories.json'], documents['brands.json']);
    if (products.some((item, itemIndex) => itemIndex !== index && (item.sku === value.sku || item.slug === value.slug))) {
      throw new HttpError(409, 'کد یا نشانی این محصول قبلاً ثبت شده است', 'DUPLICATE');
    }
    products[index] = value;
    return { result: value, documents: { [productName]: products } };
  });
  ok(res, product, 'محصول به‌روزرسانی شد');
});

register('delete', '/admin/products/:id', authenticate, requireAdmin, async (req, res) => {
  const product = transactJson([productName], documents => {
    const products = documents[productName];
    const item = products.find(product => product.id === req.params.id);
    if (!item) throw new HttpError(404, 'محصول یافت نشد', 'NOT_FOUND');
    item.published = false;
    item.updatedAt = new Date().toISOString();
    return { result: item, documents: { [productName]: products } };
  });
  ok(res, product, 'محصول از فروش خارج شد');
});

register('get', '/admin/categories', authenticate, requireAdmin, async (req, res) => ok(res, await readJson('categories.json')));
register('post', '/admin/categories', authenticate, requireAdmin, async (req, res) => {
  const category = transactJson(['categories.json'], documents => {
    const name = requireText(req.body?.name, 'نام دسته‌بندی', 120);
    const slug = requireText(req.body?.slug || `category-${randomUUID()}`, 'نشانی دسته‌بندی', 160);
    if (documents['categories.json'].some(item => item.slug === slug || item.name === name)) {
      throw new HttpError(409, 'نام یا نشانی دسته‌بندی تکراری است', 'DUPLICATE');
    }
    const value = {
      id: `cat-${randomUUID()}`, name, slug,
      shortName: String(req.body?.shortName || '').trim().slice(0, 80),
      description: String(req.body?.description || '').trim().slice(0, 500),
      parentId: null, sort: documents['categories.json'].length + 1,
      visible: booleanValue(req.body?.visible, true, 'وضعیت نمایش')
    };
    return { result: value, documents: { 'categories.json': [...documents['categories.json'], value] } };
  });
  ok(res, category, 'دسته‌بندی ایجاد شد');
});

register('put', '/admin/categories/:id', authenticate, requireAdmin, async (req, res) => {
  const category = transactJson(['categories.json', productName], documents => {
    const categories = documents['categories.json'];
    const index = categories.findIndex(item => item.id === req.params.id);
    if (index < 0) throw new HttpError(404, 'دسته‌بندی پیدا نشد', 'NOT_FOUND');
    const name = requireText(req.body?.name ?? categories[index].name, 'نام دسته‌بندی', 120);
    const slug = requireText(req.body?.slug ?? categories[index].slug, 'نشانی دسته‌بندی', 160);
    if (categories.some((item, itemIndex) => itemIndex !== index && (item.slug === slug || item.name === name))) {
      throw new HttpError(409, 'نام یا نشانی دسته‌بندی تکراری است', 'DUPLICATE');
    }
    categories[index] = {
      ...categories[index], name, slug,
      shortName: String(req.body?.shortName ?? categories[index].shortName ?? '').trim().slice(0, 80),
      description: String(req.body?.description ?? categories[index].description ?? '').trim().slice(0, 500),
      visible: booleanValue(req.body?.visible, categories[index].visible !== false, 'وضعیت نمایش')
    };
    for (const product of documents[productName]) {
      if (product.categoryId === categories[index].id) product.category = categories[index].name;
    }
    return { result: categories[index], documents: { 'categories.json': categories, [productName]: documents[productName] } };
  });
  ok(res, category, 'دسته‌بندی به‌روزرسانی شد');
});

register('delete', '/admin/categories/:id', authenticate, requireAdmin, async (req, res) => {
  const result = transactJson(['categories.json', productName], documents => {
    const category = documents['categories.json'].find(item => item.id === req.params.id);
    if (!category) throw new HttpError(404, 'دسته‌بندی پیدا نشد', 'NOT_FOUND');
    if (documents[productName].some(product => product.categoryId === category.id)) {
      throw new HttpError(409, 'ابتدا محصولات این دسته را جابه‌جا یا حذف کنید', 'CATEGORY_IN_USE');
    }
    return {
      result: true,
      documents: { 'categories.json': documents['categories.json'].filter(item => item.id !== category.id) }
    };
  });
  ok(res, result, 'دسته‌بندی حذف شد');
});

register('get', '/admin/brands', authenticate, requireAdmin, async (req, res) => ok(res, await readJson('brands.json')));
register('post', '/admin/brands', authenticate, requireAdmin, async (req, res) => {
  const brand = transactJson(['brands.json'], documents => {
    const name = requireText(req.body?.name, 'نام برند', 120);
    const slug = requireText(req.body?.slug, 'نشانی برند', 160);
    if (documents['brands.json'].some(item => item.slug === slug || item.name === name)) {
      throw new HttpError(409, 'نام یا نشانی برند تکراری است', 'DUPLICATE');
    }
    const value = {
      id: `brand-${randomUUID()}`, name, slug,
      country: String(req.body?.country || '').trim().slice(0, 80),
      logo: String(req.body?.logo || '').trim().slice(0, 1000),
      sort: documents['brands.json'].length + 1,
      visible: booleanValue(req.body?.visible, true, 'وضعیت نمایش')
    };
    return { result: value, documents: { 'brands.json': [...documents['brands.json'], value] } };
  });
  ok(res, brand, 'برند ایجاد شد');
});

register('put', '/admin/brands/:id', authenticate, requireAdmin, async (req, res) => {
  const brand = transactJson(['brands.json', productName], documents => {
    const brands = documents['brands.json'];
    const index = brands.findIndex(item => item.id === req.params.id);
    if (index < 0) throw new HttpError(404, 'برند پیدا نشد', 'NOT_FOUND');
    const name = requireText(req.body?.name ?? brands[index].name, 'نام برند', 120);
    const slug = requireText(req.body?.slug ?? brands[index].slug, 'نشانی برند', 160);
    if (brands.some((item, itemIndex) => itemIndex !== index && (item.slug === slug || item.name === name))) {
      throw new HttpError(409, 'نام یا نشانی برند تکراری است', 'DUPLICATE');
    }
    brands[index] = {
      ...brands[index], name, slug,
      country: String(req.body?.country ?? brands[index].country ?? '').trim().slice(0, 80),
      logo: String(req.body?.logo ?? brands[index].logo ?? '').trim().slice(0, 1000),
      visible: booleanValue(req.body?.visible, brands[index].visible !== false, 'وضعیت نمایش')
    };
    for (const product of documents[productName]) {
      if (product.brandId === brands[index].id) {
        product.brand = brands[index].name;
        product.manufacturer = brands[index].name;
      }
    }
    return { result: brands[index], documents: { 'brands.json': brands, [productName]: documents[productName] } };
  });
  ok(res, brand, 'برند به‌روزرسانی شد');
});

register('delete', '/admin/brands/:id', authenticate, requireAdmin, async (req, res) => {
  const brand = transactJson(['brands.json', productName], documents => {
    const item = documents['brands.json'].find(brand => brand.id === req.params.id);
    if (!item) throw new HttpError(404, 'برند پیدا نشد', 'NOT_FOUND');
    if (documents[productName].some(product => product.brandId === item.id && product.published)) {
      throw new HttpError(409, 'ابتدا محصولات فعال این برند را به برند دیگری منتقل کنید', 'BRAND_IN_USE');
    }
    item.visible = false;
    return { result: item, documents: { 'brands.json': documents['brands.json'] } };
  });
  ok(res, brand, 'برند از فهرست عمومی پنهان شد');
});

register('get', '/admin/quotes', authenticate, requireAdmin, async (req, res) => {
  ok(res, await readJson('quote-requests.json'));
});
register('put', '/admin/quotes/:id/status', authenticate, requireAdmin, async (req, res) => {
  const quote = transactJson(['quote-requests.json'], documents => {
    const quotes = documents['quote-requests.json'];
    const item = quotes.find(quote => quote.id === req.params.id);
    if (!item) throw new HttpError(404, 'درخواست استعلام پیدا نشد', 'NOT_FOUND');
    const status = requireText(req.body?.status, 'وضعیت درخواست', 40);
    if (!['جدید', 'در حال پیگیری', 'پاسخ داده شد', 'بسته شد'].includes(status)) {
      throw new HttpError(400, 'وضعیت انتخاب‌شده معتبر نیست', 'VALIDATION_ERROR');
    }
    item.status = status;
    item.updatedAt = new Date().toISOString();
    return { result: item, documents: { 'quote-requests.json': quotes } };
  });
  ok(res, quote, 'وضعیت استعلام به‌روزرسانی شد');
});

register('put', '/admin/settings', authenticate, requireAdmin, async (req, res) => {
  const settings = transactJson(['settings.json'], documents => {
    const current = documents['settings.json'][0] || { id: 'store' };
    const value = {
      ...current,
      name: requireText(req.body?.name ?? current.name, 'نام فروشگاه', 120),
      phone: String(req.body?.phone ?? current.phone ?? '').trim().slice(0, 40),
      address: String(req.body?.address ?? current.address ?? '').trim().slice(0, 500),
      currency: String(req.body?.currency ?? current.currency ?? 'تومان').slice(0, 20),
      shippingFee: requireNumber(req.body?.shippingFee ?? current.shippingFee ?? 150000, 'هزینه ارسال'),
      freeShippingThreshold: requireNumber(req.body?.freeShippingThreshold ?? current.freeShippingThreshold ?? 3000000, 'حد ارسال رایگان')
    };
    return { result: value, documents: { 'settings.json': [value] } };
  });
  ok(res, settings, 'تنظیمات ذخیره شد');
});

register('get', '/admin/users', authenticate, requireAdmin, async (req, res) => {
  const users = await readJson('users.json');
  ok(res, users.map(({ passwordHash, ...user }) => user));
});

register('put', '/admin/users/:id/active', authenticate, requireAdmin, async (req, res) => {
  const updated = transactJson(['users.json'], documents => {
    const users = documents['users.json'];
    const user = users.find(item => item.id === req.params.id);
    if (!user) throw new HttpError(404, 'کاربر پیدا نشد', 'NOT_FOUND');
    const active = req.body?.active;
    if (typeof active !== 'boolean') throw new HttpError(400, 'وضعیت حساب معتبر نیست', 'VALIDATION_ERROR');
    if (!active && user.id === req.user.id) throw new HttpError(409, 'نمی‌توانید حساب خودتان را غیرفعال کنید', 'INVALID_ACTION');
    if (!active && ['admin', 'super_admin'].includes(user.role)) {
      const activeAdmins = users.filter(item => item.active && ['admin', 'super_admin'].includes(item.role));
      if (activeAdmins.length <= 1) throw new HttpError(409, 'حداقل یک مدیر فعال باید باقی بماند', 'LAST_ADMIN');
    }
    user.active = active;
    user.updatedAt = new Date().toISOString();
    const { passwordHash, ...safeUser } = user;
    return { result: safeUser, documents: { 'users.json': users } };
  });
  ok(res, updated, 'وضعیت حساب به‌روزرسانی شد');
});

register('get', '/search/suggestions', async (req, res) => {
  const normalize = value => String(value || '').normalize('NFC')
    .replace(/[يى]/g, 'ی').replace(/[ك]/g, 'ک').replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit))).trim();
  const query = normalize(req.query.q).toLocaleLowerCase();
  if (!query) return ok(res, { products: [], categories: [], brands: [] });
  const [products, categories, brands] = await Promise.all([
    readJson(productName), readJson('categories.json'), readJson('brands.json')
  ]);
  ok(res, {
    products: products.filter(item => item.published && normalize(item.name).toLocaleLowerCase().includes(query))
      .slice(0, 5).map(({ id, name, slug, price, images, imageAlt }) => ({ id, name, slug, price, images, imageAlt })),
    categories: categories.filter(item => item.visible !== false && normalize(item.name).toLocaleLowerCase().includes(query)).slice(0, 3),
    brands: brands.filter(item => item.visible !== false && normalize(item.name).toLocaleLowerCase().includes(query)).slice(0, 3)
  });
});

export default router;
