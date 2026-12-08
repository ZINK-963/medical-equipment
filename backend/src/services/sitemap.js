function escapeXml(value) {
  return String(value).replace(/[<>&'"]/g, character => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    "'": '&apos;',
    '"': '&quot;'
  })[character]);
}

export function createSitemapXml({ origin, products = [], categories = [], brands = [] }) {
  const publicOrigin = new URL(origin).origin;
  const paths = [
    '/',
    '/products',
    ...categories
      .filter(category => category.visible !== false && category.slug)
      .map(category => `/category/${encodeURIComponent(category.slug)}`),
    ...brands
      .filter(brand => brand.visible !== false && brand.slug)
      .map(brand => `/brand/${encodeURIComponent(brand.slug)}`),
    ...products
      .filter(product => product.published && product.slug)
      .map(product => `/product/${encodeURIComponent(product.slug)}`)
  ];
  const urls = [...new Set(paths)].map(route => new URL(route, `${publicOrigin}/`).href);

  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls
    .map(url => `<url><loc>${escapeXml(url)}</loc></url>`)
    .join('')}</urlset>`;
}
