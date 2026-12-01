const normalize = (value = '') => String(value)
  .normalize('NFC')
  .replace(/[يى]/g, 'ی')
  .replace(/[ك]/g, 'ک')
  .replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
  .trim()
  .toLocaleLowerCase();

export function queryProductCatalog(products, query = {}) {
  let items = products.filter(product => product.published);

  if (query.category) {
    items = items.filter(product => product.categoryId === query.category || product.category === query.category);
  }

  if (query.brand) {
    const brand = normalize(query.brand);
    items = items.filter(product =>
      product.brandId === query.brand || normalize(product.brand) === brand
    );
  }

  if (query.brands) {
    const selectedBrands = new Set(String(query.brands).split(',').map(normalize).filter(Boolean));
    if (selectedBrands.size) {
      items = items.filter(product =>
        selectedBrands.has(normalize(product.brandId)) || selectedBrands.has(normalize(product.brand))
      );
    }
  }

  if (query.search) {
    const search = normalize(query.search);
    items = items.filter(product =>
      normalize(`${product.name} ${product.sku} ${product.brand} ${product.category} ${product.model} ${JSON.stringify(product.specifications)}`).includes(search)
    );
  }

  if (query.featured === 'true') items = items.filter(product => product.featured);
  if (query.bestSeller === 'true') items = items.filter(product =>
    product.bestSeller || (Number(product.purchaseCount) || 0) > 0
  );
  if (query.newArrival === 'true') items = items.filter(product => product.newArrival);
  if (query.onSale === 'true') items = items.filter(product => product.onSale);
  if (query.inStock === 'true') items = items.filter(product => product.stockQuantity > 0);
  if (query.hasWarranty === 'true') items = items.filter(product => {
    const warranty = normalize(product.warranty);
    return warranty.length > 0 && !warranty.includes('ثبت نشده') && !warranty.includes('نامشخص');
  });
  const minRating = Number(query.minRating);
  if (String(query.minRating ?? '').trim() && Number.isFinite(minRating)) {
    items = items.filter(product => (Number(product.rating) || 0) >= minRating);
  }

  const minPrice = Number(query.minPrice);
  if (String(query.minPrice ?? '').trim() && Number.isFinite(minPrice)) {
    items = items.filter(product => product.price >= minPrice);
  }

  const maxPrice = Number(query.maxPrice);
  if (String(query.maxPrice ?? '').trim() && Number.isFinite(maxPrice)) {
    items = items.filter(product => product.price <= maxPrice);
  }

  const search = normalize(query.search);
  const sort = query.sort || 'popular';
  const byNumber = key => (a, b) => (Number(b[key]) || 0) - (Number(a[key]) || 0);
  if (sort === 'priceAsc') items.sort((a, b) => Number(a.price) - Number(b.price) || a.id.localeCompare(b.id));
  else if (sort === 'priceDesc') items.sort((a, b) => Number(b.price) - Number(a.price) || a.id.localeCompare(b.id));
  else if (sort === 'newest') items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  else if (sort === 'bestSeller' || (query.bestSeller === 'true' && sort === 'popular')) {
    if (sort === 'bestSeller') {
      items = items.filter(product => product.bestSeller || (Number(product.purchaseCount) || 0) > 0);
    }
    items.sort(byNumber('purchaseCount'));
  }
  else if (sort === 'highestDiscount') items.sort(byNumber('discountPercentage'));
  else if (sort === 'highestRated') items.sort(byNumber('rating'));
  else if (sort === 'relevance' && search) {
    const score = product => {
      const name = normalize(product.name);
      return name === search ? 3 : name.startsWith(search) ? 2 : name.includes(search) ? 1 : 0;
    };
    items.sort((a, b) => score(b) - score(a) || (Number(b.viewCount) || 0) - (Number(a.viewCount) || 0));
  } else {
    items.sort(byNumber('viewCount'));
  }

  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const requestedLimit = Number.parseInt(query.limit, 10) || 12;
  const limit = Math.min(48, Math.max(1, requestedLimit));
  const total = items.length;

  return {
    items: items.slice((page - 1) * limit, page * limit),
    pagination: {page, limit, total, pages: Math.ceil(total / limit)}
  };
}
