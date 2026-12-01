import productImagePaths from './productImagePaths.json';

const categorySource = [
  ['home', 'تجهیزات پزشکی خانگی', 'خانه و مراقبت'],
  ['diagnostic', 'تجهیزات تشخیصی', 'تشخیص و معاینه'],
  ['consumable', 'لوازم پزشکی عمومی', 'مصرفی پزشکی'],
  ['rehab', 'تجهیزات درمانی', 'درمان و توانبخشی'],
  ['elderly', 'تجهیزات سالمندان', 'مراقبت سالمندان'],
  ['hospital', 'تجهیزات بیمارستانی', 'بخش بیمارستان'],
  ['lab', 'تجهیزات آزمایشگاهی', 'آزمایشگاه'],
  ['dental', 'تجهیزات دندانپزشکی', 'دندانپزشکی'],
  ['mother', 'مادر و کودک', 'مراقبت کودک'],
  ['first-aid', 'کمک‌های اولیه', 'اورژانس'],
  ['medicine', 'دارو و مکمل‌ها', 'مکمل‌های نمایشی']
];

export const demoCategories = categorySource.map(([id, name, shortName], index) => ({
  id, name, slug: id, shortName, description: `${name}؛ محتوای آزمایشی سایت`, sort: index + 1, visible: true
}));

export const demoBrands = [
  ['omron', 'Omron', 'ژاپن'],
  ['microlife', 'Microlife', 'سوئیس'],
  ['beurer', 'Beurer', 'آلمان'],
  ['yuwell', 'Yuwell', 'چین'],
  ['rossmax', 'Rossmax', 'تایوان'],
  ['littmann', '3M Littmann', 'ایالات متحده'],
  ['braun', 'Braun', 'آلمان'],
  ['philips', 'Philips', 'هلند']
].map(([id, name, country], index) => ({
  id,
  name,
  slug: id,
  country,
  visible: true,
  sort: index + 1
}));

const productNames = [
  ['فشارسنج دیجیتال بازویی', 'تجهیزات پزشکی خانگی'],
  ['تب‌سنج مادون قرمز', 'تجهیزات پزشکی خانگی'],
  ['پالس اکسیمتر انگشتی', 'تجهیزات پزشکی خانگی'],
  ['دستگاه تست قند خون', 'تجهیزات پزشکی خانگی'],
  ['نبولایزر خانگی', 'تجهیزات پزشکی خانگی'],
  ['ترازو دیجیتال', 'تجهیزات پزشکی خانگی'],
  ['اکسیژن‌ساز خانگی', 'تجهیزات پزشکی خانگی'],
  ['دستگاه بخور اولتراسونیک', 'تجهیزات پزشکی خانگی'],
  ['گوشی پزشکی دوطرفه', 'تجهیزات تشخیصی'],
  ['اتوسکوپ معاینه', 'تجهیزات تشخیصی'],
  ['چراغ معاینه LED', 'تجهیزات تشخیصی'],
  ['چکش معاینه پزشکی', 'تجهیزات تشخیصی'],
  ['دستکش معاینه', 'لوازم پزشکی عمومی'],
  ['ماسک پزشکی', 'لوازم پزشکی عمومی'],
  ['سرنگ یک‌بارمصرف', 'لوازم پزشکی عمومی'],
  ['گاز استریل', 'لوازم پزشکی عمومی'],
  ['پانسمان پزشکی', 'لوازم پزشکی عمومی'],
  ['باند کشی', 'لوازم پزشکی عمومی'],
  ['زانوبند طبی', 'تجهیزات درمانی'],
  ['کمربند طبی', 'تجهیزات درمانی'],
  ['گردنبند طبی', 'تجهیزات درمانی'],
  ['جوراب طبی', 'تجهیزات درمانی'],
  ['ویلچر تاشو', 'تجهیزات سالمندان'],
  ['واکر سالمندی', 'تجهیزات سالمندان'],
  ['عصای چهارپایه', 'تجهیزات سالمندان'],
  ['تخت مراقبت خانگی', 'تجهیزات سالمندان'],
  ['صندلی حمام', 'تجهیزات سالمندان'],
  ['تشک مراقبتی', 'تجهیزات سالمندان'],
  ['تخت بیمارستانی', 'تجهیزات بیمارستانی'],
  ['ترالی بیمارستانی', 'تجهیزات بیمارستانی'],
  ['مانیتور علائم حیاتی', 'تجهیزات بیمارستانی'],
  ['پمپ تزریق نمایشی', 'تجهیزات بیمارستانی'],
  ['مکمل ویتامین C نمایشی', 'دارو و مکمل‌ها'],
  ['مکمل ویتامین D نمایشی', 'دارو و مکمل‌ها'],
  ['محلول ضدعفونی نمایشی', 'دارو و مکمل‌ها'],
  ['سانتریفیوژ آزمایشگاهی', 'تجهیزات آزمایشگاهی'],
  ['میکروسکوپ آموزشی', 'تجهیزات آزمایشگاهی'],
  ['یخچال آزمایشگاهی', 'تجهیزات آزمایشگاهی'],
  ['کیت معاینه دندانپزشکی', 'تجهیزات دندانپزشکی'],
  ['ساکشن دندانپزشکی', 'تجهیزات دندانپزشکی'],
  ['شیردوش نمایشی', 'مادر و کودک'],
  ['کیف کمک‌های اولیه', 'کمک‌های اولیه'],
  ['جعبه کمک‌های اولیه', 'کمک‌های اولیه']
];

export const catalogProducts = productNames.flatMap(([name, categoryName], index) =>
  [0, 1].map(variant => {
    const category = demoCategories.find(item => item.name === categoryName);
    const brand = demoBrands[(index + variant) % demoBrands.length];
    const id = `demo-product-${String(index * 2 + variant + 1).padStart(3, '0')}`;
    const price = (index + 2 + variant) * 275000;
    return {
      id,
      sku: `SAMPLE-${String(index * 2 + variant + 1).padStart(3, '0')}`,
      slug: `${category.slug}-${index + 1}-${variant + 1}`,
      name: variant ? `${name} (مدل نمایشی)` : name,
      categoryId: category.id,
      category: category.name,
      brand: brand.name,
      brandId: brand.id,
      manufacturer: brand.name,
      model: `نمونه-${index + variant + 1}`,
      price,
      originalPrice: index % 5 === 0 ? Math.round(price * 1.15) : price,
      discountPercentage: index % 5 === 0 ? 13 : 0,
      stockQuantity: (index + variant) % 9 === 0 ? 0 : 5 + ((index * 3 + variant) % 24),
      stockStatus: (index + variant) % 9 === 0 ? 'unavailable' : 'available',
      minimumOrderQuantity: 1,
      maximumOrderQuantity: 20,
      images: productImagePaths[index] ? [`${import.meta.env.BASE_URL}${productImagePaths[index]}`] : [],
      imageAlt: `${name}، تصویر محصول پزشکی`,
      shortDescription: 'اطلاعات ساختگی برای نمایش رابط کاربری؛ مشخصات واقعی محصول نیست.',
      description: 'این محصول و تمام جزئیات آن صرفاً برای نمایش آزمایشی رابط ساخته شده‌اند و اطلاعات واقعی یا تأییدشده نیستند.',
      specifications: { وضعیت: 'نمونه نمایشی', اطلاعات: 'ساختگی و تأییدنشده' },
      warranty: 'اطلاعات نمایشی',
      countryOfOrigin: 'اطلاعات نمایشی',
      rating: Number((3.8+((index+variant)%13)/10).toFixed(1)),
      purchaseCount: Math.max(0,86-index*2-variant),
      demoData: true,
      featured: index < 8,
      bestSeller: index < 10,
      onSale: index % 5 === 0,
      newArrival: index > 30,
      quoteOnly: false,
      published: true,
      createdAt: '2026-01-15T09:00:00.000Z'
    };
  })
);
