import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { readJson, seedIfEmpty, transactJson } from '../repositories/jsonRepository.js';

const categories = [
  ['home','تجهیزات پزشکی خانگی','خانه و مراقبت','تجهیزات روزمره مراقبت در منزل'],
  ['diagnostic','تجهیزات تشخیصی','تشخیص و معاینه','ابزارهای معاینه و سنجش'],
  ['consumable','مصرفی‌های پزشکی','مصرفی','دستکش، ماسک و پانسمان'],
  ['rehab','ارتوپدی و توانبخشی','توانبخشی','محافظ‌ها و تجهیزات حرکتی'],
  ['elderly','تجهیزات سالمندان','مراقبت سالمندان','ویلچر، واکر و وسایل ایمنی'],
  ['hospital','تجهیزات بیمارستانی','بخش بیمارستان','تجهیزات اتاق درمان و بیمارستان'],
  ['lab','تجهیزات آزمایشگاهی','آزمایشگاه','ابزارهای تشخیص آزمایشگاهی'],
  ['dental','تجهیزات دندانپزشکی','دندانپزشکی','تجهیزات معاینه و مصرفی'],
  ['mother','مادر و کودک','مراقبت کودک','تجهیزات مراقبت مادر و نوزاد'],
  ['first-aid','کمک‌های اولیه','اورژانس','کیف و تجهیزات کمک اولیه']
];

const brands = [
  ['omron','امران','ژاپن'],['beurer','بورر','آلمان'],['microlife','مایکرولایف','سوئیس'],
  ['and','ای‌انددی','ژاپن'],['roscoe','راسکو','آمریکا'],['merk','مرک','کره جنوبی'],
  ['yuwell','یوول','چین'],['terumo','ترومو','ژاپن'],['mckesson','مک‌کسون','آمریکا'],
  ['medline','مدلاین','آمریکا']
];

const productNames = [
  ['فشارسنج دیجیتال بازویی','تجهیزات پزشکی خانگی'],['تب‌سنج مادون قرمز','تجهیزات پزشکی خانگی'],
  ['پالس اکسیمتر انگشتی','تجهیزات پزشکی خانگی'],['دستگاه تست قند خون','تجهیزات پزشکی خانگی'],
  ['نبولایزر بی‌صدا','تجهیزات پزشکی خانگی'],['ترازو دیجیتال حمام','تجهیزات پزشکی خانگی'],
  ['اکسیژن‌ساز خانگی ۵ لیتری','تجهیزات پزشکی خانگی'],['دستگاه بخور اولتراسونیک','تجهیزات پزشکی خانگی'],
  ['گوشی پزشکی دوطرفه','تجهیزات تشخیصی و معاینه'],['اتوسکوپ معاینه','تجهیزات تشخیصی و معاینه'],
  ['چراغ معاینه LED','تجهیزات تشخیصی و معاینه'],['چکش اعصاب پزشکی','تجهیزات تشخیصی و معاینه'],
  ['دستکش لاتکس استریل','تجهیزات مصرفی پزشکی'],['ماسک سه لایه جراحی','تجهیزات مصرفی پزشکی'],
  ['سرنگ یک بار مصرف','تجهیزات مصرفی پزشکی'],['گاز استریل','تجهیزات مصرفی پزشکی'],
  ['پانسمان فوم','تجهیزات مصرفی پزشکی'],['باند کشی استریل','تجهیزات مصرفی پزشکی'],
  ['زانوبند طبی قابل تنظیم','ارتوپدی و توانبخشی'],['کمربند طبی کمر','ارتوپدی و توانبخشی'],
  ['گردنبند طبی نرم','ارتوپدی و توانبخشی'],['جوراب واریس','ارتوپدی و توانبخشی'],
  ['ویلچر تاشو استاندارد','تجهیزات حرکتی و سالمندان'],['واکر ساده سالمندی','تجهیزات حرکتی و سالمندان'],
  ['عصا زدن چهارپایه','تجهیزات حرکتی و سالمندی'],['تخت بیمار خانگی','تجهیزات حرکتی و سالمندان'],
  ['صندلی حمام سالمندان','تجهیزات حرکتی و سالمندان'],['تشک ضد زخم','تجهیزات حرکتی و سالمندان'],
  ['تخت بیمارستانی مکانیکی','تجهیزات بیمارستانی و کلینیکی'],['ترالی حمل بیمارستانی','تجهیزات بیمارستانی و کلینیکی'],
  ['مانیتور علائم حیاتی','تجهیزات بیمارستانی و کلینیکی'],['پمپ سرم دیجیتال','تجهیزات بیمارستانی و کلینیکی'],
  ['سانتریفیوژ آزمایشگاهی','تجهیزات آزمایشگاهی'],['اینکوباتور آزمایشگاهی','تجهیزات آزمایشگاهی'],
  ['میکروسکوپ آموزشی دوچشمی','تجهیزات آزمایشگاهی'],['یخچال دارویی آزمایشگاهی','تجهیزات آزمایشگاهی'],
  ['کیت معاینه دندانپزشکی','تجهیزات دندانپزشکی'],['ساکشن دندانپزشکی','تجهیزات دندانپزشکی'],
  ['شیردوش برقی دوکاره','مادر و کودک'],['کیف کمک‌های اولیه خانواده','کمک‌های اولیه و اورژانس']
];

const demoProductNames = [
  ...productNames,
  ...productNames.map(([name, category]) => [`${name} (مدل آزمایشی ۲)`, category])
];

export async function seedDatabase() {
  const production = process.env.NODE_ENV === 'production';
  const demoCatalog = process.env.DEMO_CATALOG === 'true';
  const adminPhone = process.env.ADMIN_PHONE || '';
  const adminPassword = process.env.ADMIN_PASSWORD || '';
  if (!/^09\d{9}$/.test(adminPhone) || adminPassword.length < 12) {
    throw new Error('Set ADMIN_PHONE and a unique ADMIN_PASSWORD of at least 12 characters before starting the server.');
  }

  await seedIfEmpty('categories.json', production && !demoCatalog ? [] : categories.map((c,i)=>({
    id:c[0], name:c[1], slug:c[0], shortName:c[2], description:c[3], parentId:null, sort:i+1, visible:true,
    icon:['Activity','Stethoscope','Package','HeartPulse','Accessibility','Hospital','FlaskConical','SmilePlus','Baby','BriefcaseMedical'][i],
    image:''
  })));
  await seedIfEmpty('brands.json', production && !demoCatalog ? [] : brands.map((b,i)=>({
    id:b[0], name:b[1], slug:b[0], country:b[2], logo:'', sort:i+1, visible:true
  })));

  const seededCategories = await readJson('categories.json');
  const seededBrands = await readJson('brands.json');
  const products = production && !demoCatalog ? [] : demoProductNames.map(([name,categoryName], i) => {
    const category = seededCategories.find(c=>c.name===categoryName) || seededCategories[i%seededCategories.length];
    const brand = seededBrands[i%seededBrands.length];
    const price = 850000 + (i * 725000) + ((i%7)*100000);
    return {
      id:`prd-${String(i+1).padStart(4,'0')}`, sku:`ST-${1001+i}`, barcode:`6260000${String(i+1).padStart(5,'0')}`,
      name, slug:`${category.slug}-${i+1}`, brand:brand.name, brandId:brand.id, manufacturer:brand.name,
      model:`M-${100+i}`, categoryId:category.id, category:category.name, subcategory:'',
      shortDescription:`${name} مناسب برای استفاده روزمره و حرفه‌ای با کیفیت قابل اعتماد.`,
      description:`این محصول از مجموعه تجهیزات سینا تجهیز برای پاسخگویی به نیازهای حرفه‌ای و خانگی ارائه شده است. مشخصات و اقلام همراه را پیش از خرید بررسی کنید.`,
      price, originalPrice:i%5===0 ? Math.round(price*1.18/1000)*1000 : price,
      discountPercentage:i%5===0 ? 15 : 0, costPrice:Math.round(price*.72), stockQuantity:i%8===0?0:18+i%12,
      stockStatus:i%8===0?'unavailable':'available', minimumOrderQuantity:1, maximumOrderQuantity:50,
      images:[],
      mainImage:'', imageAlt:name, specifications:{نوع_کاربرد:'خانگی و حرفه‌ای', گارانتی:'طبق اعلام فروشنده'},
      warranty:'اطلاعات گارانتی در صفحه محصول', countryOfOrigin:brand.country, manufacturerCode:`${brand.id}-${i+1}`,
      certifications:[], documents:[], shippingWeight:1+i%4, dimensions:'', variants:[], packageContents:'محصول و دفترچه راهنما',
      relatedProducts:[], compatibleAccessories:[], replacementProducts:[], complementaryProducts:[],
      rating:4.2+(i%8)/10, reviewCount:6+(i%40), purchaseCount:30+i*7, viewCount:100+i*31,
      featured:i<8, bestSeller:i<10, newArrival:i>=30, onSale:i%5===0, quoteOnly:i>=34,
      published:true, quoteRequired:i>=34, demoData:true,
      seoTitle:`${name} | سینا تجهیز`, seoDescription:`خرید ${name} با ارسال سریع`,
      createdAt:new Date().toISOString(), updatedAt:new Date().toISOString()
    };
  });
  await seedIfEmpty('products.json', products);

  await seedIfEmpty('users.json', []);
  const passwordHash = await bcrypt.hash(adminPassword, 12);
  transactJson(['users.json'], documents => {
    const users = documents['users.json'];
    const demoAdmin = users.find(user => user.id === 'usr-admin' && user.phone === '09120000000');
    if (demoAdmin && adminPhone !== demoAdmin.phone) demoAdmin.active = false;
    const configuredAdmin = users.find(user => user.phone === adminPhone);
    if (configuredAdmin) {
      configuredAdmin.name = 'مدیر فروشگاه';
      configuredAdmin.passwordHash = passwordHash;
      configuredAdmin.role = 'super_admin';
      configuredAdmin.active = true;
    } else {
      users.push({
        id: `usr-${randomUUID()}`, name: 'مدیر فروشگاه', phone: adminPhone,
        passwordHash, role: 'super_admin', active: true, createdAt: new Date().toISOString()
      });
    }
    return { result: true, documents: { 'users.json': users } };
  });
  await seedIfEmpty('orders.json', []);
  await seedIfEmpty('carts.json', []);
  await seedIfEmpty('favorites.json', []);
  await seedIfEmpty('comparisons.json', []);
  await seedIfEmpty('shopping-lists.json', []);
  await seedIfEmpty('coupons.json', []);
  await seedIfEmpty('banners.json', [
    {id:'ban-1',title:'تجهیزات پزشکی، با انتخابی مطمئن‌تر',subtitle:'از مراقبت خانگی تا تجهیزات تخصصی درمان',image:'',active:true,sort:1},
    {id:'ban-2',title:'پیشنهادهای ویژه تجهیزات',subtitle:'بهترین انتخاب‌ها برای منزل و مطب',image:'',active:true,sort:2}
  ]);
  await seedIfEmpty('reviews.json', []);
  await seedIfEmpty('questions.json', []);
  await seedIfEmpty('quote-requests.json', []);
  await seedIfEmpty('notifications.json', []);
  await seedIfEmpty('settings.json', [{
    id:'store', name:'سینا تجهیز', currency:'تومان', phone:'021-00000000', address:'تهران',
    freeShippingThreshold:3000000, shippingFee:150000
  }]);
  await seedIfEmpty('activity-logs.json', []);
  await seedIfEmpty('inventory-transactions.json', []);
  await seedIfEmpty('payment-transactions.json', []);
}
