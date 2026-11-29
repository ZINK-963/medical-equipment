const createdAt = '2026-01-15T09:00:00.000Z';

export const demoProducts = [
  {
    id: 'demo-prd-1',
    sku: 'DEMO-001',
    slug: 'demo-digital-monitor',
    name: 'فشارسنج دیجیتال (نمونه نمایشی)',
    categoryId: 'home',
    category: 'تجهیزات پزشکی خانگی',
    brand: 'برند نمایشی',
    price: 1250000,
    originalPrice: 1450000,
    stockQuantity: 14,
    minimumOrderQuantity: 1,
    maximumOrderQuantity: 20,
    images: [],
    specifications: { نمایشگر: 'نمونه', کاربرد: 'اطلاعات غیرواقعی برای نمایش رابط' },
    warranty: 'اطلاعات گارانتی نمایشی',
    demoData: true,
    featured: true,
    createdAt
  },
  {
    id: 'demo-prd-2',
    sku: 'DEMO-002',
    slug: 'demo-oximeter',
    name: 'اکسیژن‌سنج انگشتی (نمونه نمایشی)',
    categoryId: 'diagnostic',
    category: 'تجهیزات تشخیصی',
    brand: 'برند نمایشی',
    price: 890000,
    originalPrice: 890000,
    stockQuantity: 8,
    minimumOrderQuantity: 1,
    maximumOrderQuantity: 10,
    images: [],
    specifications: { نمایشگر: 'نمونه', کاربرد: 'اطلاعات غیرواقعی برای نمایش رابط' },
    warranty: 'اطلاعات گارانتی نمایشی',
    demoData: true,
    createdAt
  },
  {
    id: 'demo-prd-3',
    sku: 'DEMO-003',
    slug: 'demo-first-aid-kit',
    name: 'کیف کمک‌های اولیه (نمونه نمایشی)',
    categoryId: 'first-aid',
    category: 'کمک‌های اولیه',
    brand: 'برند نمایشی',
    price: 640000,
    originalPrice: 720000,
    stockQuantity: 22,
    minimumOrderQuantity: 1,
    maximumOrderQuantity: 30,
    images: [],
    specifications: { محتویات: 'نمونه', کاربرد: 'اطلاعات غیرواقعی برای نمایش رابط' },
    warranty: 'اطلاعات گارانتی نمایشی',
    demoData: true,
    createdAt
  },
  {
    id: 'demo-prd-4',
    sku: 'DEMO-004',
    slug: 'demo-lab-microscope',
    name: 'میکروسکوپ آزمایشگاهی (نمونه نمایشی)',
    categoryId: 'lab',
    category: 'تجهیزات آزمایشگاهی',
    brand: 'برند نمایشی',
    price: 4750000,
    originalPrice: 4750000,
    stockQuantity: 3,
    minimumOrderQuantity: 1,
    maximumOrderQuantity: 5,
    images: [],
    specifications: { بزرگ‌نمایی: 'نمونه', کاربرد: 'اطلاعات غیرواقعی برای نمایش رابط' },
    warranty: 'اطلاعات گارانتی نمایشی',
    demoData: true,
    createdAt
  }
];

export const demoCustomer = {
  id: 'demo-customer',
  name: 'کاربر نمایشی',
  phone: '09000000000',
  role: 'demo_customer',
  profile: {
    province: 'تهران',
    city: 'تهران',
    postalCode: '0000000000',
    address: 'نشانی ساختگی؛ حساب نمایشی'
  }
};

export const demoAdmin = {
  id: 'demo-admin',
  name: 'مدیر نمایشی',
  phone: '09000000001',
  role: 'demo_admin',
  profile: {}
};

export const demoOrders = [
  {
    id: 'demo-order-1',
    number: 'DEMO-2026-001',
    total: 1250000,
    status: 'در حال پردازش (نمونه)',
    createdAt,
    items: [{ productId: demoProducts[0].id, name: demoProducts[0].name, quantity: 1 }]
  },
  {
    id: 'demo-order-2',
    number: 'DEMO-2026-002',
    total: 640000,
    status: 'تحویل شده (نمونه)',
    createdAt,
    items: [{ productId: demoProducts[2].id, name: demoProducts[2].name, quantity: 1 }]
  }
];

export const demoQuotes = [
  {
    id: 'demo-quote-1',
    status: 'در حال پیگیری (نمونه)',
    notes: 'درخواست ساختگی برای نمایش پنل',
    createdAt
  }
];

export const demoLists = [
  { id: 'demo-list-1', name: 'فهرست نمونه', items: [{ productId: demoProducts[0].id }] }
];
