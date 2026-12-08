export function getDiscountPercentage(product) {
  const originalPrice = Number(product.originalPrice);
  const price = Number(product.price);
  if (!product.onSale || !Number.isFinite(originalPrice) || !Number.isFinite(price) || originalPrice <= 0 || price <= 0 || originalPrice <= price) return 0;
  return Math.round((originalPrice - price) / originalPrice * 100);
}

export function getHighDiscountProducts(products) {
  return products
    .filter(product => getDiscountPercentage(product) > 30)
    .sort((a, b) => getDiscountPercentage(b) - getDiscountPercentage(a));
}
