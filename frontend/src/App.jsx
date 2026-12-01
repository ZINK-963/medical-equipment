import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Routes,Route,Link,useParams,useSearchParams,useNavigate,useLocation} from 'react-router-dom';
import {Header,Footer,BottomNav} from './components/Layout';
import ProductCard from './components/ProductCard';
import ProductImage,{getProductImages} from './components/ProductImage';
import useAnimatedPresence from './components/useAnimatedPresence';
import Toast from './components/Toast';
import {api,isDemoFrontend} from './services/api';
import {useStore} from './context/StoreContext';
import {demoAdmin,demoCustomer,demoLists,demoOrders,demoProducts,demoQuotes} from './data/demoData';
import {ArrowLeft,ArrowUpRight,ArrowDownLeft,Activity,ShieldCheck,Headphones,Truck,RotateCcw,Grid3X3,Search as SearchIcon,GitCompareArrows,Minus,Plus,Trash2,Check,HeartPulse,Pill,Syringe,Stethoscope,Play,ChevronLeft,ChevronRight,ChevronDown,SlidersHorizontal,Tag,Layers3,ShoppingCart,PhoneCall,Mail,MapPin,MessageCircle} from 'lucide-react';

function SectionTitle({title,subtitle,link='/products'}){return <div className="section-title"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div><Link to={link}>مشاهده همه <ArrowLeft size={17}/></Link></div>}
function ProductGrid({items,empty='محصولی یافت نشد'}){return items.length?<div className="product-grid">{items.map(p=><ProductCard key={p.id} product={p}/>)}</div>:<div className="empty-state"><SearchIcon/><h3>{empty}</h3></div>}

function SortDropdown({value,options,onChange}){
  const [open,setOpen]=useState(false),[activeIndex,setActiveIndex]=useState(0);
  const [mounted,closing]=useAnimatedPresence(open,200);
  const rootRef=useRef(null),triggerRef=useRef(null),listRef=useRef(null);
  const selectedIndex=Math.max(0,options.findIndex(option=>option.value===value));
  const selected=options[selectedIndex];
  useEffect(()=>setActiveIndex(selectedIndex),[selectedIndex]);
  useEffect(()=>{
    if(!open)return;
    const focusList=window.requestAnimationFrame(()=>listRef.current?.focus());
    const closeOutside=event=>{if(!rootRef.current?.contains(event.target))setOpen(false)};
    document.addEventListener('pointerdown',closeOutside);
    return()=>{window.cancelAnimationFrame(focusList);document.removeEventListener('pointerdown',closeOutside)};
  },[open,mounted]);
  const close=restoreFocus=>{
    setOpen(false);
    if(restoreFocus)triggerRef.current?.focus();
  };
  const choose=index=>{
    onChange(options[index].value);
    close(true);
  };
  const handleListKeyDown=event=>{
    if(event.key==='ArrowDown'){event.preventDefault();setActiveIndex(index=>(index+1)%options.length)}
    else if(event.key==='ArrowUp'){event.preventDefault();setActiveIndex(index=>(index+options.length-1)%options.length)}
    else if(event.key==='Home'){event.preventDefault();setActiveIndex(0)}
    else if(event.key==='End'){event.preventDefault();setActiveIndex(options.length-1)}
    else if(event.key==='Enter'||event.key===' '){event.preventDefault();choose(activeIndex)}
    else if(event.key==='Escape'){event.preventDefault();close(true)}
    else if(event.key==='Tab')close(false);
  };
  return <div className={`sort-control${open?' is-open':''}`} ref={rootRef}>
    <span className="sort-label">مرتب‌سازی</span>
    <div className="sort-dropdown">
      <button ref={triggerRef} type="button" className="sort-trigger" aria-haspopup="listbox" aria-expanded={open} aria-controls="catalog-sort-options" aria-label={`مرتب‌سازی: ${selected.label}`} onClick={()=>{setActiveIndex(selectedIndex);setOpen(value=>!value)}}>
        <span>{selected.label}</span><ChevronDown aria-hidden="true" size={16}/>
      </button>
      {mounted&&<div ref={listRef} className={`sort-menu${closing?' is-closing':''}`} id="catalog-sort-options" role="listbox" tabIndex={0} aria-label="گزینه‌های مرتب‌سازی" aria-activedescendant={`catalog-sort-option-${options[activeIndex].value}`} onKeyDown={handleListKeyDown}>
        {options.map((option,index)=><div id={`catalog-sort-option-${option.value}`} key={option.value} className={`sort-option${index===activeIndex?' is-active':''}${option.value===value?' is-selected':''}`} role="option" aria-selected={option.value===value} onMouseMove={()=>setActiveIndex(index)} onClick={()=>choose(index)}>
          <span>{option.label}</span>{option.value===value&&<Check size={16} aria-hidden="true"/>}
        </div>)}
      </div>}
    </div>
  </div>;
}

function Home(){
  const [featured,setFeatured]=useState([]),[bestsellers,setBestsellers]=useState([]),[onSale,setOnSale]=useState([]),[brands,setBrands]=useState([]),[error,setError]=useState('');
  const [activeSlide,setActiveSlide]=useState(0);
  const [transitionFrom,setTransitionFrom]=useState(null);
  const transitionTimer=useRef(null);
  const changeSlide=next=>{
    const nextIndex=typeof next==='function'?next(activeSlide):next;
    if(nextIndex===activeSlide)return;
    clearTimeout(transitionTimer.current);
    setTransitionFrom(activeSlide);
    setActiveSlide(nextIndex);
    transitionTimer.current=setTimeout(()=>setTransitionFrom(null),800);
  };
  useEffect(()=>()=>clearTimeout(transitionTimer.current),[]);
  useEffect(()=>{let active=true;Promise.all([api.products({featured:'true',limit:'8'}),api.products({bestSeller:'true',limit:'8'}),api.products({onSale:'true',limit:'8'}),api.brands()]).then(([f,b,s,br])=>{if(active){setFeatured(f.items);setBestsellers(b.items);setOnSale(s.items);setBrands(br);setError('')}}).catch(err=>{if(active)setError(err.message)});return()=>{active=false}},[]);
  const slides=[
    {badge:'سلامت شما، اولویت ماست',title:'تجهیزات پزشکی،',highlight:'با انتخابی مطمئن‌تر',description:'تجهیزات پزشکی پیشرفته برای مراقبت بهتر از سلامت شما',image:'medical-banner-1.webp'},
    {badge:'انتخاب آگاهانه، مراقبت بهتر',title:'همراه سلامت،',highlight:'در تمام لحظه‌ها',description:'انتخابی مطمئن برای خانه و مراکز درمانی',image:'medical-banner-2.webp'},
    {badge:'کیفیت در کنار آرامش',title:'مراقبت از سلامت،',highlight:'با اطمینان بیشتر',description:'تجهیزات باکیفیت برای آرامش و اطمینان بیشتر',image:'medical-banner-3.webp'}
  ];
  const slide=slides[activeSlide];
  const categoryCards=[
    {title:'ویدیو معرفی',subtitle:'با تجهیزات پزشکی سینا آشنا شوید',to:'/about',type:'video'},
    {title:'دارو و مکمل‌ها',subtitle:'سلامتی، در کنار شما',to:'/category/medicine',icon:Pill},
    {title:'لوازم پزشکی عمومی',subtitle:'کیفیت و اطمینان در خرید',to:'/category/consumable',icon:Stethoscope},
    {title:'تجهیزات درمانی',subtitle:'درمان حرفه‌ای، زندگی سالم‌تر',to:'/category/rehab',icon:Syringe},
    {title:'تجهیزات تشخیصی',subtitle:'دقت بیشتر، تشخیص بهتر',to:'/category/diagnostic',icon:HeartPulse}
  ];
  return <>
    <section className="hero redesign-hero">
      <img key={slide.image} className="hero-art" src={`${import.meta.env.BASE_URL}images/${slide.image}`} alt="" aria-hidden="true" loading="eager" fetchPriority="high" onError={event=>{const image=event.currentTarget;if(image.dataset.fallbackApplied){image.hidden=true;return}image.dataset.fallbackApplied='true';image.src=`${import.meta.env.BASE_URL}images/sina-med-hero.png`}}/>
      {transitionFrom!==null&&<img key={`previous-${transitionFrom}`} className="hero-art hero-art-previous" src={`${import.meta.env.BASE_URL}images/${slides[transitionFrom].image}`} alt="" aria-hidden="true" loading="eager" onError={event=>{event.currentTarget.hidden=true}}/>}
      <div className="hero-inner container">
        <div className="hero-copy" key={activeSlide}>
          <span className="eyebrow"><i/> {slide.badge}</span>
          <h1>{slide.title}<br/><em>{slide.highlight}</em></h1>
          <p>{slide.description}</p>
          <div className="hero-actions"><Link className="primary" to="/products">مشاهده محصولات <ShoppingCart size={18}/></Link><Link className="secondary" to="/about">بیشتر بدانید <ArrowDownLeft size={18}/></Link></div>
          <div className="hero-trust"><span><Truck/> ارسال سریع</span><span><Headphones/> پشتیبانی تخصصی</span><span><ShieldCheck/> ضمانت اصالت/ارسال</span></div>
        </div>
        <div className="hero-float-bubbles" aria-hidden="true">
          <span><Headphones/></span><span><Pill/></span><span><Stethoscope/></span>
        </div>
      </div>
      <div className="hero-controls" aria-label="اسلایدهای معرفی">
        <div className="hero-dots">{slides.map((item,index)=><button key={item.badge} className={index===activeSlide?'active':''} onClick={()=>changeSlide(index)} aria-label={`اسلاید ${index+1}`} aria-pressed={index===activeSlide}/>)}</div>
        <button className="hero-arrow" onClick={()=>changeSlide(index=>(index+slides.length-1)%slides.length)} aria-label="اسلاید قبلی"><ChevronRight/></button>
        <button className="hero-arrow" onClick={()=>changeSlide(index=>(index+1)%slides.length)} aria-label="اسلاید بعدی"><ChevronLeft/></button>
      </div>
    </section>
    <section className="category-showcase container" aria-label="دسته‌بندی‌های منتخب">
      {error&&<div className="container form-error" role="alert">بارگذاری محصولات کامل نشد: {error}</div>}
      {categoryCards.map(card=><Link key={card.title} className={`showcase-card${card.type?` showcase-card-${card.type}`:''}`} to={card.to}>
        {card.type==='video'?<div className="showcase-video" aria-hidden="true"><div className="monitor-frame"><Activity/><span>HEALTH • SINA</span></div><i><Play fill="currentColor"/></i></div>:<div className="showcase-icon"><card.icon/></div>}
        <span className="showcase-copy"><strong>{card.title}</strong><small>{card.subtitle}</small></span>
      </Link>)}
    </section>
    <section className="container section"><SectionTitle title="پیشنهادهای منتخب" subtitle="محصولات ویژه و منتخب برای خرید مطمئن"/><ProductGrid items={featured}/></section>
    <section className="campaign container"><div><span>مراقبت هوشمند از خانه</span><h2>تجهیزات خانگی مطمئن، برای آرامش بیشتر</h2><Link to="/category/home">مشاهده تجهیزات خانگی <ArrowLeft size={17}/></Link></div><div className="campaign-icons"><b>BP</b><b>SpO₂</b><b>☁</b></div></section>
    <section className="container section"><SectionTitle title="برترین‌های این هفته" subtitle="محصولاتی که خریداران بیشتر انتخاب کرده‌اند"/><ProductGrid items={bestsellers}/></section>
    <section className="container section"><SectionTitle title="فرصت‌های ویژه" subtitle="خریدی هوشمندانه با تخفیف‌های محدود" link="/offers"/><ProductGrid items={onSale}/></section>
    <section className="brands container"><SectionTitle title="برندهای منتخب" subtitle="همراه با برندهای معتبر و شناخته‌شده"/><div className="brand-row">{brands.map(b=><Link key={b.id} to={`/brand/${b.slug}`}><strong>{b.name}</strong><small>{b.country}</small></Link>)}</div></section>
  </>;
}

function Catalog({saleOnly=false}){
  const {category,brand}=useParams(),[searchParams,setSearchParams]=useSearchParams();
  const [data,setData]=useState({items:[],pagination:{pages:1,total:0}}),[categories,setCategories]=useState([]),[brands,setBrands]=useState([]),[priceBounds,setPriceBounds]=useState({min:0,max:1}),[brandSearch,setBrandSearch]=useState(''),[error,setError]=useState(''),[loading,setLoading]=useState(true),[filtersOpen,setFiltersOpen]=useState(false);
  const [filtersMounted,filtersClosing]=useAnimatedPresence(filtersOpen);
  const search=searchParams.get('q')||'',requestedSort=searchParams.get('sort')||'popular',page=searchParams.get('page')||'1';
  const sortOptions=[{value:'popular',label:'محبوب‌ترین'},{value:'bestSeller',label:'پرفروش‌ترین'},{value:'newest',label:'جدیدترین'},{value:'priceAsc',label:'قیمت: ارزان به گران'},{value:'priceDesc',label:'قیمت: گران به ارزان'},{value:'highestDiscount',label:'بیشترین تخفیف'}];
  const sort=sortOptions.some(option=>option.value===requestedSort)?requestedSort:'popular';
  const [searchInput,setSearchInput]=useState(search),location=useLocation(),searchPage=location.pathname==='/search';
  const minPrice=searchParams.get('minPrice')||'',maxPrice=searchParams.get('maxPrice')||'',inStock=searchParams.get('inStock')==='true',onSale=searchParams.get('onSale')==='true',bestSeller=searchParams.get('bestSeller')==='true',newArrival=searchParams.get('newArrival')==='true',hasWarranty=searchParams.get('hasWarranty')==='true',minRating=searchParams.get('minRating')||'';
  const selectedBrands=(searchParams.get('brands')||'').split(',').filter(Boolean);
  const [filterDraft,setFilterDraft]=useState({minPrice,maxPrice,inStock,onSale,bestSeller,newArrival,hasWarranty,minRating,brands:selectedBrands});
  const minValue=filterDraft.minPrice===''?priceBounds.min:Number(filterDraft.minPrice);
  const maxValue=filterDraft.maxPrice===''?priceBounds.max:Number(filterDraft.maxPrice);
  const requestId=useRef(0);
  useEffect(()=>setSearchInput(search),[search]);
  useEffect(()=>{setFilterDraft({minPrice,maxPrice,inStock,onSale,bestSeller,newArrival,hasWarranty,minRating,brands:selectedBrands})},[minPrice,maxPrice,inStock,onSale,bestSeller,newArrival,hasWarranty,minRating,searchParams]);
  useEffect(()=>{
    let active=true;
    Promise.all([api.categories(),api.brands(),api.products({limit:'48',sort:'popular'})])
      .then(([categoryList,brandList,allProducts])=>{
        if(!active)return;
        setCategories(categoryList);setBrands(brandList);
        const prices=allProducts.items.map(product=>Number(product.price)).filter(Number.isFinite);
        if(prices.length)setPriceBounds({min:Math.min(...prices),max:Math.max(...prices)});
      })
      .catch(err=>{if(active)setError(err.message)});
    return ()=>{active=false};
  },[]);
  useEffect(()=>{
    const id=++requestId.current;
    setLoading(true);
    api.products({category:category||'',brand:brand||'',brands:selectedBrands.join(','),search,sort,page,limit:'12',minPrice,maxPrice,inStock:inStock?'true':'',onSale:saleOnly||onSale?'true':'',bestSeller:bestSeller?'true':'',newArrival:newArrival?'true':'',hasWarranty:hasWarranty?'true':'',minRating})
      .then(result=>{if(id===requestId.current){setData(result);setError('')}})
      .catch(err=>{if(id===requestId.current)setError(err.message)})
      .finally(()=>{if(id===requestId.current)setLoading(false)});
  },[category,brand,search,sort,page,minPrice,maxPrice,inStock,onSale,bestSeller,newArrival,hasWarranty,minRating,saleOnly,searchParams]);
  useEffect(()=>{
    if(!filtersOpen)return;
    const previousOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    const closeOnEscape=event=>{if(event.key==='Escape')setFiltersOpen(false)};
    document.addEventListener('keydown',closeOnEscape);
    return ()=>{document.body.style.overflow=previousOverflow;document.removeEventListener('keydown',closeOnEscape)};
  },[filtersOpen]);
  const title=search?`نتایج «${search}»`:saleOnly?'پیشنهادهای ویژه':brand?'محصولات برند':searchPage?'جست‌وجوی محصولات':'فهرست محصولات';
  const updateQuery=(key,value)=>{
    setSearchParams(params=>{const next=new URLSearchParams(params);value?next.set(key,value):next.delete(key);next.set('page','1');return next});
  };
  const updateSort=value=>{
    if(!sortOptions.some(option=>option.value===value))return;
    const next=new URLSearchParams(searchParams);
    next.set('sort',value);
    next.set('page','1');
    setSearchParams(next);
  };
  const applyFilters=()=>{
    const min=Number(filterDraft.minPrice),max=Number(filterDraft.maxPrice);
    if((filterDraft.minPrice&&(!Number.isFinite(min)||min<0))||(filterDraft.maxPrice&&(!Number.isFinite(max)||max<0))){setError('محدوده قیمت معتبر نیست');return}
    if(filterDraft.minPrice&&filterDraft.maxPrice&&min>max){setError('حداقل قیمت نمی‌تواند بیشتر از حداکثر قیمت باشد');return}
    setSearchParams(params=>{
      const next=new URLSearchParams(params);
      [['minPrice',filterDraft.minPrice],['maxPrice',filterDraft.maxPrice],['inStock',filterDraft.inStock?'true':''],['onSale',filterDraft.onSale?'true':''],['bestSeller',filterDraft.bestSeller?'true':''],['newArrival',filterDraft.newArrival?'true':''],['hasWarranty',filterDraft.hasWarranty?'true':''],['minRating',filterDraft.minRating],['brands',filterDraft.brands.join(',')]].forEach(([key,value])=>value?next.set(key,value):next.delete(key));
      next.set('page','1');
      return next;
    });
    setFiltersOpen(false);setError('');
  };
  const clearFilters=()=>{
    setFilterDraft({minPrice:'',maxPrice:'',inStock:false,onSale:false,bestSeller:false,newArrival:false,hasWarranty:false,minRating:'',brands:[]});
    setBrandSearch('');
    setSearchParams(params=>{const next=new URLSearchParams(params);['minPrice','maxPrice','inStock','onSale','bestSeller','newArrival','hasWarranty','minRating','brands'].forEach(key=>next.delete(key));next.set('page','1');return next});
  };
  const filtersActive=Boolean(minPrice||maxPrice||inStock||onSale||bestSeller||newArrival||hasWarranty||minRating||selectedBrands.length);
  const activeFilters=[
    ...(minPrice?[{key:'minPrice',label:`از ${Number(minPrice).toLocaleString('fa-IR')} تومان`}]:[]),
    ...(maxPrice?[{key:'maxPrice',label:`تا ${Number(maxPrice).toLocaleString('fa-IR')} تومان`}]:[]),
    ...(inStock?[{key:'inStock',label:'فقط کالاهای موجود'}]:[]),
    ...(onSale?[{key:'onSale',label:'تخفیف‌دار'}]:[]),
    ...(bestSeller?[{key:'bestSeller',label:'پرفروش‌ها'}]:[]),
    ...(newArrival?[{key:'newArrival',label:'تازه‌واردها'}]:[]),
    ...(hasWarranty?[{key:'hasWarranty',label:'دارای گارانتی'}]:[]),
    ...(minRating?[{key:'minRating',label:`امتیاز ${Number(minRating).toLocaleString('fa-IR')} به بالا`}]:[]),
    ...selectedBrands.map(id=>({key:'brands',value:id,label:brands.find(item=>item.id===id)?.name||id}))
  ];
  const visibleBrands=brands.filter(item=>item.name.toLocaleLowerCase().includes(brandSearch.toLocaleLowerCase()));
  const removeBrand=id=>updateQuery('brands',selectedBrands.filter(value=>value!==id).join(','));
  const rangeMinPercent=priceBounds.max===priceBounds.min?0:(minValue-priceBounds.min)/(priceBounds.max-priceBounds.min)*100;
  const rangeMaxPercent=priceBounds.max===priceBounds.min?100:(maxValue-priceBounds.min)/(priceBounds.max-priceBounds.min)*100;
  return <main className="container page catalog-page">
    <div className="breadcrumbs">خانه / <b>{title}</b></div>
    <div className="catalog-heading">
      <div><h1>{title}</h1><p>{data.pagination.total||0} محصول یافت شد</p></div>
      <div className="catalog-tools">
        <button className="filter-toggle" aria-expanded={filtersOpen} aria-controls="catalog-filters" onClick={()=>setFiltersOpen(value=>!value)}><SlidersHorizontal size={17}/> فیلترها{filtersActive&&<b>{activeFilters.length}</b>}</button>
        <SortDropdown value={sort} options={sortOptions} onChange={updateSort}/>
      </div>
    </div>
    {searchPage&&<form className="catalog-search" role="search" onSubmit={event=>{event.preventDefault();updateQuery('q',searchInput.trim())}}>
      <SearchIcon size={20} aria-hidden="true"/>
      <input type="search" value={searchInput} onChange={event=>setSearchInput(event.target.value)} placeholder="جستجو در محصولات..." aria-label="جستجو در محصولات"/>
      <button type="submit" aria-label="جستجو"><SearchIcon size={18}/></button>
    </form>}
    {activeFilters.length>0&&<div className="active-filter-chips" aria-label="فیلترهای فعال">
      {activeFilters.map((filter,index)=><button key={`${filter.key}-${filter.value||index}`} onClick={()=>filter.key==='brands'?removeBrand(filter.value):updateQuery(filter.key,'')}>{filter.label}<span aria-hidden="true">×</span></button>)}
      <button className="clear-active-filters" onClick={clearFilters}>پاک‌کردن همه</button>
    </div>}
    <div className="catalog-layout">
      {filtersMounted&&<button className={`filter-dimmer${filtersClosing?' is-closing':''}`} aria-label="بستن فیلترها" onClick={()=>setFiltersOpen(false)}/>}
      <aside className={`filters${filtersOpen?' is-open':''}${filtersClosing?' is-closing':''}`} id="catalog-filters" aria-label="فیلتر محصولات" role={filtersOpen?'dialog':undefined} aria-modal={filtersOpen||undefined} aria-labelledby="filter-title">
        <div className="filter-drawer-head"><strong id="filter-title"><SlidersHorizontal size={19}/> فیلتر محصولات</strong><button onClick={()=>setFiltersOpen(false)} aria-label="بستن فیلترها">×</button></div>
        <details className="filter-group" open>
          <summary><span><SlidersHorizontal aria-hidden="true"/> محدوده قیمت <small>(تومان)</small></span><ChevronDown aria-hidden="true"/></summary>
          <div className="filter-group-content">
          <div className="price-range" style={{'--range-start':`${rangeMinPercent}%`,'--range-end':`${rangeMaxPercent}%`}}>
            <input aria-label="حداقل قیمت روی بازه" type="range" min={priceBounds.min} max={priceBounds.max} step="10000" value={Math.min(minValue,maxValue)} onChange={event=>setFilterDraft(current=>({...current,minPrice:String(Math.min(Number(event.target.value),maxValue))}))}/>
            <input aria-label="حداکثر قیمت روی بازه" type="range" min={priceBounds.min} max={priceBounds.max} step="10000" value={Math.max(maxValue,minValue)} onChange={event=>setFilterDraft(current=>({...current,maxPrice:String(Math.max(Number(event.target.value),minValue))}))}/>
          </div>
          <div className="price-inputs"><label>از<input type="number" min="0" inputMode="numeric" value={filterDraft.minPrice} onChange={event=>setFilterDraft(current=>({...current,minPrice:event.target.value}))}/></label><label>تا<input type="number" min="0" inputMode="numeric" value={filterDraft.maxPrice} onChange={event=>setFilterDraft(current=>({...current,maxPrice:event.target.value}))}/></label></div>
          <div className="range-hint"><span>{Math.round(minValue).toLocaleString('fa-IR')}</span><span>{Math.round(maxValue).toLocaleString('fa-IR')}</span></div>
          </div>
        </details>
        <details className="filter-group" open>
          <summary><span><Tag aria-hidden="true"/> برندها <small>({filterDraft.brands.length} انتخاب)</small></span><ChevronDown aria-hidden="true"/></summary>
          <div className="filter-group-content">
          <input className="brand-search" type="search" value={brandSearch} onChange={event=>setBrandSearch(event.target.value)} placeholder="جست‌وجوی برند" aria-label="جست‌وجوی برند"/>
          <div className="brand-options">{visibleBrands.map(item=><label key={item.id}><input type="checkbox" checked={filterDraft.brands.includes(item.id)} onChange={event=>setFilterDraft(current=>({...current,brands:event.target.checked?[...current.brands,item.id]:current.brands.filter(id=>id!==item.id)}))}/><span>{item.name}</span><small>{item.country}</small></label>)}</div>
          </div>
        </details>
        <details className="filter-group" open>
          <summary><span><ShieldCheck aria-hidden="true"/> ویژگی‌های خرید</span><ChevronDown aria-hidden="true"/></summary>
          <div className="filter-group-content">
          <label className="check-filter"><input type="checkbox" checked={filterDraft.inStock} onChange={event=>setFilterDraft(current=>({...current,inStock:event.target.checked}))}/> فقط کالاهای موجود</label>
          {!saleOnly&&<label className="check-filter"><input type="checkbox" checked={filterDraft.onSale} onChange={event=>setFilterDraft(current=>({...current,onSale:event.target.checked}))}/> محصولات تخفیف‌دار</label>}
          <label className="check-filter"><input type="checkbox" checked={filterDraft.bestSeller} onChange={event=>setFilterDraft(current=>({...current,bestSeller:event.target.checked}))}/> پرفروش‌ها</label>
          <label className="check-filter"><input type="checkbox" checked={filterDraft.newArrival} onChange={event=>setFilterDraft(current=>({...current,newArrival:event.target.checked}))}/> تازه‌واردها</label>
          <label className="check-filter"><input type="checkbox" checked={filterDraft.hasWarranty} onChange={event=>setFilterDraft(current=>({...current,hasWarranty:event.target.checked}))}/> دارای ضمانت معتبر</label>
          </div>
        </details>
        <details className="filter-group" open>
          <summary><span><Check aria-hidden="true"/> حداقل امتیاز</span><ChevronDown aria-hidden="true"/></summary>
          <div className="filter-group-content">
            <label className="rating-filter-label" htmlFor="minimum-rating">امتیاز کاربران</label>
            <select id="minimum-rating" className="rating-filter" value={filterDraft.minRating} onChange={event=>setFilterDraft(current=>({...current,minRating:event.target.value}))}>
              <option value="">همه امتیازها</option><option value="3">۳ از ۵ و بالاتر</option><option value="4">۴ از ۵ و بالاتر</option><option value="4.5">۴٫۵ از ۵ و بالاتر</option>
            </select>
          </div>
        </details>
        <details className="filter-group" open>
          <summary><span><Layers3 aria-hidden="true"/> دسته‌بندی‌ها</span><ChevronDown aria-hidden="true"/></summary>
          <div className="filter-group-content">
          {categories.map(item=><Link key={item.id} to={`/category/${item.slug}`} className={category===item.slug?'active':''}>{item.name}</Link>)}
          </div>
        </details>
        <div className="filter-actions"><button type="button" className="apply-filters" onClick={applyFilters}>نمایش {data.pagination.total||0} محصول</button><button type="button" className="clear-filters" onClick={clearFilters}>پاک‌کردن همه</button></div>
      </aside>
      <div className="catalog-results">
        {error&&<div className="form-error" role="alert">{error}</div>}
        {loading?<p role="status">در حال بارگذاری محصولات…</p>:<ProductGrid items={data.items}/>}
        {data.pagination.pages>1&&<div className="pagination" aria-label="صفحه‌بندی محصولات">{Array.from({length:data.pagination.pages},(_,index)=><button key={index} aria-current={page===String(index+1)?'page':undefined} className={page===String(index+1)?'active':''} onClick={()=>updateQuery('page',String(index+1))}>{index+1}</button>)}</div>}
      </div>
    </div>
  </main>
}

function ProductDetail(){
  const {slug}=useParams(),[product,setProduct]=useState(null),[relatedProducts,setRelatedProducts]=useState([]),[relatedError,setRelatedError]=useState(''),[qty,setQty]=useState(1),[activeImage,setActiveImage]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState(''),[addingToCart,setAddingToCart]=useState(false);
  const {addToCart,toggleFavorite,toggleCompare,favorites,compare}=useStore();
  useEffect(()=>{let active=true;setProduct(null);setError('');setLoading(true);setActiveImage(0);setQty(1);api.product(slug).then(value=>{if(active)setProduct(value)}).catch(err=>{if(active)setError(err.message)}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[slug]);
  useEffect(()=>{
    if(!product)return;
    let active=true;setRelatedProducts([]);setRelatedError('');
    api.products({category:product.categoryId||'',limit:'8'}).then(result=>{
      if(active)setRelatedProducts(result.items.filter(item=>item.id!==product.id).slice(0,4));
    }).catch(err=>{if(active)setRelatedError(err.message)});
    return()=>{active=false};
  },[product?.id,product?.categoryId]);
  if(loading)return <main className="container page"><p role="status">در حال بارگذاری محصول…</p></main>;
  if(!product)return <main className="container page"><div className="empty-state"><h2>{error==='محصول یافت نشد'?'محصولی یافت نشد':'بارگذاری محصول ممکن نشد'}</h2>{error&&error!=='محصول یافت نشد'&&<p role="alert">{error}</p>}<Link className="primary" to="/products">بازگشت به محصولات</Link></div></main>;
  const images=getProductImages(product),minimum=product.minimumOrderQuantity||1,maximum=Math.min(product.maximumOrderQuantity||99,product.stockQuantity||0),hasReviews=product.reviews?.length>0,favorite=favorites.some(item=>item.id===product.id),comparing=compare.some(item=>item.id===product.id),specifications=Object.entries(product.specifications||{});
  const addProductToCart=async()=>{
    if(addingToCart)return;
    setAddingToCart(true);
    try{await addToCart(product,qty)}
    finally{setAddingToCart(false)}
  };
  return <main className="container page product-page">
    <div className="breadcrumbs">خانه / {product.category} / <b>{product.name}</b></div>
    <div className="product-detail">
      <div className="gallery">
        <div className="main-image"><ProductImage product={product} image={images[activeImage]}/></div>
        {images.length>1&&<div className="gallery-thumbnails" aria-label="تصاویر محصول">{images.map((image,index)=><button key={image} className={index===activeImage?'active':''} aria-label={`نمایش تصویر ${index+1}`} aria-pressed={index===activeImage} onClick={()=>setActiveImage(index)}><ProductImage product={product} image={image}/></button>)}</div>}
      </div>
      <div className="product-info">
        <div className="product-detail-topline"><span className="brand-name">{product.brand||'بدون برند'}</span>{product.demoData&&<span className="demo-product-label">نمونه نمایشی</span>}</div><h1>{product.name}</h1><div className="sku">کد محصول: {product.sku||'ثبت نشده'}</div>
        {hasReviews?<div className="rating" aria-label={`${product.reviews.length} دیدگاه ثبت‌شده`}>★ <span>{product.reviews.length}</span> نظر</div>:<div className="review-empty">هنوز دیدگاهی برای این محصول ثبت نشده است.</div>}
        <p>{product.shortDescription}</p><div className="stock-line">{product.stockQuantity>0?'● موجود در انبار':'● ناموجود'}</div>
        {product.demoData&&<div className="demo-notice compact" role="note"><strong>صرفاً محتوای آزمایشی</strong><span>قیمت، تصویر و مشخصات این کالا واقعی یا تأییدشده نیست.</span></div>}
        <div className="detail-price"><strong>{Number(product.price||0).toLocaleString('fa-IR')} <small>تومان</small></strong>{product.originalPrice>product.price&&<del>{product.originalPrice.toLocaleString('fa-IR')} تومان</del>}</div>
        <div className="warranty"><ShieldCheck/> <span>{product.warranty||'اطلاعات گارانتی ثبت نشده است'}</span></div>
        <div className="product-facts"><span><small>برند</small><b>{product.brand||'—'}</b></span><span><small>مدل</small><b>{product.model||'—'}</b></span><span><small>کشور سازنده</small><b>{product.countryOfOrigin||'—'}</b></span><span><small>موجودی</small><b>{product.stockQuantity>0?`${product.stockQuantity} عدد`:'ناموجود'}</b></span></div>
        {product.quoteOnly?<Link className="add-cart quote" to="/quote">درخواست استعلام قیمت</Link>:<div className="purchase-box"><div className="qty" aria-label="تعداد محصول"><button aria-label="کاهش تعداد" disabled={qty<=minimum} onClick={()=>setQty(value=>Math.max(minimum,value-1))}><Minus/></button><span>{qty}</span><button aria-label="افزایش تعداد" disabled={qty>=maximum} onClick={()=>setQty(value=>Math.min(maximum,value+1))}><Plus/></button></div><button className="add-cart" disabled={!product.stockQuantity||addingToCart} aria-busy={addingToCart} onClick={addProductToCart}>{addingToCart?'در حال افزودن…':product.stockQuantity?'افزودن به سبد خرید':'ناموجود'}</button></div>}
        <div className="detail-actions"><button className={favorite?'is-favorite':''} aria-pressed={favorite} onClick={()=>toggleFavorite(product)}>{favorite?'♥ حذف از علاقه‌مندی':'♡ افزودن به علاقه‌مندی'}</button><button className={comparing?'is-comparing':''} aria-pressed={comparing} onClick={()=>toggleCompare(product)}>{comparing?'✓ در فهرست مقایسه':'⇄ افزودن به مقایسه'}</button><Link to="/compare">مشاهده مقایسه‌ها</Link></div>
      </div>
      <aside className="product-spec-sidebar" aria-label="ویژگی‌ها و مشخصات محصول">
        <section className="product-side-card product-key-features"><h2><Activity size={19}/> ویژگی‌های کلیدی</h2>{specifications.length?<ul>{specifications.slice(0,4).map(([name,value])=><li key={name}><span>{name.replaceAll('_',' ')}</span><strong>{String(value)}</strong></li>)}</ul>:<p>ویژگی فنی ثبت‌شده‌ای برای این محصول وجود ندارد.</p>}</section>
        <section className="product-side-card product-technical-card"><h2><SlidersHorizontal size={19}/> مشخصات فنی</h2><dl><div><dt>برند</dt><dd>{product.brand||'—'}</dd></div><div><dt>مدل</dt><dd>{product.model||'—'}</dd></div><div><dt>کشور سازنده</dt><dd>{product.countryOfOrigin||'—'}</dd></div><div><dt>گارانتی</dt><dd>{product.warranty||'ثبت نشده'}</dd></div>{specifications.slice(0,3).map(([name,value])=><div key={name}><dt>{name.replaceAll('_',' ')}</dt><dd>{String(value)}</dd></div>)}</dl></section>
      </aside>
      <div className="detail-sections"><section><h2>دربارهٔ محصول</h2><p>{product.description||'توضیحات این محصول هنوز ثبت نشده است.'}</p></section><section><h2>محتویات و خدمات</h2><p><b>محتویات بسته:</b> {product.packageContents||'اطلاعاتی ثبت نشده است.'}</p><p><b>گارانتی:</b> {product.warranty||'اطلاعات گارانتی ثبت نشده است.'}</p></section></div>
    </div>
    <section className="related-products"><SectionTitle title="محصولات مرتبط" subtitle="گزینه‌های دیگر از همین دسته"/>{relatedError&&<p className="form-error" role="alert">بارگذاری محصولات مرتبط انجام نشد: {relatedError}</p>}<ProductGrid items={relatedProducts} empty="محصول مرتبط دیگری در این دسته نیست"/></section>
  </main>
}

function Cart(){
  const {cart,cartReady,syncCart,updateQuantity,removeCartItem}=useStore(),[serverCart,setServerCart]=useState(null),[settings,setSettings]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),navigate=useNavigate();
  const cartKey=cart.items.map(item=>`${item.productId}:${item.quantity}`).join('|');
  useEffect(()=>{let active=true;if(!cartReady)return()=>{active=false};setLoading(true);Promise.all([api.settings(),syncCart().then(()=>api.cart(cart.id))]).then(([storeSettings,savedCart])=>{if(active){setSettings(storeSettings);setServerCart(savedCart);setError('')}}).catch(err=>{if(active)setError(err.message)}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[cart.id,cartKey,cartReady]);
  const sourceCart=serverCart?.id===cart.id?serverCart:cart;
  const detailed=sourceCart.items.map(line=>({line,product:line.product})).filter(x=>x.product);
  const subtotal=detailed.reduce((s,x)=>s+x.product.price*x.line.quantity,0);
  const shipping=settings&&subtotal>=settings.freeShippingThreshold?0:settings?.shippingFee||0,total=subtotal+shipping;
  return <main className="container page cart-page"><h1>سبد خرید</h1>{error&&<div className="form-error" role="alert">{error}</div>}{loading?<p role="status">در حال بارگذاری سبد خرید…</p>:detailed.length?<div className="cart-layout"><div className="cart-items">{detailed.map(({line,product})=><div className="cart-item" key={line.productId}><ProductImage product={product}/><div className="cart-item-info"><Link to={`/product/${product.slug}`}>{product.name}</Link><span>{product.sku}</span></div><div className="qty"><button aria-label={`کاهش تعداد ${product.name}`} disabled={line.quantity<=(product.minimumOrderQuantity||1)} onClick={()=>updateQuantity(line.productId,line.quantity-1)}><Minus/></button><span>{line.quantity}</span><button aria-label={`افزایش تعداد ${product.name}`} disabled={line.quantity>=Math.min(product.maximumOrderQuantity||99,product.stockQuantity)} onClick={()=>updateQuantity(line.productId,line.quantity+1)}><Plus/></button></div><strong>{(product.price*line.quantity).toLocaleString('fa-IR')} تومان</strong><button className="remove" aria-label={`حذف ${product.name}`} onClick={()=>removeCartItem(line.productId)}><Trash2/></button></div>)}</div><aside className="cart-summary"><h3>خلاصه خرید</h3><div><span>جمع اقلام</span><b>{subtotal.toLocaleString('fa-IR')} تومان</b></div><div><span>ارسال</span><b>{settings?(shipping?`${shipping.toLocaleString('fa-IR')} تومان`:'رایگان'):'در حال محاسبه…'}</b></div><hr/><div className="total"><span>مبلغ سفارش</span><b>{total.toLocaleString('fa-IR')} تومان</b></div><button className="primary full" disabled={!settings} onClick={()=>navigate('/checkout')}>ادامه فرآیند خرید</button></aside></div>:sourceCart.items.length?<div className="empty-state"><h2>اطلاعات یکی از کالاهای سبد در دسترس نیست</h2><p>سبد را همگام کنید یا با پشتیبانی تماس بگیرید.</p><button className="primary" onClick={()=>navigate('/products')}>بازگشت به محصولات</button></div>:<div className="empty-state"><ShoppingIcon/><h2>سبد خرید شما خالی است</h2><Link className="primary" to="/products">مشاهده محصولات</Link></div>}</main>
}
function ShoppingIcon(){return <Grid3X3/>}

function Checkout(){
  const {cart,cartReady,setCart,notify,syncCart,user,demoMode}=useStore(),[serverCart,setServerCart]=useState(null),[done,setDone]=useState(null),[settings,setSettings]=useState(null),[loadError,setLoadError]=useState(''),[submitting,setSubmitting]=useState(false),[form,setForm]=useState({fullName:'',mobile:'',province:'تهران',city:'تهران',address:'',postalCode:'',notes:''});
  const idempotencyKey=useRef(typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():`checkout-${Date.now()}`);
  const cartKey=cart.items.map(item=>`${item.productId}:${item.quantity}`).join('|');
  useEffect(()=>{let active=true;if(!cartReady||demoMode)return()=>{active=false};Promise.all([api.settings(),syncCart().then(()=>api.cart(cart.id))]).then(([storeSettings,savedCart])=>{if(active){setSettings(storeSettings);setServerCart(savedCart);setLoadError('')}}).catch(error=>{if(active)setLoadError(error.message)});return()=>{active=false}},[cart.id,cartKey,cartReady,demoMode]);
  useEffect(()=>{if(user)setForm(current=>({...current,fullName:current.fullName||user.name,mobile:current.mobile||user.phone,province:current.province||user.profile?.province||'تهران',city:current.city||user.profile?.city||'تهران',address:current.address||user.profile?.address||'',postalCode:current.postalCode||user.profile?.postalCode||''}))},[user?.id]);
  const sourceCart=serverCart?.id===cart.id?serverCart:cart;
  const detailed=sourceCart.items.map(line=>({line,product:line.product})).filter(x=>x.product);
  const subtotal=detailed.reduce((s,x)=>s+x.product.price*x.line.quantity,0),shipping=settings?(subtotal>=settings.freeShippingThreshold?0:settings.shippingFee):0,total=subtotal+shipping;
  const submit=async(e)=>{
    e.preventDefault();
    if(isDemoFrontend){notify('این نسخه فقط برای نمایش است؛ سفارش به سرور ارسال نمی‌شود.','error');return}
    if(demoMode){notify('در حساب نمایشی امکان ثبت سفارش واقعی وجود ندارد','error');return}
    setSubmitting(true);
    try{await syncCart();const order=await api.checkout({cartId:cart.id,customer:form,idempotencyKey:idempotencyKey.current});setDone(order);setCart(c=>({...c,items:[]}));notify('سفارش ثبت شد؛ پرداخت آنلاین فعال نیست')}
    catch(err){notify(err.message,'error')}
    finally{setSubmitting(false)}
  };
  if(done)return <main className="container page success-page"><div className="success-icon"><Check/></div><h1>سفارش ثبت شد</h1><p>پرداخت آنلاین در حال حاضر فعال نیست؛ این سفارش پرداخت‌شده محسوب نمی‌شود.</p><p>شماره پیگیری: <b>{done.number}</b></p><Link className="primary" to={`/track/${done.id}`}>پیگیری سفارش</Link></main>;
  return <main className="container page"><h1>تکمیل سفارش</h1>{loadError&&<div className="form-error" role="alert">{loadError}</div>}<p className="owner-input-note">درگاه پرداخت آنلاین هنوز پیکربندی نشده است. سفارش ثبت می‌شود، اما پرداختی انجام نخواهد شد.</p><form className="checkout-layout" onSubmit={submit}><section className="checkout-form"><h2>اطلاعات تحویل‌گیرنده</h2><div className="form-grid"><label>نام و نام خانوادگی<input required maxLength="120" value={form.fullName} onChange={e=>setForm({...form,fullName:e.target.value})}/></label><label>شماره موبایل<input required inputMode="tel" pattern="09[0-9]{9}" value={form.mobile} onChange={e=>setForm({...form,mobile:e.target.value})}/></label><label>استان<input maxLength="80" value={form.province} onChange={e=>setForm({...form,province:e.target.value})}/></label><label>شهر<input maxLength="80" value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></label><label>کد پستی<input inputMode="numeric" maxLength="10" value={form.postalCode} onChange={e=>setForm({...form,postalCode:e.target.value})}/></label><label className="full">آدرس دقیق<textarea required maxLength="1000" value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label><label className="full">توضیحات سفارش<textarea maxLength="1000" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></label></div><h2>وضعیت پرداخت</h2><div className="payment-option"><span><strong>پرداخت آنلاین غیرفعال</strong><small>پس از فعال‌سازی درگاه، امکان پرداخت اضافه می‌شود.</small></span></div></section><aside className="cart-summary"><h3>خلاصه سفارش</h3>{detailed.map(x=><div key={x.product.id}><span>{x.product.name} × {x.line.quantity}</span><b>{(x.product.price*x.line.quantity).toLocaleString('fa-IR')}</b></div>)}<hr/><div><span>جمع اقلام</span><b>{subtotal.toLocaleString('fa-IR')} تومان</b></div><div><span>ارسال</span><b>{settings?(shipping?`${shipping.toLocaleString('fa-IR')} تومان`:'رایگان'):'در حال محاسبه…'}</b></div><div className="total"><span>مبلغ سفارش</span><b>{total.toLocaleString('fa-IR')} تومان</b></div><button className="primary full" type="submit" disabled={!detailed.length||!settings||Boolean(loadError)||submitting}>{submitting?'در حال ثبت…':'ثبت سفارش (بدون پرداخت آنلاین)'}</button></aside></form></main>
}

function Comparison(){
  const {compare,toggleCompare}=useStore();
  const [onlyDifferences,setOnlyDifferences]=useState(false),[freshItems,setFreshItems]=useState(null),[loading,setLoading]=useState(false),[error,setError]=useState('');
  const idsKey=compare.map(product=>product.id).join(',');
  useEffect(()=>{
    let active=true;
    if(!idsKey){setFreshItems([]);setError('');return()=>{active=false}};
    setLoading(true);setError('');
    api.compareProducts(idsKey.split(',')).then(items=>{if(active)setFreshItems(items)})
      .catch(err=>{if(active){setFreshItems(null);setError(err.message)}})
      .finally(()=>{if(active)setLoading(false)});
    return()=>{active=false};
  },[idsKey]);
  if(!compare.length)return <main className="container page"><div className="empty-state"><GitCompareArrows/><h1>لیست مقایسه خالی است</h1><p>برای مقایسه، از کارت محصول‌ها دکمهٔ مقایسه را انتخاب کنید. حداکثر ۴ محصول.</p><Link className="primary" to="/products">انتخاب محصول</Link></div></main>;
  const liveById=new Map((freshItems||[]).map(product=>[product.id,product]));
  const products=compare.map(product=>freshItems===null?product:liveById.get(product.id)||null);
  const availableProducts=products.filter(Boolean);
  const specs=[...new Set(availableProducts.flatMap(product=>Object.keys(product.specifications||{})))];
  const rows=[
    ['قیمت',product=>`${Number(product.price||0).toLocaleString('fa-IR')} تومان`],
    ['دسته‌بندی',product=>product.category||'—'],
    ['برند',product=>product.brand||'—'],
    ['کد محصول',product=>product.sku||'—'],
    ['موجودی',product=>Number(product.stockQuantity)>0?`موجود (${product.stockQuantity})`:'ناموجود'],
    ['گارانتی',product=>product.warranty||'—'],
    ['کشور سازنده',product=>product.countryOfOrigin||'—'],
    ['توضیح کوتاه',product=>product.shortDescription||'—'],
    ...specs.map(key=>[key.replaceAll('_',' '),product=>product.specifications?.[key]||'—'])
  ];
  const visibleRows=rows.filter(([,value])=>!onlyDifferences||new Set(availableProducts.map(product=>String(value(product)))).size>1);
  const remove=product=>toggleCompare(compare.find(item=>item.id===product.id)||product);
  return <main className="container page comparison-page">
    <div className="comparison-heading"><div><h1>مقایسه محصولات</h1><p>قیمت و مشخصات تازهٔ کالاها از فروشگاه دریافت می‌شود.</p></div><Link to="/products" className="secondary">افزودن محصول</Link></div>
    <div className="comparison-controls"><span>{compare.length} از ۴ محصول</span><label className="difference-toggle"><input type="checkbox" checked={onlyDifferences} disabled={availableProducts.length<2} onChange={event=>setOnlyDifferences(event.target.checked)}/> فقط تفاوت‌ها</label></div>
    {loading&&<p role="status">در حال به‌روزرسانی مشخصات…</p>}{error&&<div className="form-error" role="alert">به‌روزرسانی انجام نشد؛ اطلاعات ذخیره‌شده نمایش داده می‌شود. {error}</div>}
    {products.some(product=>!product)&&<div className="comparison-unavailable">برخی کالاها دیگر در فروشگاه موجود نیستند؛ می‌توانید آن‌ها را از مقایسه حذف کنید.</div>}
    <div className="comparison-scroll"><table className="comparison-table"><thead><tr><th scope="col">ویژگی</th>{products.map((product,index)=><th scope="col" key={compare[index].id}>{product?<div className="comparison-product"><button className="comparison-remove" onClick={()=>remove(compare[index])} aria-label={`حذف ${product.name} از مقایسه`}>حذف</button><ProductImage product={product}/><Link to={`/product/${product.slug}`}>{product.name}</Link></div>:<div className="comparison-unavailable-product"><span>کالا در دسترس نیست</span><button className="comparison-remove" onClick={()=>remove(compare[index])}>حذف</button></div>}</th>)}</tr></thead><tbody>{visibleRows.map(([label,value])=><tr key={label}><th scope="row">{label}</th>{products.map((product,index)=><td key={compare[index].id}>{product?value(product):'—'}</td>)}</tr>)}</tbody></table></div>
    <div className="comparison-cards">{products.map((product,index)=>product?<article className="comparison-card" key={product.id}><div className="comparison-card-head"><ProductImage product={product}/><div><Link to={`/product/${product.slug}`}>{product.name}</Link><strong>{product.price.toLocaleString('fa-IR')} تومان</strong></div><button onClick={()=>remove(compare[index])} aria-label={`حذف ${product.name} از مقایسه`}>حذف</button></div><dl>{visibleRows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value(product)}</dd></div>)}</dl></article>:<article className="comparison-card comparison-missing" key={compare[index].id}><p>این محصول دیگر در فروشگاه موجود نیست.</p><button className="comparison-remove" onClick={()=>remove(compare[index])}>حذف از مقایسه</button></article>)}</div>
  </main>
}

function Finder(){
  const [category,setCategory]=useState('home'),[budget,setBudget]=useState(''),[items,setItems]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(false),[searched,setSearched]=useState(false);
  const run=async()=>{
    const limit=Number(budget);
    if(budget&&(!Number.isFinite(limit)||limit<0)){setError('حد بودجه معتبر نیست');return}
    setLoading(true);setError('');setSearched(true);
    try{const data=await api.products({category,limit:'48'});setItems(data.items.filter(product=>!budget||product.price<=limit).sort((a,b)=>a.price-b.price).slice(0,3))}
    catch(err){setError(err.message);setItems([])}
    finally{setLoading(false)}
  };
  return <main className="container page finder-page"><div className="finder-head"><span>راهنمای انتخاب</span><h1>محصولات متناسب با دسته و بودجه</h1><p>این ابزار صرفاً محصولات را بر اساس فیلترهای انتخابی مرتب می‌کند و جایگزین نظر متخصص نیست.</p></div><div className="wizard"><label>دسته‌بندی انتخابی<select value={category} onChange={e=>setCategory(e.target.value)}><option value="home">تجهیزات خانگی</option><option value="rehab">توانبخشی</option><option value="hospital">تجهیزات بیمارستانی</option></select></label><label>حد بودجه (تومان)<input type="number" min="0" inputMode="numeric" value={budget} onChange={e=>setBudget(e.target.value)} placeholder="مثلاً ۳٬۰۰۰٬۰۰۰"/></label><button className="primary" disabled={loading} onClick={run}>{loading?'در حال بررسی…':'نمایش گزینه‌ها'}</button></div>{error&&<div className="form-error" role="alert">{error}</div>}{loading&&<p role="status">در حال پیدا کردن محصولات…</p>}{searched&&!loading&&<><SectionTitle title="گزینه‌های موجود"/><ProductGrid items={items} empty="محصولی با این شرایط پیدا نشد"/></>}</main>
}

function Quote(){
  const [sent,setSent]=useState(false),[busy,setBusy]=useState(false),[form,setForm]=useState({name:'',phone:'',organization:'',city:'',notes:''});
  const {notify,demoMode}=useStore();
  const submit=async(e)=>{e.preventDefault();if(isDemoFrontend||demoMode){setSent(true);return}setBusy(true);try{await api.quote(form);setSent(true)}catch(err){notify(err.message,'error')}finally{setBusy(false)}};
  if(sent)return <main className="container page success-page"><div className="success-icon"><Check/></div><h1>{isDemoFrontend||demoMode?'نمایش آزمایشی درخواست':'درخواست استعلام ثبت شد'}</h1><p>{isDemoFrontend||demoMode?'در این نسخهٔ نمایشی هیچ اطلاعاتی به سرور ارسال یا ذخیره نمی‌شود.':'همکاران ما در اولین فرصت برای هماهنگی با شما تماس می‌گیرند.'}</p></main>;
  return <main className="container page simple-page"><h1>درخواست استعلام قیمت</h1><form className="checkout-form" onSubmit={submit}><div className="form-grid"><label>نام و نام خانوادگی<input required maxLength="120" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>شماره موبایل<input required inputMode="tel" pattern="09[0-9]{9}" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label><label>نام سازمان<input maxLength="180" value={form.organization} onChange={e=>setForm({...form,organization:e.target.value})}/></label><label>شهر<input maxLength="80" value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></label><label className="full">توضیحات و فهرست موردنیاز<textarea maxLength="3000" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></label></div><button className="primary" disabled={busy}>{busy?'در حال ثبت…':'ثبت درخواست'}</button></form></main>
}

function Auth(){
  const location=useLocation(),navigate=useNavigate(),{signIn,signInDemo}=useStore();
  const [mode,setMode]=useState(()=>location.pathname==='/register'?'register':'login'),[form,setForm]=useState({name:'',phone:'',password:''}),[otp,setOtp]=useState(''),[otpSent,setOtpSent]=useState(false),[otpNotice,setOtpNotice]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[demoBusy,setDemoBusy]=useState(false);
  const enterDemo=async(demoUser,path)=>{setDemoBusy(true);setError('');try{await signInDemo(demoUser);navigate(path,{replace:true})}catch(err){setError(`ورود آزمایشی انجام نشد: ${err.message}`)}finally{setDemoBusy(false)}};
  const submit=async e=>{
    e.preventDefault();setError('');setBusy(true);
    try{
      if(mode==='login'&&isDemoFrontend){
        if(!otpSent){
          if(!/^09\d{9}$/.test(form.phone))throw new Error('شماره موبایل را با قالب ۰۹۱۲۳۴۵۶۷۸۹ وارد کنید');
          setOtpSent(true);setOtpNotice('این نسخه نمایشی پیامک ارسال نمی‌کند. برای ادامه از کد آزمایشی ۱۲۳۴۵۶ استفاده کنید.');
          return;
        }
        if(otp!=='123456')throw new Error('کد یک‌بارمصرف نمایشی نادرست است');
        await signInDemo({...demoCustomer,phone:form.phone});
        navigate('/account',{replace:true});
        return;
      }
      const data=mode==='login'?await api.login(form):await api.register(form);
      signIn(data);navigate('/account',{replace:true});
    }catch(err){setError(err.message)}finally{setBusy(false)}
  };
  return <main className="container page auth-page"><form className="auth-box" onSubmit={submit}><h1>{mode==='login'?'ورود به حساب کاربری':'ثبت‌نام'}</h1>
    {mode==='register'&&<label>نام و نام خانوادگی<input required maxLength="120" autoComplete="name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>}
    {(!otpSent||mode==='register'||!isDemoFrontend)&&<label>شماره موبایل<input required inputMode="tel" autoComplete="tel" pattern="09[0-9]{9}" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label>}
    {mode==='login'&&isDemoFrontend&&otpSent&&<label>کد یک‌بارمصرف<input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength="6" value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,'').slice(0,6))} placeholder="کد ۶ رقمی"/></label>}
    {(mode==='register'||(mode==='login'&&!isDemoFrontend))&&<label>رمز عبور<input required type="password" minLength={mode==='register'?10:1} autoComplete={mode==='login'?'current-password':'new-password'} value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label>}
    {mode==='register'&&<small>برای امنیت حساب، رمز عبور حداقل ۱۰ نویسه باشد.</small>}
    {otpNotice&&mode==='login'&&isDemoFrontend&&<div className="demo-notice" role="status">{otpNotice}</div>}
    {error&&<div className="form-error" role="alert">{error}</div>}<button className="primary full" disabled={busy||demoBusy}>{busy?'در حال بررسی…':mode==='login'?'ورود':'ثبت‌نام'}</button>
    {mode==='login'&&<div className="demo-login-actions"><span>برای آشنایی با سایت</span><button type="button" className="demo-user-login" disabled={demoBusy||busy} onClick={()=>enterDemo(demoCustomer,'/account')}>{demoBusy?'در حال ورود…':'ورود آزمایشی کاربر'}</button><button type="button" className="demo-admin-login" disabled={demoBusy||busy} onClick={()=>enterDemo(demoAdmin,'/admin')}>{demoBusy?'در حال ورود…':'ورود آزمایشی مدیر سایت'}</button><small>حساب‌های نمایشی‌اند؛ اطلاعات واقعی نمایش داده یا تغییر نمی‌کنند.</small></div>}
    <button type="button" className="text-button" onClick={()=>{setMode(mode==='login'?'register':'login');setError('');setOtp('');setOtpSent(false);setOtpNotice('')}}>{mode==='login'?'حساب ندارید؟ ثبت‌نام کنید':'قبلاً ثبت‌نام کرده‌اید؟ ورود'}</button></form></main>
}

function Account(){
  const location=useLocation(),navigate=useNavigate(),{user,demoMode,sessionReady,signOut,notify,signIn,favorites}=useStore();
  const section=location.pathname==='/orders'?'orders':location.pathname==='/account/quotes'?'quotes':location.pathname==='/favorites'?'favorites':'profile';
  const [data,setData]=useState([]),[loading,setLoading]=useState(false),[error,setError]=useState(''),[saving,setSaving]=useState(false);
  const [form,setForm]=useState({name:'',city:'',province:'',postalCode:'',address:''});
  useEffect(()=>{
    if(!user)return;
    setForm({name:user.name||'',city:user.profile?.city||'',province:user.profile?.province||'',postalCode:user.profile?.postalCode||'',address:user.profile?.address||''});
  },[user]);
  useEffect(()=>{
    if(!user||!['orders','quotes'].includes(section)){setData([]);return}
    if(demoMode){
      setData(section==='orders'?demoOrders:demoQuotes);setError('');
      setLoading(false);
      return;
    }
    let active=true;setLoading(true);setError('');
    const request=section==='orders'?api.accountOrders():api.accountQuotes();
    request.then(result=>{if(active)setData(result)}).catch(err=>{if(active)setError(err.message)}).finally(()=>{if(active)setLoading(false)});
    return ()=>{active=false};
  },[user?.id,section,demoMode]);
  const saveProfile=async e=>{
    e.preventDefault();if(demoMode){notify('حساب نمایشی فقط‌خواندنی است','error');return}setSaving(true);setError('');
    try{const result=await api.updateProfile(form);signIn(result);notify('اطلاعات حساب ذخیره شد')}
    catch(err){setError(err.message)}finally{setSaving(false)}
  };
  const logout=async()=>{
    try{await signOut();navigate('/login',{replace:true})}
    catch(err){notify(`خروج از حساب ناموفق بود: ${err.message}`,'error')}
  };
  if(!sessionReady&&!user)return <main className="container page"><p>در حال بررسی نشست…</p></main>;
  if(!user)return <main className="container page"><div className="empty-state"><h1>برای مشاهده حساب وارد شوید</h1><Link className="primary" to="/login">ورود به حساب</Link></div></main>;
  if(demoMode&&user.role!=='demo_customer')return <main className="container page"><div className="empty-state"><h1>این حساب نمایشی مدیر است</h1><Link className="primary" to="/admin">رفتن به پنل نمایشی</Link></div></main>;
  const titles={profile:'اطلاعات حساب',orders:'سفارش‌های من',favorites:'علاقه‌مندی‌ها',quotes:'درخواست‌های استعلام'};
  return <main className="container page account-page"><aside><h3>{user.name}</h3>
    <Link className={section==='profile'?'active':''} to="/account">اطلاعات حساب</Link><Link className={section==='orders'?'active':''} to="/orders">سفارش‌ها</Link>
    <Link className={section==='favorites'?'active':''} to="/favorites">علاقه‌مندی‌ها</Link><Link to="/lists">لیست‌های خرید</Link>
    <Link className={section==='quotes'?'active':''} to="/account/quotes">استعلام‌ها</Link><button onClick={logout}>خروج از حساب</button></aside>
    <section><h1>{titles[section]}</h1>{demoMode&&<div className="demo-notice" role="note"><strong>حساب نمایشی</strong><span>اطلاعات ساختگی است و تغییری در حساب یا سفارش‌های واقعی ثبت نمی‌شود.</span></div>}{error&&<div className="form-error" role="alert">{error}</div>}
      {section==='profile'&&<form className="checkout-form" onSubmit={saveProfile}><fieldset disabled={demoMode} className="demo-fieldset"><div className="form-grid">
        <label>نام و نام خانوادگی<input required maxLength="120" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
        <label>شماره موبایل<input value={user.phone} readOnly aria-readonly="true"/></label>
        <label>استان<input maxLength="80" value={form.province} onChange={e=>setForm({...form,province:e.target.value})}/></label>
        <label>شهر<input maxLength="80" value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></label>
        <label>کد پستی<input inputMode="numeric" maxLength="10" value={form.postalCode} onChange={e=>setForm({...form,postalCode:e.target.value})}/></label>
        <label className="full">نشانی پیش‌فرض<textarea maxLength="1000" value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label>
      </div></fieldset><button className="primary" disabled={saving||demoMode}>{demoMode?'حساب نمایشی فقط‌خواندنی است':saving?'در حال ذخیره…':'ذخیره اطلاعات'}</button></form>}
      {section==='favorites'&&<ProductGrid items={favorites} empty="هنوز محصولی به علاقه‌مندی اضافه نکرده‌اید"/>}
      {section==='orders'&&(loading?<p>در حال دریافت سفارش‌ها…</p>:data.length?<div className="account-cards">{data.map(order=><article key={order.id}><b>{order.number}</b><span>{order.status}</span><span>{order.total.toLocaleString('fa-IR')} تومان · {new Date(order.createdAt).toLocaleDateString('fa-IR')}</span><small>{order.items.map(item=>`${item.name} × ${item.quantity}`).join('، ')}</small></article>)}</div>:<div className="empty-state"><p>سفارشی در حساب شما ثبت نشده است.</p><Link className="primary" to="/products">مشاهده محصولات</Link></div>)}
      {section==='quotes'&&(loading?<p>در حال دریافت درخواست‌ها…</p>:data.length?<div className="account-cards">{data.map(quote=><article key={quote.id}><b>درخواست {quote.id.slice(-8)}</b><span>{quote.status}</span><small>{quote.notes||'بدون توضیحات'}</small><small>{new Date(quote.createdAt).toLocaleDateString('fa-IR')}</small></article>)}</div>:<div className="empty-state"><p>درخواستی ثبت نشده است.</p><Link className="primary" to="/quote">ثبت درخواست استعلام</Link></div>)}
    </section>
  </main>
}

function Favorites(){
  const {favorites}=useStore();
  return <main className="container page"><h1>محصولات علاقه‌مندی</h1><ProductGrid items={favorites} empty="هنوز محصولی به علاقه‌مندی اضافه نکرده‌اید"/></main>
}

function ShoppingLists(){
  const {user,demoMode,sessionReady,notify}=useStore(),[lists,setLists]=useState([]),[name,setName]=useState(''),[loading,setLoading]=useState(false),[error,setError]=useState('');
  const load=useCallback(async()=>{setLoading(true);setError('');try{setLists(await api.shoppingLists())}catch(err){setError(err.message)}finally{setLoading(false)}},[]);
  useEffect(()=>{if(!user)return;if(demoMode){setLists(demoLists);return}load()},[user?.id,load,demoMode]);
  const create=async event=>{
    event.preventDefault();if(demoMode){notify('حساب نمایشی فقط‌خواندنی است','error');return}setError('');
    try{await api.createShoppingList(name||'لیست خرید');setName('');await load();notify('لیست خرید ایجاد شد')}
    catch(err){setError(err.message)}
  };
  const remove=async id=>{if(demoMode)return;try{await api.deleteShoppingList(id);await load()}catch(err){setError(err.message)}};
  if(!sessionReady&&!user)return <main className="container page"><p>در حال بررسی نشست…</p></main>;
  if(!user)return <main className="container page"><div className="empty-state"><h1>برای مدیریت لیست‌های خرید وارد شوید</h1><Link className="primary" to="/login">ورود به حساب</Link></div></main>;
  return <main className="container page simple-page"><h1>لیست‌های خرید</h1>{demoMode&&<div className="demo-notice" role="note"><strong>حساب نمایشی</strong><span>این فهرست ساختگی و فقط‌خواندنی است.</span></div>}{error&&<div className="form-error" role="alert">{error}</div>}
    {!demoMode&&<form className="track-form" onSubmit={create}><input aria-label="نام لیست" maxLength="120" value={name} onChange={e=>setName(e.target.value)} placeholder="نام لیست جدید"/><button className="primary">ایجاد لیست</button></form>}
    {loading?<p>در حال بارگذاری…</p>:lists.length?<div className="account-cards">{lists.map(list=><article key={list.id}><b>{list.name}</b><span>{list.items?.length||0} کالا</span>{!demoMode&&<button className="text-button" onClick={()=>remove(list.id)}>حذف لیست</button>}</article>)}</div>:<p>هنوز لیستی ایجاد نکرده‌اید.</p>}
  </main>
}

function Track(){
  const {id}=useParams(),[searchParams]=useSearchParams(),{user}=useStore();
  const [order,setOrder]=useState(null),[code,setCode]=useState(id||searchParams.get('id')||''),[phone,setPhone]=useState(user?.phone||''),[error,setError]=useState(''),[loading,setLoading]=useState(false);
  const find=async e=>{
    e?.preventDefault();setError('');setLoading(true);
    try{setOrder(await api.track(code.trim(),phone.trim()))}
    catch(err){setError(err.message);setOrder(null)}
    finally{setLoading(false)}
  };
  useEffect(()=>{if(user?.phone&&!phone)setPhone(user.phone)},[user?.phone]);
  useEffect(()=>{if(id&&phone)find()},[id]);
  return <main className="container page simple-page"><h1>پیگیری سفارش</h1><form className="track-form" onSubmit={find}>
    <input required value={code} onChange={e=>setCode(e.target.value)} placeholder="شماره سفارش" aria-label="شماره سفارش"/>
    <input required inputMode="tel" pattern="09[0-9]{9}" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="شماره موبایل ثبت‌شده" aria-label="شماره موبایل ثبت‌شده"/>
    <button className="primary" disabled={loading}>{loading?'در حال بررسی…':'پیگیری'}</button></form>
    {error&&<div className="form-error" role="alert">{error}</div>}
    {order&&<div className="order-detail"><h2>سفارش {order.number}</h2><div className="status-pill">{order.status}</div><div className="timeline">{order.timeline.map((item,index)=><div key={index}><b>{item.status}</b><small>{new Date(item.date).toLocaleDateString('fa-IR')}</small></div>)}</div><h3>اقلام سفارش</h3>{order.items.map(item=><p key={item.productId}>{item.name} × {item.quantity}</p>)}<strong>مبلغ نهایی: {order.total.toLocaleString('fa-IR')} تومان</strong></div>}
  </main>
}

function DemoAdminPanel({onExit}){
  const [section,setSection]=useState('dashboard');
  const [products,setProducts]=useState(demoProducts),[catalogError,setCatalogError]=useState('');
  const nav=[['dashboard','نمای کلی'],['products','محصولات'],['orders','سفارش‌های نمونه'],['quotes','استعلام‌های نمونه']];
  const paidOrders=demoOrders.length;
  useEffect(()=>{
    let active=true;
    const load=async()=>{
      try{
        const first=await api.products({limit:'48',page:'1'});
        const pages=await Promise.all(Array.from({length:Math.max(0,first.pagination.pages-1)},(_,index)=>api.products({limit:'48',page:String(index+2)})));
        const samples=[...first.items,...pages.flatMap(page=>page.items)].filter(product=>product.demoData);
        if(active&&samples.length){setProducts(samples);setCatalogError('')}
        else if(active)setCatalogError('محصول نمایشی در کاتالوگ پیدا نشد؛ چند نمونهٔ ثابت نمایش داده می‌شود.');
      }catch(error){if(active)setCatalogError(`کاتالوگ آنلاین بارگذاری نشد؛ چند نمونهٔ ثابت نمایش داده می‌شود: ${error.message}`)}
    };
    load();
    return()=>{active=false};
  },[]);
  return <main className="admin-page demo-admin-page">
    <aside><div className="admin-brand">تجهیزات پزشکی سینا · دمو</div>{nav.map(([key,label])=><button key={key} className={section===key?'active':''} onClick={()=>setSection(key)}>{label}</button>)}<button onClick={onExit}>خروج از دمو</button></aside>
    <section>
      <div className="demo-notice" role="note"><strong>پنل نمایشی</strong><span>جایگاه منتخب و فرصت ویژه فقط در همین مرورگر ذخیره می‌شود؛ سفارش‌ها و کاربران واقعی در دسترس نیستند.</span></div>
      <h1>{nav.find(item=>item[0]===section)?.[1]}</h1>
      {catalogError&&<div className="demo-notice" role="status">{catalogError}</div>}
      {section==='dashboard'&&<><div className="admin-stats">{[[products.length,'محصول نمایشی'],[paidOrders,'سفارش نمایشی'],[demoQuotes.length,'استعلام نمایشی'],[0,'کاربر واقعی قابل مشاهده']].map(([value,label])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><h2>سفارش‌های نمونه</h2><DemoOrderTable/></>}
      {section==='products'&&<div className="admin-table"><table><thead><tr><th>تصویر</th><th>محصول</th><th>کد نمایشی</th><th>قیمت نمایشی</th><th>موجودی</th><th>جایگاه نمایشی</th></tr></thead><tbody>{products.map(product=><tr key={product.id}><td><ProductImage product={product}/></td><td>{product.name}</td><td>{product.sku}</td><td>{Number(product.price||0).toLocaleString('fa-IR')} تومان</td><td>{product.stockQuantity}</td><td><button type="button" aria-pressed={Boolean(product.featured)} onClick={async()=>{try{const updated=await api.updateProduct(product.id,{featured:!product.featured});setProducts(items=>items.map(item=>item.id===updated.id?updated:item))}catch(err){setCatalogError(err.message)}}}>{product.featured?'حذف از منتخب‌ها':'پیشنهاد منتخب'}</button><button type="button" aria-pressed={Boolean(product.onSale)} onClick={async()=>{try{const updated=await api.updateProduct(product.id,{onSale:!product.onSale});setProducts(items=>items.map(item=>item.id===updated.id?updated:item))}catch(err){setCatalogError(err.message)}}}>{product.onSale?'حذف از فرصت‌ها':'فرصت ویژه'}</button></td></tr>)}</tbody></table></div>}
      {section==='orders'&&<DemoOrderTable/>}
      {section==='quotes'&&<div className="account-cards">{demoQuotes.map(quote=><article key={quote.id}><b>درخواست نمایشی</b><span>{quote.status}</span><small>{quote.notes}</small></article>)}</div>}
    </section>
  </main>
}

function DemoOrderTable(){
  return <div className="admin-table"><table><thead><tr><th>شماره نمونه</th><th>اقلام</th><th>مبلغ نمایشی</th><th>وضعیت</th></tr></thead><tbody>{demoOrders.map(order=><tr key={order.id}><td>{order.number}</td><td>{order.items.map(item=>item.name).join('، ')}</td><td>{order.total.toLocaleString('fa-IR')} تومان</td><td>{order.status}</td></tr>)}</tbody></table></div>
}

function Admin(){
  const {section:routeSection='dashboard'}=useParams(),navigate=useNavigate(),{user,demoMode,sessionReady,signIn,signOut,notify}=useStore();
  const [phone,setPhone]=useState(''),[password,setPassword]=useState(''),[loginError,setLoginError]=useState(''),[busy,setBusy]=useState(false);
  const [stats,setStats]=useState(null),[orders,setOrders]=useState([]),[products,setProducts]=useState([]),[categories,setCategories]=useState([]),[brands,setBrands]=useState([]),[quotes,setQuotes]=useState([]),[users,setUsers]=useState([]),[settings,setSettings]=useState(null);
  const [loading,setLoading]=useState(false),[error,setError]=useState(''),[productForm,setProductForm]=useState({name:'',sku:'',slug:'',categoryId:'',brandId:'',brand:'',price:'',originalPrice:'',stockQuantity:'',shortDescription:'',description:'',imagesText:'',warranty:'',published:true,featured:false,onSale:false}),[editingProduct,setEditingProduct]=useState(null),[categoryForm,setCategoryForm]=useState({name:'',slug:'',description:''}),[brandForm,setBrandForm]=useState({name:'',slug:'',country:''});
  const section=routeSection||'dashboard';
  const load=useCallback(async()=>{
    if(!user||!['admin','super_admin'].includes(user.role))return;
    setLoading(true);setError('');
    try{
      if(section==='dashboard'){const [nextStats,nextOrders]=await Promise.all([api.adminStats(),api.adminOrders()]);setStats(nextStats);setOrders(nextOrders)}
      if(section==='products'){const [result,categoryList,brandList]=await Promise.all([api.adminProducts(),api.adminCategories(),api.adminBrands()]);setProducts(result.items);setCategories(categoryList);setBrands(brandList)}
      if(section==='orders')setOrders(await api.adminOrders());
      if(section==='quotes')setQuotes(await api.adminQuotes());
      if(section==='categories')setCategories(await api.adminCategories());
      if(section==='brands')setBrands(await api.adminBrands());
      if(section==='settings')setSettings(await api.settings());
      if(section==='users')setUsers(await api.adminUsers());
    }catch(err){setError(err.message)}finally{setLoading(false)}
  },[user?.id,user?.role,section]);
  useEffect(()=>{load()},[load]);
  const login=async e=>{
    e.preventDefault();setBusy(true);setLoginError('');
    try{
      const data=await api.login({phone,password});
      if(!['admin','super_admin'].includes(data.user.role)){await api.logout();throw new Error('این حساب دسترسی مدیریت ندارد')}
      signIn(data);
    }catch(err){setLoginError(err.message)}finally{setBusy(false)}
  };
  const saveProduct=async e=>{
    e.preventDefault();setError('');
    try{
      const body={...productForm,price:Number(productForm.price),originalPrice:Number(productForm.originalPrice||productForm.price),stockQuantity:Number(productForm.stockQuantity),images:productForm.imagesText.split(/\r?\n/).map(value=>value.trim()).filter(Boolean)};
      if(editingProduct)await api.updateProduct(editingProduct.id,body);else await api.createProduct(body);
      setEditingProduct(null);setProductForm({name:'',sku:'',slug:'',categoryId:'',brandId:'',brand:'',price:'',originalPrice:'',stockQuantity:'',shortDescription:'',description:'',imagesText:'',warranty:'',published:true,featured:false,onSale:false});await load();notify('محصول ذخیره شد');
    }catch(err){setError(err.message)}
  };
  const startEditing=product=>{
    setEditingProduct(product);
    setProductForm({...product,imagesText:(product.images||[]).join('\n')});
    window.scrollTo({top:0,behavior:'smooth'});
  };
  const saveOrderStatus=async(order,status)=>{
    try{await api.updateOrderStatus(order.id,status);await load();notify('وضعیت سفارش به‌روزرسانی شد')}
    catch(err){setError(err.message)}
  };
  const addCategory=async e=>{
    e.preventDefault();
    try{await api.createCategory(categoryForm);setCategoryForm({name:'',slug:'',description:''});await load();notify('دسته‌بندی ایجاد شد')}
    catch(err){setError(err.message)}
  };
  const addBrand=async e=>{
    e.preventDefault();
    try{await api.createBrand(brandForm);setBrandForm({name:'',slug:'',country:''});await load();notify('برند ایجاد شد')}
    catch(err){setError(err.message)}
  };
  const saveSettings=async e=>{
    e.preventDefault();
    try{await api.updateSettings({...settings,shippingFee:Number(settings.shippingFee),freeShippingThreshold:Number(settings.freeShippingThreshold)});await load();notify('تنظیمات ذخیره شد')}
    catch(err){setError(err.message)}
  };
  if(demoMode&&user?.role==='demo_admin')return <DemoAdminPanel onExit={()=>signOut().then(()=>navigate('/login')).catch(err=>notify(err.message,'error'))}/>;
  if(!sessionReady&&!user)return <main className="container page"><p>در حال بررسی نشست مدیر…</p></main>;
  if(!user)return <main className="container page auth-page"><form className="auth-box" onSubmit={login}><h1>ورود مدیر فروشگاه</h1>
    <label>شماره موبایل مدیر<input required inputMode="tel" autoComplete="username" pattern="09[0-9]{9}" value={phone} onChange={e=>setPhone(e.target.value)}/></label>
    <label>رمز عبور مدیر<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label>
    {loginError&&<div className="form-error" role="alert">{loginError}</div>}<button className="primary full" disabled={busy}>{busy?'در حال ورود…':'ورود به پنل مدیریت'}</button></form></main>;
  if(!['admin','super_admin'].includes(user.role))return <main className="container page"><div className="empty-state"><h1>این حساب دسترسی مدیریت ندارد</h1><button className="primary" onClick={()=>signOut().then(()=>navigate('/admin')).catch(err=>setError(err.message))}>خروج از حساب مشتری</button></div></main>;
  const nav=[['dashboard','نمای کلی'],['products','محصولات'],['orders','سفارش‌ها'],['quotes','استعلام‌ها'],['categories','دسته‌بندی‌ها'],['brands','برندها'],['users','کاربران'],['settings','تنظیمات']];
  const field=(label,key,type='text')=><label key={key}>{label}<input required={['name','sku','slug','price','stockQuantity'].includes(key)} min={type==='number'?'0':undefined} step={type==='number'?'1':undefined} type={type} value={productForm?.[key]??''} onChange={e=>setProductForm({...productForm,[key]:e.target.value})}/></label>;
  return <main className="admin-page"><aside><div className="admin-brand">تجهیزات پزشکی سینا</div>{nav.map(([key,label])=><Link key={key} className={section===key?'active':''} to={key==='dashboard'?'/admin':`/admin/${key}`}>{label}</Link>)}<button onClick={()=>signOut().then(()=>navigate('/admin')).catch(err=>setError(err.message))}>خروج مدیر</button></aside>
    <section><h1>{nav.find(item=>item[0]===section)?.[1]||'داشبورد مدیریت'}</h1>{error&&<div className="form-error" role="alert">{error}</div>}{loading&&<p>در حال بارگذاری…</p>}
      {section==='dashboard'&&stats&&<><div className="admin-stats">{[[stats.todayOrders,'سفارش امروز'],[stats.todaySales.toLocaleString('fa-IR'),'فروش پرداخت‌شده امروز'],[stats.monthlySales.toLocaleString('fa-IR'),'فروش پرداخت‌شده ماه'],[stats.totalProducts,'کل محصولات'],[stats.lowStock,'کمبود موجودی'],[stats.pendingOrders,'سفارش در جریان'],[stats.pendingQuotes,'استعلام جدید'],[stats.totalCustomers,'کل مشتریان']].map(([value,label])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><h2>آخرین سفارش‌ها</h2><div className="admin-table"><table><thead><tr><th>شماره</th><th>مشتری</th><th>مبلغ</th><th>وضعیت</th></tr></thead><tbody>{orders.slice(0,8).map(order=><tr key={order.id}><td>{order.number}</td><td>{order.customer.fullName}</td><td>{order.total.toLocaleString('fa-IR')} تومان</td><td>{order.status}</td></tr>)}</tbody></table></div></>}
      {section==='products'&&<><form className="checkout-form" onSubmit={saveProduct}><h2>{editingProduct?'ویرایش محصول':'افزودن محصول'}</h2><div className="form-grid">
        {field('نام محصول','name')}{field('کد محصول','sku')}{field('نامک','slug')}
        <label>دسته‌بندی<select value={productForm?.categoryId||''} onChange={e=>setProductForm({...productForm,categoryId:e.target.value})}><option value="">انتخاب کنید</option>{categories.map(category=><option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <label>برند ثبت‌شده<select value={productForm?.brandId||''} onChange={e=>setProductForm({...productForm,brandId:e.target.value,brand:brands.find(item=>item.id===e.target.value)?.name||productForm.brand})}><option value="">بدون برند ثبت‌شده</option>{brands.map(brand=><option key={brand.id} value={brand.id}>{brand.name}</option>)}</select></label>
        {field('نام برند (در صورت نیاز)','brand')}{field('قیمت (تومان)','price','number')}{field('قیمت پیشین','originalPrice','number')}{field('موجودی','stockQuantity','number')}
        <label className="full">توضیح کوتاه<textarea maxLength="500" value={productForm?.shortDescription||''} onChange={e=>setProductForm({...productForm,shortDescription:e.target.value})}/></label>
        <label className="full">توضیحات<textarea maxLength="10000" value={productForm?.description||''} onChange={e=>setProductForm({...productForm,description:e.target.value})}/></label>
        <label className="full">نشانی تصویرها (هر نشانی در یک خط)<textarea value={productForm?.imagesText||''} onChange={e=>setProductForm({...productForm,imagesText:e.target.value})}/></label>
        <label className="full">گارانتی<textarea maxLength="1000" value={productForm?.warranty||''} onChange={e=>setProductForm({...productForm,warranty:e.target.value})}/></label>
        <label><input type="checkbox" checked={productForm?.published!==false} onChange={e=>setProductForm({...productForm,published:e.target.checked})}/> انتشار محصول</label>
        <label><input type="checkbox" checked={Boolean(productForm?.featured)} onChange={e=>setProductForm({...productForm,featured:e.target.checked})}/> نمایش در پیشنهادهای منتخب</label>
        <label><input type="checkbox" checked={Boolean(productForm?.onSale)} onChange={e=>setProductForm({...productForm,onSale:e.target.checked})}/> نمایش در فرصت‌های ویژه</label>
      </div><button className="primary">{editingProduct?'ذخیره تغییرات':'ایجاد محصول'}</button>{editingProduct&&<button type="button" className="text-button" onClick={()=>{setProductForm({name:'',sku:'',slug:'',categoryId:'',brandId:'',brand:'',price:'',originalPrice:'',stockQuantity:'',shortDescription:'',description:'',imagesText:'',warranty:'',published:true,featured:false,onSale:false});setEditingProduct(null)}}>انصراف</button>}</form>
        <div className="admin-table"><table><thead><tr><th>محصول</th><th>موجودی</th><th>قیمت</th><th>وضعیت</th><th>عملیات</th></tr></thead><tbody>{products.map(product=><tr key={product.id}><td>{product.name}</td><td>{product.stockQuantity}</td><td>{product.price.toLocaleString('fa-IR')}</td><td>{product.published?'منتشرشده':'پیش‌نویس'}</td><td><button onClick={()=>startEditing(product)}>ویرایش</button>{product.published&&<button onClick={async()=>{if(window.confirm('محصول از فروش خارج شود؟')){try{await api.deleteProduct(product.id);await load()}catch(err){setError(err.message)}}}}>غیرفعال‌کردن</button>}</td></tr>)}</tbody></table></div></>}
      {section==='orders'&&<div className="admin-table"><table><thead><tr><th>شماره / مشتری</th><th>مبلغ</th><th>وضعیت</th><th>به‌روزرسانی</th></tr></thead><tbody>{orders.map(order=><tr key={order.id}><td>{order.number}<br/>{order.customer.fullName} · {order.customer.mobile}</td><td>{order.total.toLocaleString('fa-IR')} تومان</td><td>{order.status}<br/><small>{order.payment.status==='not_configured'?'پرداخت آنلاین پیکربندی نشده':'پرداخت‌شده'}</small></td><td><select value={order.status} onChange={e=>saveOrderStatus(order,e.target.value)}>{['در انتظار پرداخت','در حال پردازش','ارسال شده','تحویل شده','لغو شده'].map(status=><option key={status}>{status}</option>)}</select></td></tr>)}</tbody></table></div>}
      {section==='quotes'&&<div className="admin-table"><table><thead><tr><th>نام و سازمان</th><th>تماس</th><th>شرح درخواست</th><th>وضعیت</th></tr></thead><tbody>{quotes.map(quote=><tr key={quote.id}><td>{quote.name}<br/>{quote.organization}</td><td>{quote.phone}</td><td>{quote.notes||'—'}</td><td><select value={quote.status} onChange={async e=>{try{await api.updateQuoteStatus(quote.id,e.target.value);await load()}catch(err){setError(err.message)}}}>{['جدید','در حال پیگیری','پاسخ داده شد','بسته شد'].map(status=><option key={status}>{status}</option>)}</select></td></tr>)}</tbody></table></div>}
      {section==='categories'&&<><form className="track-form" onSubmit={addCategory}><input required placeholder="نام دسته‌بندی" value={categoryForm.name} onChange={e=>setCategoryForm({...categoryForm,name:e.target.value})}/><input required placeholder="نامک لاتین" value={categoryForm.slug} onChange={e=>setCategoryForm({...categoryForm,slug:e.target.value})}/><button className="primary">افزودن</button></form><div className="admin-table"><table><thead><tr><th>نام دسته</th><th>نامک</th><th>نمایش</th><th>عملیات</th></tr></thead><tbody>{categories.map(category=><tr key={category.id}><td><input aria-label={`نام ${category.name}`} value={category.name} onChange={e=>setCategories(items=>items.map(item=>item.id===category.id?{...item,name:e.target.value}:item))}/></td><td><input aria-label={`نامک ${category.name}`} value={category.slug} onChange={e=>setCategories(items=>items.map(item=>item.id===category.id?{...item,slug:e.target.value}:item))}/></td><td>{category.visible===false?'پنهان':'نمایش'}</td><td><button onClick={async()=>{try{await api.updateCategory(category.id,category);await load()}catch(err){setError(err.message)}}}>ذخیره</button><button onClick={async()=>{if(window.confirm('این دسته حذف شود؟')){try{await api.deleteCategory(category.id);await load()}catch(err){setError(err.message)}}}}>حذف</button></td></tr>)}</tbody></table></div></>}
      {section==='brands'&&<><form className="track-form" onSubmit={addBrand}><input required placeholder="نام برند" value={brandForm.name} onChange={e=>setBrandForm({...brandForm,name:e.target.value})}/><input required placeholder="نامک لاتین" value={brandForm.slug} onChange={e=>setBrandForm({...brandForm,slug:e.target.value})}/><input placeholder="کشور سازنده" value={brandForm.country} onChange={e=>setBrandForm({...brandForm,country:e.target.value})}/><button className="primary">افزودن برند</button></form><div className="admin-table"><table><thead><tr><th>نام برند</th><th>نامک</th><th>کشور</th><th>نمایش</th><th>عملیات</th></tr></thead><tbody>{brands.map(brand=><tr key={brand.id}><td><input aria-label={`نام برند ${brand.name}`} value={brand.name} onChange={e=>setBrands(items=>items.map(item=>item.id===brand.id?{...item,name:e.target.value}:item))}/></td><td><input aria-label={`نامک برند ${brand.name}`} value={brand.slug} onChange={e=>setBrands(items=>items.map(item=>item.id===brand.id?{...item,slug:e.target.value}:item))}/></td><td><input aria-label={`کشور برند ${brand.name}`} value={brand.country||''} onChange={e=>setBrands(items=>items.map(item=>item.id===brand.id?{...item,country:e.target.value}:item))}/></td><td>{brand.visible===false?'پنهان':'نمایش'}</td><td><button onClick={async()=>{try{await api.updateBrand(brand.id,brand);await load()}catch(err){setError(err.message)}}}>ذخیره</button><button onClick={async()=>{if(window.confirm('این برند از فهرست عمومی پنهان شود؟')){try{await api.deleteBrand(brand.id);await load()}catch(err){setError(err.message)}}}}>پنهان‌کردن</button></td></tr>)}</tbody></table></div></>}
      {section==='settings'&&settings&&<form className="checkout-form" onSubmit={saveSettings}><div className="form-grid">
        <label>نام فروشگاه<input required value={settings.name||''} onChange={e=>setSettings({...settings,name:e.target.value})}/></label>
        <label>تلفن پشتیبانی<input value={settings.phone||''} onChange={e=>setSettings({...settings,phone:e.target.value})}/></label>
        <label>هزینه ارسال (تومان)<input required type="number" min="0" value={settings.shippingFee} onChange={e=>setSettings({...settings,shippingFee:e.target.value})}/></label>
        <label>حد ارسال رایگان (تومان)<input required type="number" min="0" value={settings.freeShippingThreshold} onChange={e=>setSettings({...settings,freeShippingThreshold:e.target.value})}/></label>
        <label className="full">نشانی فروشگاه<textarea value={settings.address||''} onChange={e=>setSettings({...settings,address:e.target.value})}/></label>
      </div><button className="primary">ذخیره تنظیمات</button></form>}
      {section==='users'&&<div className="admin-table"><table><thead><tr><th>نام</th><th>موبایل</th><th>نقش</th><th>وضعیت</th><th>ثبت‌نام</th><th>عملیات</th></tr></thead><tbody>{users.map(item=><tr key={item.id}><td>{item.name}</td><td>{item.phone}</td><td>{item.role}</td><td>{item.active?'فعال':'غیرفعال'}</td><td>{new Date(item.createdAt).toLocaleDateString('fa-IR')}</td><td>{item.id!==user.id&&<button onClick={async()=>{try{await api.updateUserActive(item.id,!item.active);await load()}catch(err){setError(err.message)}}}>{item.active?'غیرفعال‌کردن':'فعال‌کردن'}</button>}</td></tr>)}</tbody></table></div>}
    </section></main>
}

function StaticPage({title,children}){return <main className="container page static-page"><h1>{title}</h1><div>{children||<p className="owner-input-note">محتوای این صفحه برای انتشار به اطلاعات تأییدشده از مدیریت فروشگاه نیاز دارد. تا زمان دریافت آن، شرایط یا تعهدی در این بخش اعلام نمی‌شود.</p>}</div></main>}
function AboutPage(){
  const features=[
    {Icon:SearchIcon,title:'پیدا کردن ساده‌تر',text:'جست‌وجو و دسته‌بندی محصولات کمک می‌کند گزینه‌های مرتبط را راحت‌تر پیدا کنید.'},
    {Icon:GitCompareArrows,title:'مقایسه پیش از انتخاب',text:'امکان بررسی و مقایسه اطلاعات ثبت‌شدهٔ محصولات برای تصمیم‌گیری آگاهانه‌تر فراهم شده است.'},
    {Icon:Headphones,title:'راه ارتباطی روشن',text:'برای پرسش دربارهٔ مدل، مشخصات یا موجودی می‌توانید از راه‌های تماس درج‌شده استفاده کنید.'},
    {Icon:ShieldCheck,title:'اطلاعات با احتیاط',text:'مشخصات محصول جایگزین نظر پزشک یا متخصص تجهیزات پزشکی نیست؛ اطلاعات نهایی را با برچسب و دفترچهٔ سازنده تطبیق دهید.'}
  ];
  return <main className="container page content-page about-page" dir="rtl">
    <header className="content-page-hero">
      <span className="content-eyebrow">آشنایی با فروشگاه</span>
      <h1>دربارهٔ تجهیزات پزشکی سینا</h1>
      <p>تجهیزات پزشکی سینا بستری برای آشنایی و جست‌وجوی گروهی از محصولات مراقبت خانگی، سنجش سلامت، معاینه و تجهیزات پزشکی است. هدف این صفحه کمک به دسترسی روشن‌تر به اطلاعات محصولات و راه‌های ارتباط با فروشگاه است.</p>
    </header>
    <section className="content-panel">
      <h2>چه امکاناتی در سایت در دسترس است؟</h2>
      <div className="content-feature-grid">{features.map(({Icon,title,text})=><article className="content-feature-card" key={title}><span className="content-icon"><Icon size={21}/></span><h3>{title}</h3><p>{text}</p></article>)}</div>
    </section>
    <section className="content-panel content-purpose">
      <h2>انتخاب آگاهانه، با اطلاعات کافی</h2>
      <p>در صفحهٔ هر کالا می‌توانید مشخصات ثبت‌شده را ببینید و از ابزارهایی مانند علاقه‌مندی‌ها، سبد خرید و مقایسه استفاده کنید. برای کاربردهای درمانی، انتخاب وسیله را با پزشک یا کارشناس مربوطه هماهنگ کنید؛ توضیحات وب‌سایت به‌تنهایی توصیهٔ پزشکی محسوب نمی‌شود.</p>
      <p className="content-notice">توجه: نسخهٔ فعلی فرانت‌اند در حالت نمایشی اجرا می‌شود؛ پیش از ثبت سفارش، پرداخت یا اتکا به موجودی و شرایط ارسال، فعال‌بودن این خدمات را از فروشگاه استعلام کنید.</p>
    </section>
    <div className="content-page-cta"><div><strong>پرسشی دربارهٔ یک محصول دارید؟</strong><span>برای راهنمایی دربارهٔ مشخصات یا استعلام، با ما در ارتباط باشید.</span></div><Link className="primary" to="/contact">راه‌های تماس <ArrowLeft size={17}/></Link></div>
  </main>
}
function ContactPage(){
  const phones=[{number:'09911749536',display:'۰۹۹۱۱۷۴۹۵۳۶'},{number:'09916407642',display:'۰۹۹۱۶۴۰۷۶۴۲'}];
  return <main className="container page content-page contact-page" dir="rtl">
    <header className="content-page-hero">
      <span className="content-eyebrow">پشتیبانی و پاسخ‌گویی</span>
      <h1>ارتباط با تجهیزات پزشکی سینا</h1>
      <p>برای پرسش دربارهٔ محصولات، بررسی مشخصات یا استعلام قیمت، از تلفن یا ایمیل استفاده کنید. اگر مدل یا کد محصول را می‌دانید، هنگام تماس آن را اعلام کنید تا پیگیری دقیق‌تر باشد.</p>
    </header>
    <section className="contact-methods" aria-label="راه‌های ارتباطی">
      <article className="contact-method"><span className="content-icon"><PhoneCall size={21}/></span><div><h2>تماس تلفنی</h2><p>برای گفت‌وگوی مستقیم با فروشگاه با یکی از شماره‌های زیر تماس بگیرید.</p><div className="contact-links">{phones.map(phone=><a href={`tel:${phone.number}`} key={phone.number} dir="ltr">{phone.display}</a>)}</div></div></article>
      <article className="contact-method"><span className="content-icon"><Mail size={21}/></span><div><h2>ایمیل</h2><p>برای ارسال پرسش یا جزئیات محصول، ایمیل بزنید.</p><a className="contact-email" href="mailto:mohammad.tahadabiri9536@gmail.com" dir="ltr">mohammad.tahadabiri9536@gmail.com</a></div></article>
      <article className="contact-method contact-address"><span className="content-icon"><MapPin size={21}/></span><div><h2>نشانی خرید حضوری</h2><p>شهرستان ایوان، خیابان امام، جنب خیابان امیرکبیر</p><p className="content-notice">این نشانی طبق نمونهٔ پیشنهادی ثبت شده و پیش از مراجعهٔ حضوری باید با فروشگاه تأیید شود.</p></div></article>
    </section>
    <section className="content-panel contact-guidance">
      <h2><MessageCircle size={20}/> برای پاسخ‌گویی سریع‌تر</h2>
      <ul><li>نام محصول و در صورت امکان مدل یا کد آن را بنویسید.</li><li>پرسش خود را مشخص کنید؛ برای نمونه موجودی، مشخصات، گارانتی یا قیمت.</li><li>اگر درخواست مربوط به کاربرد درمانی است، راهنمایی تخصصی را از پزشک یا کارشناس سلامت دریافت کنید.</li></ul>
    </section>
  </main>
}
function NotFound(){return <main className="container page empty-state"><h1>صفحه پیدا نشد</h1><Link className="primary" to="/">بازگشت به خانه</Link></main>}

export default function App(){
  const location=useLocation();
  const previousPath=useRef(location.pathname),[transition,setTransition]=useState(false);
  useEffect(()=>{
    if(previousPath.current===location.pathname)return;
    previousPath.current=location.pathname;
    if(location.state?.showRouteTransition!==true){setTransition(false);return}
    setTransition(true);
    const timer=setTimeout(()=>setTransition(false),780);
    return()=>clearTimeout(timer);
  },[location.pathname,location.state]);
  return <><Header/><div className={`route-stage${location.pathname==='/'?' home-route':''}`} key={location.pathname}><Routes>
    <Route path="/" element={<Home/>}/><Route path="/products" element={<Catalog/>}/><Route path="/category/:category" element={<Catalog/>}/><Route path="/brand/:brand" element={<Catalog/>}/><Route path="/search" element={<Catalog/>}/>
    <Route path="/product/:slug" element={<ProductDetail/>}/><Route path="/cart" element={<Cart/>}/><Route path="/checkout" element={<Checkout/>}/><Route path="/compare" element={<Comparison/>}/><Route path="/finder" element={<Finder/>}/><Route path="/quote" element={<Quote/>}/>
    <Route path="/login" element={<Auth/>}/><Route path="/register" element={<Auth/>}/><Route path="/account" element={<Account/>}/><Route path="/account/quotes" element={<Account/>}/><Route path="/favorites" element={<Favorites/>}/><Route path="/track/:id?" element={<Track/>}/>
    <Route path="/admin" element={<Admin/>}/><Route path="/admin/:section" element={<Admin/>}/>
    <Route path="/offers" element={<Catalog saleOnly/>}/><Route path="/bundles" element={<StaticPage title="پک‌ها و بسته‌های ویژه"/>}/>
    <Route path="/lists" element={<ShoppingLists/>}/><Route path="/orders" element={<Account/>}/>
    <Route path="/shipping" element={<StaticPage title="روش‌های ارسال"/>}/><Route path="/returns" element={<StaticPage title="رویه بازگشت"/>}/><Route path="/warranty" element={<StaticPage title="گارانتی"/>}/><Route path="/faq" element={<StaticPage title="پرسش‌های متداول"/>}/><Route path="/about" element={<AboutPage/>}/><Route path="/contact" element={<ContactPage/>}/><Route path="/blog" element={<StaticPage title="مجله سلامت"/>}/><Route path="/privacy" element={<StaticPage title="حریم خصوصی"/>}/><Route path="/terms" element={<StaticPage title="قوانین استفاده"/>}/><Route path="*" element={<NotFound/>}/>
  </Routes></div><Footer/><BottomNav/><Toast/><div className={`route-transition${transition?' is-active':''}`} aria-hidden="true"><img src={`${import.meta.env.BASE_URL}images/sina-med-logo.png`} alt=""/><span>تجهیزات پزشکی سینا</span></div></>
}
