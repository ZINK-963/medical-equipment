import React,{useState} from 'react';
import {Link} from 'react-router-dom';
import {Heart,Scale,Loader2,Gift} from 'lucide-react';
import {useStore} from '../context/StoreContext';
import ProductImage from './ProductImage';
import {getDiscountPercentage} from '../utils/pricing';

export default function ProductCard({product,showActions=true}){
  const {favorites,compare,toggleFavorite,toggleCompare,addToCart,notify}=useStore();
  const [adding,setAdding]=useState(false);
  const favorite=favorites.some(p=>p.id===product.id), comparing=compare.some(p=>p.id===product.id);
  const unavailable=product.stockQuantity===0;
  const discount=getDiscountPercentage(product);
  const isAmazingOffer=Boolean(product.isAmazingOffer);
  const badge=isAmazingOffer?'شگفت‌انگیز':discount?`${discount.toLocaleString('fa-IR')}٪`:product.bestSeller?'پرفروش':product.newArrival?'جدید':'';
  const badgeClass=`product-card-badge${isAmazingOffer?' is-amazing-offer':discount?' is-discount':product.bestSeller?' is-best-seller':''}`;
  const handleAddToCart=async()=>{
    setAdding(true);
    try{await addToCart(product)}
    catch(error){notify(`افزودن به سبد خرید ناموفق بود: ${error.message||'خطای نامشخص'}`,'error')}
    finally{setAdding(false)}
  };
  return <article className={`product-card${product.isAmazingOffer?' is-amazing-offer':''}`}>
    <div className="product-card-media">
      <Link to={`/product/${product.slug}`} className="product-image"><ProductImage product={product}/></Link>
      {badge&&<span className={badgeClass}>{isAmazingOffer&&<Gift size={13} aria-hidden="true"/>}{badge}</span>}
      <button className={`card-icon favorite ${favorite?'active':''}`} onClick={()=>toggleFavorite(product)} aria-pressed={favorite} aria-label={favorite?'حذف از علاقه‌مندی':'افزودن به علاقه‌مندی'}><Heart size={19} fill={favorite?'currentColor':'none'}/></button>
    </div>
    <div className="product-body">
      <h3><Link to={`/product/${product.slug}`}>{product.name}</Link></h3>
      <div className={`stock${unavailable?' is-unavailable':''}`}><span className={unavailable?'unavailable':''}>{unavailable?'ناموجود':'موجود در انبار'}</span></div>
      <div className="price-row">{product.onSale&&product.originalPrice>product.price&&<del>{product.originalPrice.toLocaleString('fa-IR')}</del>}<strong>{product.price.toLocaleString('fa-IR')} <small>تومان</small></strong></div>
      {showActions&&<div className="card-actions"><button className={`add-cart${unavailable?' is-unavailable':''}`} disabled={unavailable||product.quoteOnly||adding} aria-busy={adding} onClick={handleAddToCart}>{adding&&<Loader2 className="add-cart-spinner" size={16}/>}<span>{unavailable?'ناموجود':adding?'در حال افزودن…':product.quoteOnly?'استعلام قیمت':'افزودن به سبد'}</span></button><button className={`compare-btn compare-icon-btn ${comparing?'active':''}`} onClick={()=>toggleCompare(product)} aria-pressed={comparing} aria-label={comparing?'حذف از مقایسه':'افزودن به مقایسه'} title={comparing?'حذف از مقایسه':'مقایسه'}><Scale size={19}/></button></div>}
    </div>
  </article>
}
