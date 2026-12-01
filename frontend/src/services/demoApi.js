import { demoCustomer, demoLists, demoOrders, demoQuotes } from '../data/demoData';
import { catalogProducts, demoBrands, demoCategories } from '../data/demoCatalog';

const carts = new Map();
let favoriteIds = [];
let lists = [...demoLists];
const productOverrideKey = 'sina-demo-product-overrides';

function readProductOverrides(){
  try{
    const stored=localStorage.getItem(productOverrideKey);
    const overrides=stored?JSON.parse(stored):{};
    return overrides&&typeof overrides==='object'&&!Array.isArray(overrides)?overrides:{};
  }catch{return {}}
}

function getProducts(){
  const overrides=readProductOverrides();
  return catalogProducts.map(product=>({...product,...(overrides[product.id]||{})}));
}

const settings = {
  name: 'تجهیزات پزشکی سینا',
  phone: 'اطلاعات نمایشی',
  shippingFee: 0,
  freeShippingThreshold: 0
};

function failure(message, status = 400) {
  return Object.assign(new Error(message), { status, code: 'DEMO_ONLY' });
}

function normalizeParams(params = {}) {
  return Object.fromEntries(new URLSearchParams(params));
}

function getProduct(productId) {
  return getProducts().find(product =>
    product.id === productId || product.slug === productId
  ) || null;
}

function listProducts(params = {}) {
  const query = normalizeParams(params);
  let items = getProducts();
  if (query.category) items = items.filter(product =>
    product.categoryId === query.category || product.slug.startsWith(`${query.category}-`)
  );
  if (query.brand) items = items.filter(product =>
    product.brandId === query.brand || product.slug === query.brand
  );
  if (query.brands) {
    const selected = query.brands.split(',');
    items = items.filter(product => selected.includes(product.brandId));
  }
  if (query.search) {
    const search = query.search.toLocaleLowerCase();
    items = items.filter(product =>
      `${product.name} ${product.brand} ${product.sku}`.toLocaleLowerCase().includes(search)
    );
  }
  if (query.featured === 'true') items = items.filter(product => product.featured);
  if (query.bestSeller === 'true') items = items.filter(product => product.bestSeller || Number(product.purchaseCount) > 0);
  if (query.onSale === 'true') items = items.filter(product => product.onSale);
  if (query.newArrival === 'true') items = items.filter(product => product.newArrival);
  if (query.hasWarranty === 'true') items = items.filter(product => String(product.warranty||'').trim() && !/ثبت نشده|نامشخص/i.test(product.warranty));
  if (query.minRating) items = items.filter(product => Number(product.rating||0) >= Number(query.minRating));
  if (query.inStock === 'true') items = items.filter(product => product.stockQuantity > 0);
  if (query.minPrice) items = items.filter(product => product.price >= Number(query.minPrice));
  if (query.maxPrice) items = items.filter(product => product.price <= Number(query.maxPrice));

  const sorters = {
    popular: (a, b) => Number(b.purchaseCount||0) - Number(a.purchaseCount||0) || a.price - b.price,
    bestSeller: (a, b) => Number(b.purchaseCount||0) - Number(a.purchaseCount||0),
    newest: (a, b) => b.id.localeCompare(a.id),
    priceAsc: (a, b) => Number(a.price) - Number(b.price) || a.id.localeCompare(b.id),
    priceDesc: (a, b) => Number(b.price) - Number(a.price) || a.id.localeCompare(b.id),
    highestDiscount: (a, b) => b.discountPercentage - a.discountPercentage,
    highestRated: (a, b) => Number(b.rating||0) - Number(a.rating||0)
  };
  items.sort(sorters[query.sort] || sorters.popular);

  const total = items.length;
  const limit = Math.max(1, Math.min(Number(query.limit) || 12, 48));
  const pages = Math.max(1, Math.ceil(total / limit));
  const page = Math.max(1, Math.min(Number(query.page) || 1, pages));
  return { items: items.slice((page - 1) * limit, page * limit), pagination: { page, limit, total, pages } };
}

function getCart(id) {
  return carts.get(id) || { id, items: [] };
}

function saveCart(id, items) {
  const cart = {
    id,
    items: items.map(item => {
      const product = getProduct(item.productId);
      return {
        productId: item.productId,
        quantity: item.quantity,
        product,
        name: product?.name || item.name || 'محصول نمایشی',
        price: product?.price || item.price || 0
      };
    }).filter(item => item.product)
  };
  carts.set(id, cart);
  return cart;
}

export const demoApi = {
  products: async params => listProducts(params),
  product: async id => {
    const product = getProduct(id);
    if (!product) throw failure('محصول نمایشی پیدا نشد', 404);
    return product;
  },
  compareProducts: async ids => ids.map(getProduct).filter(Boolean),
  categories: async () => demoCategories,
  brands: async () => demoBrands,
  banners: async () => [],
  settings: async () => ({ ...settings }),
  suggestions: async query => {
    const search = String(query || '').toLocaleLowerCase();
    return {
      products: getProducts().filter(product => product.name.toLocaleLowerCase().includes(search)).slice(0, 5),
      categories: demoCategories.filter(category => category.name.toLocaleLowerCase().includes(search)).slice(0, 3),
      brands: demoBrands.filter(brand => brand.name.toLocaleLowerCase().includes(search)).slice(0, 3)
    };
  },
  login: async () => { throw failure('برای ورود، از دکمه‌های ورود آزمایشی استفاده کنید.'); },
  register: async () => { throw failure('ثبت‌نام در نسخهٔ نمایشی غیرفعال است.'); },
  me: async () => { throw failure('نشست سرور در نسخهٔ نمایشی استفاده نمی‌شود.', 401); },
  logout: async () => ({ success: true }),
  updateProfile: async profile => ({ user: { ...demoCustomer, ...profile } }),
  cart: async id => getCart(id),
  saveCart: async (id, items) => saveCart(id, items),
  checkout: async () => { throw failure('ثبت سفارش واقعی در نسخهٔ نمایشی غیرفعال است.'); },
  track: async () => { throw failure('پیگیری سفارش واقعی در نسخهٔ نمایشی غیرفعال است.'); },
  quote: async () => ({ demo: true }),
  accountOrders: async () => demoOrders,
  accountQuotes: async () => demoQuotes,
  favorites: async () => catalogProducts.filter(product => favoriteIds.includes(product.id)),
  toggleFavorite: async id => {
    const saved = !favoriteIds.includes(id);
    favoriteIds = saved ? [...favoriteIds, id] : favoriteIds.filter(item => item !== id);
    return { saved };
  },
  shoppingLists: async () => lists,
  createShoppingList: async name => {
    const list = { id: `demo-list-${Date.now()}`, name, items: [] };
    lists = [...lists, list];
    return list;
  },
  deleteShoppingList: async id => { lists = lists.filter(list => list.id !== id); return { success: true }; },
  adminStats: async () => ({
    todayOrders: 2, todaySales: 0, monthlySales: 0, totalProducts: catalogProducts.length,
    lowStock: 1, pendingOrders: 1, pendingQuotes: 1, totalCustomers: 0
  }),
  adminOrders: async () => [],
  updateOrderStatus: async () => ({ success: true }),
  adminProducts: async () => ({ items: getProducts(), pagination: { page: 1, limit: 48, total: catalogProducts.length, pages: 1 } }),
  createProduct: async () => { throw failure('مدیریت محصولات در نسخهٔ نمایشی فقط‌خواندنی است.'); },
  updateProduct: async (id, body) => {
    const product=getProduct(id);
    if(!product)throw failure('محصول نمایشی پیدا نشد',404);
    const allowed=['featured','onSale'];
    const changes=Object.fromEntries(allowed.filter(key=>typeof body?.[key]==='boolean').map(key=>[key,body[key]]));
    const overrides={...readProductOverrides(),[product.id]:{...(readProductOverrides()[product.id]||{}),...changes}};
    try{localStorage.setItem(productOverrideKey,JSON.stringify(overrides))}
    catch{throw failure('ذخیره تنظیم نمایشی در این مرورگر ممکن نشد')}
    return {...product,...changes};
  },
  deleteProduct: async () => { throw failure('مدیریت محصولات در نسخهٔ نمایشی فقط‌خواندنی است.'); },
  adminCategories: async () => demoCategories,
  createCategory: async () => { throw failure('مدیریت دسته‌ها در نسخهٔ نمایشی فقط‌خواندنی است.'); },
  updateCategory: async () => { throw failure('مدیریت دسته‌ها در نسخهٔ نمایشی فقط‌خواندنی است.'); },
  deleteCategory: async () => { throw failure('مدیریت دسته‌ها در نسخهٔ نمایشی فقط‌خواندنی است.'); },
  adminBrands: async () => demoBrands,
  createBrand: async () => { throw failure('مدیریت برندها در نسخهٔ نمایشی فقط‌خواندنی است.'); },
  updateBrand: async () => { throw failure('مدیریت برندها در نسخهٔ نمایشی فقط‌خواندنی است.'); },
  deleteBrand: async () => { throw failure('مدیریت برندها در نسخهٔ نمایشی فقط‌خواندنی است.'); },
  adminQuotes: async () => demoQuotes,
  updateQuoteStatus: async () => ({ success: true }),
  updateSettings: async () => { throw failure('تنظیمات در نسخهٔ نمایشی فقط‌خواندنی است.'); },
  adminUsers: async () => [],
  updateUserActive: async () => { throw failure('مدیریت کاربران در نسخهٔ نمایشی فقط‌خواندنی است.'); }
};
