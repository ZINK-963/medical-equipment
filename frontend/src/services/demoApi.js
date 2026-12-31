import { demoCustomer, demoLists, demoOrders, demoQuotes } from '../data/demoData.js';
import { catalogProducts, demoBrands, demoCategories } from '../data/demoCatalog.js';

const carts = new Map();
let favoriteIds = [];
let lists = [...demoLists];
const productOverrideKey = 'sina-demo-product-overrides';
const customProductsKey = 'sina-demo-admin-products';
const demoSettingsKey = 'sina-demo-store-settings';
let demoOrderState = [...demoOrders];
const demoProductsByPopularity = catalogProducts
  .filter(product=>product.published!==false)
  .slice()
  .sort((a,b)=>(Number(b.purchaseCount)||0)-(Number(a.purchaseCount)||0)||String(a.id).localeCompare(String(b.id)));
const defaultAmazingOfferCount = Math.ceil(demoProductsByPopularity.length*0.1);
const defaultAmazingOfferProductIds = Array.from({length:defaultAmazingOfferCount},(_,index)=>
  demoProductsByPopularity[Math.floor((index+0.5)*demoProductsByPopularity.length/defaultAmazingOfferCount)]?.id
).filter(Boolean);

function readCustomProducts(){
  try{
    const stored=localStorage.getItem(customProductsKey);
    const products=stored?JSON.parse(stored):[];
    if(!Array.isArray(products))throw new Error('فهرست محصولات نمایشی معتبر نیست');
    return products;
  }catch(error){throw failure(`خواندن محصولات ذخیره‌شده ممکن نشد: ${error.message}`)}
}

function saveCustomProducts(products){
  try{localStorage.setItem(customProductsKey,JSON.stringify(products))}
  catch{throw failure('ذخیره محصول در مرورگر ممکن نشد؛ فضای ذخیره‌سازی را بررسی کنید')}
}

function readProductOverrides(){
  try{
    const stored=localStorage.getItem(productOverrideKey);
    const overrides=stored?JSON.parse(stored):{};
    return overrides&&typeof overrides==='object'&&!Array.isArray(overrides)?overrides:{};
  }catch{return {}}
}

function getProducts(){
  const overrides=readProductOverrides();
  return [...catalogProducts.map(product=>({...product,...(overrides[product.id]||{})})),...readCustomProducts()];
}

const settings = {
  name: 'تجهیزات پزشکی سینا',
  phone: 'اطلاعات نمایشی',
  shippingFee: 0,
  freeShippingThreshold: 0,
  amazingOfferProductIds: defaultAmazingOfferProductIds
};

function getSettings(){
  try{
    const stored=localStorage.getItem(demoSettingsKey);
    const values=stored?JSON.parse(stored):{};
    if(!values||typeof values!=='object'||Array.isArray(values))throw new Error('تنظیمات ذخیره‌شده معتبر نیست');
    return {...settings,...values};
  }catch(error){throw failure(`خواندن تنظیمات فروشگاه ممکن نشد: ${error.message}`)}
}

function saveSettings(values){
  try{localStorage.setItem(demoSettingsKey,JSON.stringify(values))}
  catch{throw failure('ذخیره تنظیمات در مرورگر ممکن نشد؛ فضای ذخیره‌سازی را بررسی کنید')}
}

function setAmazingOfferProduct(productId,selected){
  const current=getSettings(),ids=new Set(current.amazingOfferProductIds||[]);
  if(selected)ids.add(productId);else ids.delete(productId);
  saveSettings({...current,amazingOfferProductIds:[...ids]});
}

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
  let items = getProducts().filter(product=>product.published!==false);
  if (query.ids) {
    const ids = new Set(query.ids.split(',').map(value=>value.trim()).filter(Boolean));
    items = items.filter(product=>ids.has(product.id));
  }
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
  if (query.bestSeller === 'true') items = items.filter(product => product.bestSeller);
  if (query.onSale === 'true') items = items.filter(product => product.onSale);
  if (query.newArrival === 'true') items = items.filter(product => product.newArrival);
  if (query.minRating) items = items.filter(product => Number(product.rating||0) >= Number(query.minRating));
  if (query.inStock === 'true') items = items.filter(product => product.stockQuantity > 0);
  const minPrice=Number(query.minPrice);
  if(String(query.minPrice??'').trim()&&Number.isFinite(minPrice))items=items.filter(product=>Number(product.price)>=minPrice);
  const maxPrice=Number(query.maxPrice);
  if(String(query.maxPrice??'').trim()&&Number.isFinite(maxPrice))items=items.filter(product=>Number(product.price)<=maxPrice);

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
  const amazingOfferProductIds = new Set(getSettings().amazingOfferProductIds || []);
  return {
    items: items.slice((page - 1) * limit, page * limit).map(product=>({
      ...product,
      isAmazingOffer:amazingOfferProductIds.has(product.id)
    })),
    pagination: { page, limit, total, pages }
  };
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
    return {...product,isAmazingOffer:(getSettings().amazingOfferProductIds||[]).includes(product.id)};
  },
  compareProducts: async ids => ids.map(getProduct).filter(Boolean),
  categories: async () => demoCategories,
  brands: async () => demoBrands,
  banners: async () => [],
  settings: async () => getSettings(),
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
  accountOrders: async () => demoOrderState,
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
    todayOrders: 2, todaySales: 0, monthlySales: 0, totalProducts: getProducts().length,
    lowStock: 1, pendingOrders: 1, pendingQuotes: 1, totalCustomers: 1,
    monthlySalesTrend:[4200000,5100000,3900000,6800000,7200000,6100000],
    monthlyLoginTrend:[18,24,21,32,28,37],
    trendLabels:['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور']
  }),
  adminOrders: async () => demoOrderState,
  updateOrderStatus: async (id,status) => {
    demoOrderState=demoOrderState.map(order=>order.id===id?{...order,status}:order);
    return demoOrderState.find(order=>order.id===id)||null;
  },
  adminProducts: async params => {
    const query=normalizeParams(params);
    const items=getProducts();
    if(!params)return {items,pagination:{page:1,limit:48,total:items.length,pages:Math.max(1,Math.ceil(items.length/48))}};
    const limit=Math.max(1,Number(query.limit)||48),page=Math.max(1,Number(query.page)||1);
    return {items:items.slice((page-1)*limit,page*limit),pagination:{page,limit,total:items.length,pages:Math.max(1,Math.ceil(items.length/limit))}};
  },
  createProduct: async body => {
    if(!body?.name||!body?.sku||!body?.slug||!Number.isFinite(Number(body.price)))throw failure('نام، کد، نشانی و قیمت معتبر برای محصول الزامی است');
    if((body.images||[]).length>5)throw failure('حداکثر پنج تصویر برای هر محصول مجاز است');
    const products=readCustomProducts();
    if([...getProducts()].some(product=>product.sku===body.sku||product.slug===body.slug))throw failure('کد یا نشانی این محصول قبلاً ثبت شده است',409);
    const price=Number(body.price),originalPrice=Number(body.originalPrice||body.price);
    if(originalPrice<price)throw failure('قیمت اصلی نمی‌تواند کمتر از قیمت فروش باشد');
    const product={...body,id:`demo-product-${Date.now()}`,price,originalPrice,discountPercentage:originalPrice>price?Math.round((1-price/originalPrice)*100):0,stockQuantity:Number(body.stockQuantity||0),images:body.images||[],adminManagedImages:true,published:body.published!==false,demoData:true,createdAt:new Date().toISOString()};
    saveCustomProducts([product,...products]);
    setAmazingOfferProduct(product.id,Boolean(body.isAmazingOffer));
    return product;
  },
  updateProduct: async (id, body) => {
    const product=getProduct(id);
    if(!product)throw failure('محصول نمایشی پیدا نشد',404);
    if((body.images||product.images||[]).length>5)throw failure('حداکثر پنج تصویر برای هر محصول مجاز است');
    const price=Number(body.price??product.price),originalPrice=Number(body.originalPrice??product.originalPrice??body.price??product.price);
    if(!Number.isFinite(price)||!Number.isFinite(originalPrice))throw failure('قیمت محصول معتبر نیست');
    if(originalPrice<price)throw failure('قیمت اصلی نمی‌تواند کمتر از قیمت فروش باشد');
    const changes={...body,price,originalPrice,discountPercentage:originalPrice>price?Math.round((1-price/originalPrice)*100):0,stockQuantity:Number(body.stockQuantity??product.stockQuantity)};
    if(readCustomProducts().some(item=>item.id===id)){
      saveCustomProducts(readCustomProducts().map(item=>item.id===id?{...item,...changes}:item));
      if(body.isAmazingOffer!==undefined)setAmazingOfferProduct(id,Boolean(body.isAmazingOffer));
      return {...product,...changes};
    }
    const currentOverrides=readProductOverrides();
    const overrides={...currentOverrides,[product.id]:{...(currentOverrides[product.id]||{}),...changes}};
    try{localStorage.setItem(productOverrideKey,JSON.stringify(overrides))}
    catch{throw failure('ذخیره تنظیم نمایشی در این مرورگر ممکن نشد')}
    if(body.isAmazingOffer!==undefined)setAmazingOfferProduct(id,Boolean(body.isAmazingOffer));
    return {...product,...changes};
  },
  deleteProduct: async id => {
    const product=getProduct(id);
    if(!product)throw failure('محصول نمایشی پیدا نشد',404);
    if(readCustomProducts().some(item=>item.id===id)){
      saveCustomProducts(readCustomProducts().filter(item=>item.id!==id));
      return {...product,published:false};
    }
    return demoApi.updateProduct(id,{published:false});
  },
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
  updateSettings: async body => {
    if(!Array.isArray(body?.amazingOfferProductIds)||body.amazingOfferProductIds.some(id=>typeof id!=='string'||!id.trim()))throw failure('فهرست محصولات پیشنهاد شگفت‌انگیز معتبر نیست');
    const updated={...getSettings(),...body,amazingOfferProductIds:[...new Set(body.amazingOfferProductIds.map(id=>id.trim()))]};
    saveSettings(updated);
    return updated;
  },
  adminUsers: async () => [
    {...demoCustomer,active:true,createdAt:new Date().toISOString()},
    {id:demoAdmin.id,name:demoAdmin.name,phone:demoAdmin.phone,role:demoAdmin.role,active:true,createdAt:new Date().toISOString()}
  ],
  updateUserActive: async () => { throw failure('مدیریت کاربران در نسخهٔ نمایشی فقط‌خواندنی است.'); }
};
