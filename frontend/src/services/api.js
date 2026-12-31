import { demoApi } from './demoApi';

const API = '/api';

async function request(path, options = {}) {
  const response = await fetch(API + path, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error('پاسخ سرور قابل خواندن نیست');
  }
  if (!response.ok || body.success === false) {
    const error = new Error(body.message || 'خطا در ارتباط با سرور');
    error.status = response.status;
    error.code = body.code;
    throw error;
  }
  return body.data;
}

const json = (method, body) => ({ method, body: JSON.stringify(body) });

const remoteApi = {
  products: (params = {}) => request('/products?' + new URLSearchParams(params)),
  product: id => request('/products/' + encodeURIComponent(id)),
  compareProducts: ids => request('/products/compare?ids=' + encodeURIComponent(ids.join(','))),
  categories: () => request('/categories'),
  brands: () => request('/brands'),
  banners: () => request('/banners'),
  settings: () => request('/settings'),
  suggestions: q => request('/search/suggestions?q=' + encodeURIComponent(q)),
  login: body => request('/auth/login', json('POST', body)),
  register: body => request('/auth/register', json('POST', body)),
  me: () => request('/auth/me'),
  logout: () => request('/auth/logout', json('POST', {})),
  updateProfile: body => request('/account/profile', json('PUT', body)),
  cart: id => request('/cart/' + encodeURIComponent(id)),
  saveCart: (id, items) => request('/cart/' + encodeURIComponent(id), json('PUT', {
    items: items.map(({ productId, quantity }) => ({ productId, quantity }))
  })),
  checkout: body => request('/checkout', json('POST', body)),
  zarinpalPaymentStatus: (orderId, token) => request(
    '/payments/zarinpal/status?' + new URLSearchParams({ orderId, token })
  ),
  retryZarinpalPayment: (orderId, token) => request(
    '/payments/zarinpal/verify',
    json('POST', { orderId, token })
  ),
  track: (id, phone) => request('/orders/track/' + encodeURIComponent(id), json('POST', { phone })),
  quote: body => request('/quotes', json('POST', body)),
  accountOrders: () => request('/account/orders'),
  accountQuotes: () => request('/account/quotes'),
  favorites: () => request('/account/favorites'),
  toggleFavorite: id => request('/account/favorites/' + encodeURIComponent(id), json('POST', {})),
  shoppingLists: () => request('/account/lists'),
  createShoppingList: name => request('/account/lists', json('POST', { name })),
  deleteShoppingList: id => request('/account/lists/' + encodeURIComponent(id), { method: 'DELETE' }),
  adminStats: () => request('/admin/stats'),
  adminOrders: () => request('/admin/orders'),
  updateOrderStatus: (id, status, trackingCode = '') => request(
    '/admin/orders/' + encodeURIComponent(id) + '/status',
    json('PUT', { status, trackingCode })
  ),
  adminProducts: (params = {}) => request('/admin/products?' + new URLSearchParams(params)),
  uploadProductImages: async files => {
    const formData=new FormData();
    files.forEach(file=>formData.append('images',file));
    const response=await fetch(API+'/admin/uploads',{method:'POST',credentials:'include',body:formData});
    let body;
    try{body=await response.json()}catch{throw new Error('پاسخ بارگذاری تصویر قابل خواندن نیست')}
    if(!response.ok||body.success===false)throw new Error(body.message||'بارگذاری تصویر ناموفق بود');
    return body.data;
  },
  createProduct: body => request('/admin/products', json('POST', body)),
  updateProduct: (id, body) => request('/admin/products/' + encodeURIComponent(id), json('PUT', body)),
  deleteProduct: id => request('/admin/products/' + encodeURIComponent(id), { method: 'DELETE' }),
  adminCategories: () => request('/admin/categories'),
  createCategory: body => request('/admin/categories', json('POST', body)),
  updateCategory: (id, body) => request('/admin/categories/' + encodeURIComponent(id), json('PUT', body)),
  deleteCategory: id => request('/admin/categories/' + encodeURIComponent(id), { method: 'DELETE' }),
  adminBrands: () => request('/admin/brands'),
  createBrand: body => request('/admin/brands', json('POST', body)),
  updateBrand: (id, body) => request('/admin/brands/' + encodeURIComponent(id), json('PUT', body)),
  deleteBrand: id => request('/admin/brands/' + encodeURIComponent(id), { method: 'DELETE' }),
  adminQuotes: () => request('/admin/quotes'),
  updateQuoteStatus: (id, status) => request(
    '/admin/quotes/' + encodeURIComponent(id) + '/status',
    json('PUT', { status })
  ),
  updateSettings: body => request('/admin/settings', json('PUT', body)),
  adminUsers: () => request('/admin/users'),
  updateUserActive: (id, active) => request('/admin/users/' + encodeURIComponent(id) + '/active', json('PUT', { active }))
};

export const isDemoFrontend = import.meta.env.VITE_ENABLE_BACKEND_API !== 'true';
export const api = isDemoFrontend ? demoApi : remoteApi;
