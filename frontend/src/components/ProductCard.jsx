import React,{useState} from 'react';
import {Link} from 'react-router-dom';
import {Heart,ArrowLeftRight,ShoppingCart,Check,Loader2} from 'lucide-react';
import {useStore} from '../context/StoreContext';
import ProductImage from './ProductImage';

export default function ProductCard({product,showActions=true}){
  const {favorites,compare,toggleFavorite,toggleCompare,addToCart,notify}=useStore();
  const [adding,setAdding]=useState(false);
  const favorite=favorites.some(p=>p.id===product.id), comparing=compare.some(p=>p.id===product.id);
  const unavailable=product.stockQuantity===0;
  const originalPrice=Number(product.originalPrice),currentPrice=Number(product.price);
  const discount=originalPrice>currentPrice?Math.round((originalPrice-currentPrice)/originalPrice*100):0;
  const handleAddToCart=async()=>{
    setAdding(true);
    try{await addToCart(product)}
    catch(error){notify(`افزودن به سبد خرید ناموفق بود: ${error.message||'خطای نامشخص'}`,'error')}
    finally{setAdding(false)}
  };
  return <article className="product-card">
    <div className="badges">{product.demoData&&<span className="badge demo">نمونه</span>}{product.onSale&&<span className="badge sale">پیشنهاد ویژه</span>}{product.bestSeller&&<span className="badge">پرفروش</span>}{product.newArrival&&<span className="badge new">تازه‌وارد</span>}</div>
    <button className={`card-icon favorite ${favorite?'active':''}`} onClick={()=>toggleFavorite(product)} aria-pressed={favorite} aria-label={favorite?'حذف از علاقه‌مندی':'افزودن به علاقه‌مندی'}><Heart size={19} fill={favorite?'currentColor':'none'}/></button>
    <Link to={`/product/${product.slug}`} className="product-image"><ProductImage product={product}/>{discount>0&&<span className="mobile-discount-badge">{discount.toLocaleString('fa-IR')}٪ تخفیف</span>}</Link>
    <div className="product-body">
      <div className="brand-name">{product.brand}</div>
      <h3><Link to={`/product/${product.slug}`}>{product.name}</Link></h3>
      {product.reviews?.length>0&&<div className="rating" aria-label={`${product.reviews.length} دیدگاه ثبت‌شده`}>★ <small>({product.reviews.length} نظر)</small></div>}
      <div className={`stock${unavailable?' is-unavailable':''}`}><span className={unavailable?'unavailable':''}>{unavailable?'ناموجود':'موجود در انبار'}</span></div>
      <div className="price-row">{product.originalPrice>product.price&&<del>{product.originalPrice.toLocaleString('fa-IR')}</del>}<strong>{product.price.toLocaleString('fa-IR')} <small>تومان</small></strong></div>
      {showActions&&<div className="card-actions"><button className="add-cart" disabled={unavailable||product.quoteOnly||adding} aria-busy={adding} onClick={handleAddToCart}>{adding?<Loader2 className="add-cart-spinner" size={18}/>:<ShoppingCart size={18}/>}<span>{adding?'در حال افزودن…':product.quoteOnly?'استعلام قیمت':'افزودن به سبد'}</span></button><button className={`compare-btn ${comparing?'active':''}`} onClick={()=>toggleCompare(product)} aria-pressed={comparing} aria-label={comparing?'حذف از مقایسه':'افزودن به مقایسه'} title={comparing?'حذف از مقایسه':'مقایسه'}><ArrowLeftRight size={18}/>{comparing&&<span className="compare-check"><Check size={11}/></span>}</button></div>}
    </div>
  </article>
}
