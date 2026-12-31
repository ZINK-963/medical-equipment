import React,{useEffect,useState} from 'react';
import {Activity,PackageOpen,ScanLine,ShieldCheck} from 'lucide-react';

const demoImageExamples=[
  [/فشارسنج/,'blood-pressure-monitor.webp'],
  [/تب‌سنج|تب سنج/,'thermometer.jpg'],
  [/ترازو دیجیتال/,'scale.webp'],
  [/ویلچر/,'wheelchair.jpg'],
  [/اتوسکوپ/,'otoscope.jpg']
];

export function getProductImages(product){
  if(!product?.adminManagedImages)return [];
  return [...(product?.images||[]),product?.mainImage]
    .filter((image,index,all)=>typeof image==='string'&&image.trim()&&!/placehold\.co/i.test(image)&&all.indexOf(image)===index);
}

export default function ProductImage({product,image,loading='lazy'}){
  const source=image||getProductImages(product)[0];
  const demoImage=product?.demoData?demoImageExamples.find(([pattern])=>pattern.test(product.name||''))?.[1]:null;
  const displaySource=source||(demoImage?`${import.meta.env.BASE_URL}images/subcategories/${demoImage}`:null);
  const isDemoImage=!source&&Boolean(demoImage);
  const [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[displaySource]);
  if(!displaySource||failed)return <span className="product-artwork" role="img" aria-label={`${product?.name||'محصول'}؛ تصویر در دسترس نیست`}>
    <span className={`artwork-mark art-${product?.categoryId||'default'}`}>{product?.categoryId==='home'||product?.categoryId==='rehab'?<Activity aria-hidden="true"/>:product?.categoryId==='diagnostic'||product?.categoryId==='lab'?<ScanLine aria-hidden="true"/>:product?.categoryId==='first-aid'||product?.categoryId==='elderly'?<ShieldCheck aria-hidden="true"/>:<PackageOpen aria-hidden="true"/>}</span>
    <b>تصویر محصول در دسترس نیست</b>
  </span>;
  return <span className={`product-image-visual${isDemoImage?' is-sample':''}`}>
    <img src={displaySource} alt={isDemoImage?`تصویر نمونه برای ${product?.name||'محصول'}`:product?.imageAlt||product?.name||''} loading={loading} decoding="async" width="800" height="800" onError={()=>setFailed(true)}/>
    {isDemoImage&&<small aria-hidden="true">تصویر نمونه</small>}
  </span>;
}
