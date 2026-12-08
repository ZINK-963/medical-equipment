import assert from 'node:assert/strict';
import test from 'node:test';
import { createSitemapXml } from '../backend/src/services/sitemap.js';

test('sitemap contains only public product, category, and brand routes', () => {
  const xml = createSitemapXml({
    origin: 'https://store.example.com/path/',
    products: [
      { slug: 'home-monitor', published: true },
      { slug: 'draft-item', published: false },
      { slug: '', published: true }
    ],
    categories: [
      { slug: 'home', visible: true },
      { slug: 'hidden', visible: false }
    ],
    brands: [
      { slug: 'omron', visible: true },
      { slug: 'hidden', visible: false }
    ]
  });

  assert.match(xml, /https:\/\/store\.example\.com\/product\/home-monitor/);
  assert.match(xml, /https:\/\/store\.example\.com\/category\/home/);
  assert.match(xml, /https:\/\/store\.example\.com\/brand\/omron/);
  assert.doesNotMatch(xml, /draft-item|\/category\/hidden|\/brand\/hidden/);
});

test('sitemap uses only the configured site origin', () => {
  const xml = createSitemapXml({ origin: 'https://store.example.com/?name=a&owner=b' });
  assert.match(xml, /https:\/\/store\.example\.com\//);
  assert.doesNotMatch(xml, /<loc>[^<]*\?/);
});
