import test from 'node:test';
import assert from 'node:assert/strict';
import {getDiscountPercentage,getHighDiscountProducts} from '../frontend/src/utils/pricing.js';

test('calculates a sale percentage from current and original prices',()=>{
  assert.equal(getDiscountPercentage({onSale:true,originalPrice:1000,price:650,discountPercentage:5}),35);
  assert.equal(getDiscountPercentage({onSale:true,originalPrice:1000,price:700}),30);
  assert.equal(getDiscountPercentage({onSale:false,originalPrice:1000,price:500}),0);
});

test('selects only discounts above 30 percent and sorts by computed percentage',()=>{
  const products=[
    {id:'exactly-30',onSale:true,originalPrice:1000,price:700},
    {id:'high-40',onSale:true,originalPrice:1000,price:600,discountPercentage:1},
    {id:'not-on-sale',onSale:false,originalPrice:1000,price:100},
    {id:'high-35',onSale:true,originalPrice:1000,price:650}
  ];
  assert.deepEqual(getHighDiscountProducts(products).map(product=>product.id),['high-40','high-35']);
});
