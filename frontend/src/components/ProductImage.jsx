import React,{useEffect,useState} from 'react';
import {Activity,PackageOpen,ScanLine,ShieldCheck} from 'lucide-react';

export function getProductImages(product){
  if(!product?.adminManagedImages)return [];
  return [...(product?.images||[]),product?.mainImage]
    .filter((image,index,all)=>typeof image==='string'&&image.trim()&&!/placehold\.co/i.test(image)&&all.indexOf(image)===index);
}

export default function ProductImage({product,image,loading='lazy'}){
  const source=image||getProductImages(product)[0];
  const [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[source]);
  if(!source||failed)return <span className="product-artwork" role="img" aria-label={`${product?.name||'محصول'}؛ محل عکس محصول`}>
    <span className={`artwork-mark art-${product?.categoryId||'default'}`}>{product?.categoryId==='home'||product?.categoryId==='rehab'?<Activity aria-hidden="true"/>:product?.categoryId==='diagnostic'||product?.categoryId==='lab'?<ScanLine aria-hidden="true"/>:product?.categoryId==='first-aid'||product?.categoryId==='elderly'?<ShieldCheck aria-hidden="true"/>:<PackageOpen aria-hidden="true"/>}</span>
    <b>محل عکس محصول</b>
    <small>{product?.name||'تجهیزات پزشکی سینا'}</small>
    <i>تصویر محصول</i>
  </span>;
  return <img src={source} alt={product?.imageAlt||product?.name||''} loading={loading} decoding="async" width="800" height="800" onError={()=>setFailed(true)}/>;
}
