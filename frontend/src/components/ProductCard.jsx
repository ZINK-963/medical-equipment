import React from 'react';
import {Link} from 'react-router-dom';
import {Heart,GitCompareArrows,ShoppingCart} from 'lucide-react';
import {useStore} from '../context/StoreContext';
import ProductImage from './ProductImage';

export default function ProductCard({product,showActions=true}){
  const {favorites,compare,toggleFavorite,toggleCompare,addToCart}=useStore();
  const favorite=favorites.some(p=>p.id===product.id), comparing=compare.some(p=>p.id===product.id);
  const unavailable=product.stockQuantity===0;
  return <article className="product-card">
    <div className="badges">{product.demoData&&<span className="badge demo">نمونه</span>}{product.onSale&&<span className="badge sale">پیشنهاد ویژه</span>}{product.bestSeller&&<span className="badge">پرفروش</span>}{product.newArrival&&<span className="badge new">تازه‌وارد</span>}</div>
    <button className={`card-icon favorite ${favorite?'active':''}`} onClick={()=>toggleFavorite(product)} aria-pressed={favorite} aria-label={favorite?'حذف از علاقه‌مندی':'افزودن به علاقه‌مندی'}><Heart size={19} fill={favorite?'currentColor':'none'}/></button>
    <Link to={`/product/${product.slug}`} className="product-image"><ProductImage product={product}/></Link>
    <div className="product-body">
      <div className="brand-name">{product.brand}</div>
      <h3><Link to={`/product/${product.slug}`}>{product.name}</Link></h3>
      {product.reviews?.length>0&&<div className="rating" aria-label={`${product.reviews.length} دیدگاه ثبت‌شده`}>★ <small>({product.reviews.length} نظر)</small></div>}
      <div className="stock">{unavailable?<span className="unavailable">ناموجود</span>:<span>موجود در انبار</span>}</div>
      <div className="price-row">{product.originalPrice>product.price&&<del>{product.originalPrice.toLocaleString('fa-IR')}</del>}<strong>{product.price.toLocaleString('fa-IR')} <small>تومان</small></strong></div>
      {showActions&&<div className="card-actions"><button className="add-cart" disabled={unavailable||product.quoteOnly} onClick={()=>addToCart(product)}><ShoppingCart size={18}/>{product.quoteOnly?'استعلام قیمت':'افزودن به سبد'}</button><button className={`compare-btn ${comparing?'active':''}`} onClick={()=>toggleCompare(product)} aria-pressed={comparing} aria-label={comparing?'حذف از مقایسه':'افزودن به مقایسه'} title={comparing?'حذف از مقایسه':'مقایسه'}><GitCompareArrows size={18}/></button></div>}
    </div>
  </article>
}
