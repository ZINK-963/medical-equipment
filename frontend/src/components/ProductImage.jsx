import React,{useState} from 'react';
import {Activity,PackageOpen,ScanLine,ShieldCheck} from 'lucide-react';
import productImagePaths from '../data/productImagePaths.json';

const categoryImageIndexes={
  home:0,diagnostic:8,consumable:12,rehab:18,elderly:22,hospital:28,
  lab:35,dental:38,mother:40,'first-aid':41,medicine:32
};

export function getProductImages(product){
  const images=[...(product?.images||[]),product?.mainImage]
    .filter((image,index,all)=>typeof image==='string'&&image.trim()&&!/placehold\.co/i.test(image)&&all.indexOf(image)===index);
  if(images.length)return images;
  const fallback=productImagePaths[categoryImageIndexes[product?.categoryId]];
  return fallback?[`${import.meta.env.BASE_URL}${fallback}`]:[];
}

export default function ProductImage({product,image,loading='lazy'}){
  const [failed,setFailed]=useState(false);
  const source=image||getProductImages(product)[0];
  if(!source||failed)return <span className="product-artwork" role="img" aria-label={`${product?.name||'محصول'}؛ تصویرسازی نمایشی`}>
    <span className={`artwork-mark art-${product?.categoryId||'default'}`}>{product?.categoryId==='home'||product?.categoryId==='rehab'?<Activity aria-hidden="true"/>:product?.categoryId==='diagnostic'||product?.categoryId==='lab'?<ScanLine aria-hidden="true"/>:product?.categoryId==='first-aid'||product?.categoryId==='elderly'?<ShieldCheck aria-hidden="true"/>:<PackageOpen aria-hidden="true"/>}</span>
    <b>{product?.name||'محصول پزشکی'}</b>
    <small>{product?.brand||product?.sku||'تصویر واقعی هنوز ثبت نشده'}</small>
    <i><ScanLine aria-hidden="true"/> تصویر نمایشی</i>
  </span>;
  return <img src={source} alt={product?.imageAlt||product?.name||''} loading={loading} decoding="async" width="800" height="800" onError={()=>setFailed(true)}/>;
}
