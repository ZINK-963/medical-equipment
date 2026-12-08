import test from 'node:test';
import assert from 'node:assert/strict';
import {queryProductCatalog} from '../backend/src/services/productCatalog.js';

const products = [
  {id:'a',published:true,categoryId:'home',brandId:'omron',brand:'امران',name:'فشارسنج',sku:'A',price:1200,stockQuantity:4,onSale:true,newArrival:false,bestSeller:true,viewCount:12,purchaseCount:8,discountPercentage:20,createdAt:'2026-01-01'},
  {id:'b',published:true,categoryId:'home',brandId:'beurer',brand:'بورر',name:'تب‌سنج',sku:'B',price:1800,stockQuantity:0,onSale:false,newArrival:true,bestSeller:false,viewCount:30,purchaseCount:2,discountPercentage:0,createdAt:'2026-02-01'},
  {id:'c',published:true,categoryId:'rehab',brandId:'omron',brand:'امران',name:'ویلچر',sku:'C',price:800,stockQuantity:2,onSale:false,newArrival:true,bestSeller:true,viewCount:5,purchaseCount:16,discountPercentage:10,createdAt:'2026-03-01'},
  {id:'hidden',published:false,categoryId:'home',brandId:'omron',brand:'امران',name:'پنهان',sku:'D',price:1,stockQuantity:9,viewCount:99,purchaseCount:99,discountPercentage:99,createdAt:'2026-04-01'}
];

test('combines category, multi-brand, stock, sale, and price filters before pagination',()=>{
  const result=queryProductCatalog(products,{
    category:'home',brands:'omron,beurer',inStock:'true',onSale:'true',minPrice:'1000',maxPrice:'1500',limit:'1'
  });
  assert.deepEqual(result.items.map(product=>product.id),['a']);
  assert.deepEqual(result.pagination,{page:1,limit:1,total:1,pages:1});
});

test('minimum-price filtering includes products at or above the selected value without an upper bound',()=>{
  assert.deepEqual(queryProductCatalog(products,{minPrice:'1200',sort:'priceAsc'}).items.map(product=>product.id),['a','b']);
});

test('filters popular-product selections by the admin bestseller flag',()=>{
  assert.deepEqual(queryProductCatalog(products,{bestSeller:'true'}).items.map(product=>product.id),['c','a']);
});

test('sorts by the catalog fields that the interface exposes',()=>{
  assert.deepEqual(queryProductCatalog(products,{sort:'popular'}).items.map(p=>p.id),['b','a','c']);
  assert.deepEqual(queryProductCatalog(products,{sort:'bestSeller'}).items.map(p=>p.id),['c','a','b']);
  assert.deepEqual(queryProductCatalog(products,{sort:'highestDiscount'}).items.map(p=>p.id),['a','c','b']);
  assert.deepEqual(queryProductCatalog(products,{sort:'newest'}).items.map(p=>p.id),['c','b','a']);
});

test('ranks matching product names first for relevance sorting',()=>{
  const result=queryProductCatalog(products,{search:'فشار',sort:'relevance'});
  assert.deepEqual(result.items.map(product=>product.id),['a']);
});
