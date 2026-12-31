import React,{useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Routes,Route,Link,useParams,useSearchParams,useNavigate,useLocation} from 'react-router-dom';
import {Header,Footer,BottomNav} from './components/Layout';
import ProductCard from './components/ProductCard';
import ProductImage,{getProductImages} from './components/ProductImage';
import useAnimatedPresence from './components/useAnimatedPresence';
import Toast from './components/Toast';
import {api,isDemoFrontend} from './services/api';
import {demoApi} from './services/demoApi.js';
import {useStore} from './context/StoreContext';
import {demoAdmin,demoCustomer,demoLists,demoOrders,demoQuotes} from './data/demoData';
import {getPublicContact} from './utils/contactInfo';
import {ArrowLeft,ArrowUpRight,ArrowDownLeft,Activity,ShieldCheck,Headphones,Truck,RotateCcw,Grid3X3,Search as SearchIcon,GitCompareArrows,Scale,Minus,Plus,Trash2,Check,HeartPulse,Pill,Syringe,Stethoscope,ChevronLeft,ChevronRight,ChevronDown,SlidersHorizontal,Tag,Layers3,ShoppingCart,PhoneCall,MapPin,MessageCircle,Thermometer,AirVent,Baby,Flame,HandHeart,BedDouble,Footprints,Waves,Sofa,MoonStar,Bed,Armchair,PersonStanding,LifeBuoy,Scan,LampDesk,Ear,Sparkles,Gift,Accessibility} from 'lucide-react';

function SectionTitle({title,subtitle,link='/products'}){return <div className="section-title"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div><Link to={link}>مشاهده همه <ArrowLeft size={17}/></Link></div>}
function ProductGrid({items,empty='محصولی یافت نشد'}){return items.length?<div className="product-grid">{items.map(p=><ProductCard key={p.id} product={p}/>)}</div>:<div className="empty-state"><SearchIcon/><h3>{empty}</h3></div>}
async function fetchAmazingOfferProducts(){
  const settings=await api.settings();
  const ids=Array.isArray(settings.amazingOfferProductIds)?settings.amazingOfferProductIds:[];
  if(!ids.length)return [];
  const query={ids:ids.join(','),limit:'48'};
  const firstPage=await api.products(query);
  const remainingPages=await Promise.all(Array.from(
    {length:Math.max(0,(Number(firstPage.pagination?.pages)||1)-1)},
    (_,index)=>api.products({...query,page:String(index+2)})
  ));
  const products=new Map([firstPage,...remainingPages].flatMap(page=>page.items).map(product=>[product.id,product]));
  return ids.map(id=>products.get(id)).filter(Boolean);
}
async function fetchAdminProducts(adminApi){
  const firstPage=await adminApi.adminProducts({page:'1',limit:'100'});
  const total=Number(firstPage.pagination?.total)||firstPage.items.length;
  const pages=Math.ceil(total/(Number(firstPage.pagination?.limit)||100));
  const remainingPages=await Promise.all(Array.from(
    {length:Math.max(0,pages-1)},
    (_,index)=>adminApi.adminProducts({page:String(index+2),limit:'100'})
  ));
  return [...new Map([firstPage,...remainingPages].flatMap(page=>page.items).map(product=>[product.id,product])).values()];
}
const heroSlides=[
  {eyebrow:'پوشاک پزشکی | انتخاب حرفه‌ای‌ها',title:'راحتی و آراستگی در هر شیفت',description:'لباس‌های پزشکی خوش‌دوخت و کاربردی برای روزهای پرکار کادر درمان.',image:'hero-scrubs.jpg',imageAlt:'سه مدل با لباس‌های پزشکی در رنگ‌های متنوع',theme:'scrubs'},
  {eyebrow:'ابزارهای معاینه | دقیق و قابل اعتماد',title:'دقتی که به آن اعتماد می‌کنید',description:'برای معاینه‌ای مطمئن، ابزار مناسب را از میان محصولات تخصصی پیدا کنید.',image:'hero-stethoscope.jpg',imageAlt:'گوشی پزشکی روی زمینه‌ای روشن',theme:'stethoscope'},
  {eyebrow:'سلامت در خانه | پایش آسان‌تر',title:'فشارسنج‌های دقیق، خیال آسوده‌تر',description:'با انتخاب تجهیزات مناسب، مراقبت روزانه از سلامت را ساده‌تر کنید.',image:'hero-beurer.jpg',imageAlt:'بستن کاف فشارسنج دیجیتال روی بازو',theme:'beurer'},
  {eyebrow:'تجهیزات سلامت خانگی | انتخابی مطمئن',title:'هر روز، با اطمینان بیشتر',description:'تجهیزات کاربردی پایش سلامت برای استفادهٔ راحت در خانه.',image:'hero-omron.jpg',imageAlt:'مردی در خانه از فشارسنج بازویی استفاده می‌کند',theme:'omron'}
];
const categoryImages={
  home:'category-home.jpg',
  diagnostic:'category-diagnostic.jpg',
  consumable:'category-consumable.jpg',
  rehab:'category-rehab.jpg',
  elderly:'category-elderly.jpg',
  hospital:'category-hospital.jpg',
  lab:'category-lab.jpg',
  dental:'category-dental.jpg',
  mother:'category-mother.jpg',
  'first-aid':'category-first-aid.jpg'
};
const formatHeroNumber=value=>value.toLocaleString('fa-IR',{minimumIntegerDigits:2,useGrouping:false});
function HeroCarousel(){
  const [activeIndex,setActiveIndex]=useState(0);
  const touchStart=useRef(null);
  const activeSlide=heroSlides[activeIndex];
  useEffect(()=>{
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return undefined;
    const timer=window.setInterval(()=>setActiveIndex(index=>(index+1)%heroSlides.length),7000);
    return()=>window.clearInterval(timer);
  },[activeIndex]);
  const moveSlide=direction=>setActiveIndex(index=>(index+direction+heroSlides.length)%heroSlides.length);
  const selectSlide=setActiveIndex;
  const handleKeyDown=event=>{
    if(event.key==='ArrowRight'){event.preventDefault();moveSlide(-1)}
    else if(event.key==='ArrowLeft'){event.preventDefault();moveSlide(1)}
  };
  const handleTouchEnd=event=>{
    if(touchStart.current===null)return;
    const distance=event.changedTouches[0].clientX-touchStart.current;
    touchStart.current=null;
    if(Math.abs(distance)>48)moveSlide(distance<0?1:-1);
  };
  return <section className="hero redesign-hero" data-theme={activeSlide.theme} aria-label="بنرهای ویژهٔ فروشگاه" onKeyDown={handleKeyDown} onTouchStart={event=>{touchStart.current=event.touches[0].clientX}} onTouchEnd={handleTouchEnd} onTouchCancel={()=>{touchStart.current=null}}>
    <article key={activeSlide.image} className="hero-slide" data-theme={activeSlide.theme} aria-live="polite">
      <div className="hero-slide-copy">
        <span className="hero-slide-eyebrow"><i aria-hidden="true"/>{activeSlide.eyebrow}</span>
        <h1>{activeSlide.title}</h1>
        <p>{activeSlide.description}</p>
        <Link className="hero-slide-cta" to={activeSlide.theme==='beurer'||activeSlide.theme==='omron'?'/category/home':'/products'}>مشاهده و سفارش محصولات <ArrowLeft size={18} aria-hidden="true"/></Link>
      </div>
      <div className="hero-slide-media"><img src={`${import.meta.env.BASE_URL}images/${activeSlide.image}`} alt={activeSlide.imageAlt} fetchpriority={activeIndex===0?'high':'auto'} decoding="async"/></div>
    </article>
    <nav className="hero-navigation" aria-label="ناوبری بنرها">
      <button className="hero-navigation-arrow" type="button" aria-label="بنر قبلی" onClick={()=>moveSlide(-1)}><ChevronRight aria-hidden="true"/></button>
      <div className="hero-pagination" role="group" aria-label="انتخاب بنر">
        {heroSlides.map((slide,index)=><button key={slide.image} className={`hero-pagination-step${index===activeIndex?' is-active':''}`} type="button" aria-label={`نمایش بنر ${formatHeroNumber(index+1)} از ${formatHeroNumber(heroSlides.length)}: ${slide.eyebrow}`} aria-current={index===activeIndex?'true':undefined} onClick={()=>selectSlide(index)}/>)}
      </div>
      <button className="hero-navigation-arrow" type="button" aria-label="بنر بعدی" onClick={()=>moveSlide(1)}><ChevronLeft aria-hidden="true"/></button>
    </nav>
  </section>;
}
const emptyProductForm={name:'',sku:'',slug:'',categoryId:'',brandId:'',brand:'',model:'',countryOfOrigin:'',price:'',originalPrice:'',stockQuantity:'',shortDescription:'',description:'',specificationsText:'',images:[],warranty:'',published:true,featured:false,onSale:false,bestSeller:false,newArrival:false,isAmazingOffer:false};
const PRICE_RANGE_MIN=0;
const PRICE_RANGE_MAX=100000000;
const PRICE_RANGE_STEP=2000000;
function normalizeMinimumPrice(value){
  if(String(value??'').trim()==='')return '';
  const parsed=Number(value);
  if(!Number.isFinite(parsed))return '';
  const bounded=Math.min(PRICE_RANGE_MAX,Math.max(PRICE_RANGE_MIN,parsed));
  const normalized=Math.round(bounded);
  return normalized>PRICE_RANGE_MIN?String(normalized):'';
}
const subcategoryGroups=[
  {id:'home-health',title:'سلامت خانگی',tone:'blue',items:[
    {name:'فشارسنج',image:'blood-pressure-monitor.webp'},{name:'ترازو',image:'scale.webp'},{name:'تب‌سنج و دماسنج',image:'thermometer.jpg'},
    {name:'بخور و تصفیه هوا',image:'humidifier-air-purifier.webp'},{name:'گرمایشی',image:'heater.webp'},{name:'شیردوش',image:'breast-pump.webp'}
  ]},
  {id:'massagers',title:'ماساژور',tone:'pink',items:[
    {name:'تخت ماساژ',image:'massage-table.webp'},{name:'ماساژور بدن',image:'body-massager.webp'},{name:'ماساژور گردن و شانه',image:'neck-shoulder-massager.webp'},
    {name:'ماساژور پا و جوراب',image:'foot-massager.webp'},{name:'روکش صندلی ماساژ',image:'massage-chair-cover.webp'},{name:'مبل ماساژ',image:'massage-sofa.webp'}
  ]},
  {id:'medical-foam',title:'فوم طبی',tone:'blue',items:[
    {name:'بالش طبی',image:'orthopedic-pillow.jpg',Icon:Bed},{name:'زیرنشیمنی طبی',image:'seat-cushion.webp',Icon:Armchair},{name:'پشتی طبی',image:'lumbar-support.jpg',Icon:Armchair},
    {name:'دورگردنی طبی',image:'cervical-collar.jpg',Icon:MoonStar},{name:'بارداری و نوزاد',image:'pregnancy-and-baby.jpg',Icon:Baby},{name:'کالای خواب',image:'bedding.jpg',Icon:BedDouble}
  ]},
  {id:'rehabilitation',title:'توانبخشی و کمک درمانی',tone:'pink',items:[
    {name:'جوراب واریس',image:'compression-stockings.jpg',Icon:Footprints},{name:'تنس فیزیوتراپی',image:'tens-therapy.jpg',Icon:Activity},{name:'تشک مواج',image:'air-mattress.jpg',Icon:Waves},
    {name:'ساکشن',image:'suction-machine.jpg',Icon:LifeBuoy},{name:'ویلچر',image:'wheelchair.jpg',Icon:Accessibility},{name:'واکر و رولیتور',image:'categories/category-elderly.jpg',Icon:PersonStanding}
  ]},
  {id:'medical-specialty',title:'تخصصی پزشکی',tone:'blue',items:[
    {name:'دستگاه نوار قلب',image:'ecg-machine.jpg',Icon:HeartPulse},{name:'سونیکید',image:'fetal-doppler.jpg',Icon:Baby},{name:'نگاتوسکوپ',image:'radiology-viewer.jpg',Icon:Scan},
    {name:'لارنگوسکوپ',image:'laryngoscope.jpg',Icon:Scan},{name:'اتوسکوپ و افتالموسکوپ',image:'otoscope.jpg',Icon:Ear},{name:'چراغ معاینه',image:'examination-lamp.jpg',Icon:LampDesk}
  ]}
];
function readImageAsDataUrl(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(new Error(`خواندن فایل «${file.name}» ممکن نشد`));
    reader.readAsDataURL(file);
  });
}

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
  const [bestsellers,setBestsellers]=useState([]),[amazingOffers,setAmazingOffers]=useState([]),[brands,setBrands]=useState([]),[categories,setCategories]=useState([]),[error,setError]=useState('');
  const location=useLocation();
  useEffect(()=>{
    let active=true;
    Promise.allSettled([
      api.products({bestSeller:'true',limit:'8'}),
      fetchAmazingOfferProducts(),
      api.brands(),
      api.categories()
    ]).then(results=>{
      if(!active)return;
      const failures=[];
      const [bestsellerResult,saleResult,brandResult,categoryResult]=results;
      if(bestsellerResult.status==='fulfilled')setBestsellers(bestsellerResult.value.items);
      else failures.push(`پرفروش‌ها: ${String(bestsellerResult.reason?.message||bestsellerResult.reason)}`);
      if(saleResult.status==='fulfilled')setAmazingOffers(saleResult.value);
      else failures.push(`پیشنهادهای شگفت‌انگیز: ${String(saleResult.reason?.message||saleResult.reason)}`);
      if(brandResult.status==='fulfilled')setBrands(brandResult.value);
      else failures.push(`برندها: ${String(brandResult.reason?.message||brandResult.reason)}`);
      if(categoryResult.status==='fulfilled')setCategories(categoryResult.value);
      else failures.push(`دسته‌بندی‌ها: ${String(categoryResult.reason?.message||categoryResult.reason)}`);
      setError(failures.join(' · '));
    });
    return()=>{active=false};
  },[]);
  useEffect(()=>{
    if(!location.hash)return;
    const sectionId=decodeURIComponent(location.hash.slice(1));
    const frame=requestAnimationFrame(()=>{
      document.getElementById(sectionId)?.scrollIntoView({
        behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',
        block:'start'
      });
    });
    return()=>cancelAnimationFrame(frame);
  },[location.hash]);
  const categoryPriority=['diagnostic','home','consumable','rehab','hospital','elderly','lab','dental','mother','first-aid'];
  const categoryCards=[...categories]
    .filter(category=>category.visible!==false)
    .sort((a,b)=>{
      const aPriority=categoryPriority.indexOf(a.slug),bPriority=categoryPriority.indexOf(b.slug);
      return (aPriority<0?categoryPriority.length:aPriority)-(bPriority<0?categoryPriority.length:bPriority)||(Number(a.sort)||0)-(Number(b.sort)||0);
    });
  return <>
    <HeroCarousel/>
    <section className="container home-category-section" aria-label="دسته‌بندی‌های منتخب">
      <SectionTitle title="دسته‌بندی محصولات" subtitle="محصولات موردنیازتان را بر اساس دسته پیدا کنید"/>
      {error&&<div className="form-error" role="alert">برخی اطلاعات فروشگاه بارگذاری نشد: {error}</div>}
      <p className="category-showcase-hint">برای دیدن دسته‌های بیشتر، ردیف را افقی بکشید</p>
      <div className="category-showcase" role="region" aria-label="دسته‌بندی‌های منتخب؛ برای مشاهدهٔ موارد بیشتر افقی حرکت دهید" tabIndex={0}>
      {categoryCards.map(category=><Link key={category.id} className="showcase-card" data-category={category.slug} to={`/category/${category.slug}`}>
        <div className="showcase-image"><img src={category.image||`${import.meta.env.BASE_URL}images/categories/${categoryImages[category.slug]||'category-home.jpg'}`} alt={category.name} loading="lazy" decoding="async" onError={event=>{
          const image=event.currentTarget;
          if(image.dataset.fallbackAttempted){image.hidden=true;return}
          image.dataset.fallbackAttempted='true';
          image.src=`${import.meta.env.BASE_URL}images/categories/${categoryImages[category.slug]||'category-home.jpg'}`;
        }}/></div>
        <span className="showcase-copy"><strong>{category.name}</strong><small>{category.shortName||category.description||'مشاهده محصولات این دسته'}</small></span>
      </Link>)}
      </div>
    </section>
    <section className="section sina-wow-section"><SectionTitle title="پیشنهاد شگفت‌انگیز" subtitle="محصولات انتخاب‌شده توسط مدیر فروشگاه" link="/offers"/>
      <div className="sina-wow-promo"><div className="sina-wow-copy"><span><Sparkles size={16}/> سورپرایز سینا</span><h3>پیشنهادهای ویژهٔ منتخب فروشگاه</h3><p>این محصولات توسط مدیر فروشگاه برای نمایش در این بخش انتخاب شده‌اند.</p></div><img src={`${import.meta.env.BASE_URL}images/sina-wow-gift.svg`} alt="جعبه هدیه قرمز با روبان طلایی" loading="lazy" decoding="async"/></div>
      <ProductGrid items={amazingOffers} empty="هنوز محصولی برای پیشنهاد شگفت‌انگیز انتخاب نشده است"/>
    </section>
    <div className="subcategory-groups" aria-label="زیرگروه‌های محصولات">
      {subcategoryGroups.map(group=><section className="subcategory-group container" data-tone={group.tone} key={group.id} aria-labelledby={`subcategory-${group.id}`}>
        <h2 id={`subcategory-${group.id}`}>{group.title}</h2>
        <div className="subcategory-grid">{group.items.map(({name,image,Icon})=><Link className="subcategory-card" key={name} to={`/search?q=${encodeURIComponent(name)}`}>
          <span className="subcategory-art">{image?<img src={`${import.meta.env.BASE_URL}images/${image.includes('/')?image:`subcategories/${image}`}`} alt="" aria-hidden="true" loading="lazy" decoding="async"/>:Icon?<Icon size={54} strokeWidth={1.6} aria-hidden="true"/>:null}</span>
          <strong>{name}</strong>
        </Link>)}</div>
      </section>)}
    </div>
    <section className="storefront-promises container" aria-label="مزیت‌های خرید">
      <div><ShieldCheck/><span><strong>اطلاعات روشن</strong><small>مشخصات و گارانتی هر کالا</small></span></div>
      <div><Truck/><span><strong>ارسال قابل پیگیری</strong><small>اطلاع از وضعیت سفارش</small></span></div>
      <div><Headphones/><span><strong>پشتیبانی پاسخ‌گو</strong><small>راهنمایی پیش از خرید</small></span></div>
    </section>
    <section className="container section"><SectionTitle title="پرفروش‌های فروشگاه" subtitle="محصولاتی که بیشتر دیده و انتخاب شده‌اند"/><ProductGrid items={bestsellers}/></section>
    <section className="brands container"><SectionTitle title="برندهای موجود" subtitle="مرور محصولات بر اساس برند"/><div className="brand-row">{brands.map(b=><Link key={b.id} to={`/brand/${b.slug}`}><strong>{b.name}</strong><small>{b.country}</small></Link>)}</div></section>
    <section className="container section content-page home-about-section" id="about" aria-labelledby="home-about-title" dir="rtl">
      <header className="content-page-hero">
        <span className="content-eyebrow">آشنایی با فروشگاه</span>
        <h2 id="home-about-title">دربارهٔ تجهیزات پزشکی سینا</h2>
        <p>سینا تجهیز یک فروشگاه اینترنتی برای آشنایی، بررسی و تهیهٔ گروهی از تجهیزات پزشکی و محصولات مراقبت از سلامت است. تلاش ما این است که پیدا کردن کالاهای موردنیاز، دیدن اطلاعات ثبت‌شدهٔ هر محصول و ارتباط با فروشگاه تا جای ممکن ساده و روشن باشد؛ چه برای کسی که به دنبال یک وسیلهٔ کاربردی برای خانه است و چه برای افرادی که تجهیزات تخصصی‌تری را بررسی می‌کنند.</p>
        <p>در فروشگاه، گروه‌های گوناگونی از محصولات مانند تجهیزات پایش سلامت در خانه، ابزارهای معاینه و تشخیصی، کالاهای مصرفی پزشکی، محصولات توانبخشی و برخی تجهیزات بیمارستانی کنار هم قرار گرفته‌اند. دسته‌بندی‌ها و جست‌وجو کمک می‌کنند سریع‌تر به گروه موردنظر برسید و صفحهٔ هر کالا نیز برای مرور نام، مدل، قیمت و مشخصاتی که برای آن ثبت شده در دسترس است. اطلاعات محصولات ممکن است با توجه به مدل یا به‌روزرسانی کاتالوگ تغییر کند؛ بنابراین پیش از خرید، جزئیات همان محصول را با دقت بررسی کنید.</p>
        <p>ما می‌خواهیم تجربهٔ خرید فقط به دیدن یک تصویر و قیمت محدود نباشد. می‌توانید کالاها را با هم مقایسه کنید، موارد دلخواه را نگه دارید و برای پرسش دربارهٔ موجودی، مشخصات یا شرایط سفارش از راه‌های ارتباطی فروشگاه کمک بگیرید. اگر دربارهٔ انتخاب وسیله برای یک نیاز درمانی یا وضعیت پزشکی سؤال دارید، تصمیم نهایی را با پزشک یا کارشناس مربوطه هماهنگ کنید؛ توضیحات فروشگاه جایگزین مشاورهٔ تخصصی نیست.</p>
        <p>سینا تجهیز با هدف فراهم‌کردن مسیری منظم‌تر برای دسترسی به تجهیزات و اطلاعات آن‌ها فعالیت می‌کند. بازخورد و پرسش‌های شما کمک می‌کند درخواست‌ها دقیق‌تر پیگیری شوند؛ برای همین هنگام تماس، نام محصول و در صورت امکان مدل یا کد آن را بفرستید تا گفت‌وگو دربارهٔ همان کالای موردنظر انجام شود.</p>
      </header>
    </section>
    <HomeContactSection/>
  </>;
}

function HomeContactSection(){
  const [settings,setSettings]=useState(null),[loadError,setLoadError]=useState('');
  useEffect(()=>{
    let active=true;
    api.settings().then(value=>{if(active){setSettings(value);setLoadError('')}}).catch(error=>{if(active)setLoadError(error.message)});
    return()=>{active=false};
  },[]);
  const contact=getPublicContact(settings);
  const hasDirectContact=Boolean(contact.phone||contact.whatsappUrl);
  return <section className="container section content-page home-contact-section" id="contact" aria-labelledby="home-contact-title" dir="rtl">
    <header className="content-page-hero">
      <span className="content-eyebrow">پشتیبانی و پاسخ‌گویی</span>
      <h2 id="home-contact-title">تماس با ما</h2>
      <p>برای پرسش دربارهٔ محصولات، پیگیری موجودی یا ثبت درخواست استعلام از راه‌های ارتباطی زیر استفاده کنید. اگر نام یا مدل کالا را هم بفرستید، بررسی درخواست شما راحت‌تر خواهد بود.</p>
    </header>
    <div className="contact-methods" aria-label="راه‌های ارتباطی">
      {loadError&&<div className="form-error full" role="alert">اطلاعات تماس بارگذاری نشد: {loadError}</div>}
      {contact.phone&&<article className="contact-method"><span className="content-icon"><PhoneCall size={21}/></span><div><h3>تماس تلفنی</h3><p>برای گفت‌وگوی مستقیم دربارهٔ سفارش یا محصولات با فروشگاه تماس بگیرید.</p><div className="contact-links"><a href={contact.phoneHref} dir="ltr">{contact.phone}</a></div></div></article>}
      {contact.whatsappUrl&&<article className="contact-method"><span className="content-icon"><MessageCircle size={21}/></span><div><h3>پیام در واتساپ</h3><p>برای ارسال پرسش یا مشخصات محصول از راه پیام‌رسان با ما در ارتباط باشید.</p><a className="contact-email" href={contact.whatsappUrl} target="_blank" rel="noreferrer">گفت‌وگو در واتساپ</a></div></article>}
      {contact.address&&<article className="contact-method contact-address"><span className="content-icon"><MapPin size={21}/></span><div><h3>نشانی فروشگاه</h3><p>{contact.address}</p></div></article>}
      {!hasDirectContact&&<article className="contact-method"><span className="content-icon"><MessageCircle size={21}/></span><div><h3>ثبت درخواست استعلام</h3><p>راه تماس مستقیم در تنظیمات فروشگاه ثبت نشده است؛ درخواست خود را از فرم آنلاین ارسال کنید تا از همان مسیر پیگیری شود.</p><Link className="primary" to="/quote">ثبت درخواست استعلام</Link></div></article>}
    </div>
  </section>;
}

function Catalog({saleOnly=false}){
  const {category,brand}=useParams(),[searchParams,setSearchParams]=useSearchParams(),navigate=useNavigate();
  const [data,setData]=useState({items:[],pagination:{pages:1,total:0}}),[categories,setCategories]=useState([]),[brands,setBrands]=useState([]),[brandSearch,setBrandSearch]=useState(''),[error,setError]=useState(''),[loading,setLoading]=useState(true),[filtersOpen,setFiltersOpen]=useState(false);
  const [filtersMounted,filtersClosing]=useAnimatedPresence(filtersOpen);
  const search=searchParams.get('q')||'',requestedSort=searchParams.get('sort')||'popular',page=searchParams.get('page')||'1';
  const sortOptions=[{value:'popular',label:'محبوب‌ترین'},{value:'bestSeller',label:'پرفروش‌ترین'},{value:'newest',label:'جدیدترین'},{value:'priceAsc',label:'قیمت: ارزان به گران'},{value:'priceDesc',label:'قیمت: گران به ارزان'},{value:'highestDiscount',label:'بیشترین تخفیف'}];
  const sort=sortOptions.some(option=>option.value===requestedSort)?requestedSort:'popular';
  const [searchInput,setSearchInput]=useState(search),location=useLocation(),searchPage=location.pathname==='/search';
  const inStock=searchParams.get('inStock')==='true',onSale=searchParams.get('onSale')==='true',bestSeller=searchParams.get('bestSeller')==='true',newArrival=searchParams.get('newArrival')==='true',minRating=searchParams.get('minRating')||'',minPrice=normalizeMinimumPrice(searchParams.get('minPrice')||'');
  const selectedBrands=(searchParams.get('brands')||'').split(',').filter(Boolean);
  const [filterDraft,setFilterDraft]=useState({inStock,onSale,bestSeller,newArrival,minRating,minPrice,brands:selectedBrands});
  const parsedMinPrice=filterDraft.minPrice!==''&&Number.isFinite(Number(filterDraft.minPrice))?Number(filterDraft.minPrice):PRICE_RANGE_MIN;
  const minPriceValue=Math.min(PRICE_RANGE_MAX,Math.max(PRICE_RANGE_MIN,parsedMinPrice));
  const minPricePercent=(minPriceValue-PRICE_RANGE_MIN)/(PRICE_RANGE_MAX-PRICE_RANGE_MIN)*100;
  const requestId=useRef(0);
  useEffect(()=>setSearchInput(search),[search]);
  useEffect(()=>{setFilterDraft({inStock,onSale,bestSeller,newArrival,minRating,minPrice,brands:selectedBrands})},[inStock,onSale,bestSeller,newArrival,minRating,minPrice,searchParams]);
  useEffect(()=>{
    const next=new URLSearchParams(searchParams);
    let changed=false;
    if(next.has('maxPrice')){next.delete('maxPrice');changed=true}
    const rawMinPrice=next.get('minPrice');
    if(rawMinPrice!==null){
      const normalizedMinPrice=normalizeMinimumPrice(rawMinPrice);
      if(normalizedMinPrice!==rawMinPrice){
        if(normalizedMinPrice)next.set('minPrice',normalizedMinPrice);
        else next.delete('minPrice');
        changed=true;
      }
    }
    if(changed)setSearchParams(next,{replace:true});
  },[searchParams,setSearchParams]);
  useEffect(()=>{
    let active=true;
    Promise.all([api.categories(),api.brands()])
      .then(([categoryList,brandList])=>{
        if(!active)return;
        setCategories(categoryList);setBrands(brandList);
      })
      .catch(err=>{if(active)setError(err.message)});
    return ()=>{active=false};
  },[]);
  useEffect(()=>{
    if(category&&categories.length&&!categories.some(item=>item.slug===category))navigate('/products',{replace:true});
  },[category,categories,navigate]);
  useEffect(()=>{
    const id=++requestId.current;
    setLoading(true);
    api.products({category:category||'',brand:brand||'',brands:selectedBrands.join(','),search,sort,page,limit:'12',inStock:inStock?'true':'',onSale:saleOnly||onSale?'true':'',bestSeller:bestSeller?'true':'',newArrival:newArrival?'true':'',minRating,minPrice})
      .then(result=>{if(id===requestId.current){setData(result);setError('')}})
      .catch(err=>{if(id===requestId.current)setError(err.message)})
      .finally(()=>{if(id===requestId.current)setLoading(false)});
  },[category,brand,search,sort,page,inStock,onSale,bestSeller,newArrival,minRating,minPrice,saleOnly,searchParams]);
  useEffect(()=>{
    if(!filtersOpen)return;
    const previousOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    const closeOnEscape=event=>{if(event.key==='Escape')setFiltersOpen(false)};
    document.addEventListener('keydown',closeOnEscape);
    return ()=>{document.body.style.overflow=previousOverflow;document.removeEventListener('keydown',closeOnEscape)};
  },[filtersOpen]);
  const title=search?`نتایج «${search}»`:saleOnly?'پیشنهاد شگفت‌انگیز سینا':brand?'محصولات برند':searchPage?'جست‌وجوی محصولات':'فهرست محصولات';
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
    setSearchParams(params=>{
      const next=new URLSearchParams(params);
      next.delete('maxPrice');
      [['inStock',filterDraft.inStock?'true':''],['onSale',filterDraft.onSale?'true':''],['bestSeller',filterDraft.bestSeller?'true':''],['newArrival',filterDraft.newArrival?'true':''],['minRating',filterDraft.minRating],['minPrice',filterDraft.minPrice],['brands',filterDraft.brands.join(',')]].forEach(([key,value])=>value?next.set(key,value):next.delete(key));
      next.set('page','1');
      return next;
    });
    setFiltersOpen(false);setError('');
  };
  const clearFilters=()=>{
    setFilterDraft({inStock:false,onSale:false,bestSeller:false,newArrival:false,minRating:'',minPrice:'',brands:[]});
    setBrandSearch('');
    setSearchParams(params=>{const next=new URLSearchParams(params);['minPrice','maxPrice','inStock','onSale','bestSeller','newArrival','minRating','brands'].forEach(key=>next.delete(key));next.set('page','1');return next});
  };
  const filtersActive=Boolean(inStock||onSale||bestSeller||newArrival||minRating||minPrice||selectedBrands.length);
  const activeFilters=[
    ...(inStock?[{key:'inStock',label:'فقط کالاهای موجود'}]:[]),
    ...(onSale?[{key:'onSale',label:'تخفیف‌دار'}]:[]),
    ...(bestSeller?[{key:'bestSeller',label:'پرفروش‌ها'}]:[]),
    ...(newArrival?[{key:'newArrival',label:'تازه‌واردها'}]:[]),
    ...(minRating?[{key:'minRating',label:`امتیاز ${Number(minRating).toLocaleString('fa-IR')} به بالا`}]:[]),
    ...(minPrice?[{key:'minPrice',label:`از ${Number(minPrice).toLocaleString('fa-IR')} تومان`}]:[]),
    ...selectedBrands.map(id=>({key:'brands',value:id,label:brands.find(item=>item.id===id)?.name||id}))
  ];
  const visibleBrands=brands.filter(item=>item.name.toLocaleLowerCase().includes(brandSearch.toLocaleLowerCase()));
  const removeBrand=id=>updateQuery('brands',selectedBrands.filter(value=>value!==id).join(','));
  const updateMinimumPrice=value=>setFilterDraft(current=>({...current,minPrice:normalizeMinimumPrice(value)}));
  const adjustMinimumPriceWithKeyboard=event=>{
    const change=['ArrowRight','ArrowUp'].includes(event.key)?PRICE_RANGE_STEP:['ArrowLeft','ArrowDown'].includes(event.key)?-PRICE_RANGE_STEP:0;
    if(!change)return;
    event.preventDefault();
    updateMinimumPrice(String(Math.min(PRICE_RANGE_MAX,Math.max(PRICE_RANGE_MIN,minPriceValue+change))));
  };
  return <main className="container page catalog-page">
    <div className="breadcrumbs">خانه / <b>{title}</b></div>
    <div className="catalog-heading">
      <div><h1>{title}</h1><p>{data.pagination.total||0} محصول یافت شد</p></div>
      <div className="catalog-tools">
        <button type="button" className="filter-toggle" aria-expanded={filtersOpen} aria-controls="catalog-filters" onClick={()=>setFiltersOpen(value=>!value)}><SlidersHorizontal size={17}/> فیلترها{filtersActive&&<b>{activeFilters.length}</b>}</button>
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
        <details className="filter-group price-filter-group" open>
          <summary><span><SlidersHorizontal aria-hidden="true"/> محدوده قیمت</span><ChevronDown aria-hidden="true"/></summary>
          <div className="filter-group-content">
            <div className="filter-group-content-inner">
              <div className="price-range" style={{'--range-start':`${minPricePercent}%`}}>
                <span className="price-range-bubble" style={{'--bubble-position':`${minPricePercent}%`}}>{minPriceValue.toLocaleString('fa-IR')}<small>تومان</small></span>
                <input type="range" min={PRICE_RANGE_MIN} max={PRICE_RANGE_MAX} step={PRICE_RANGE_STEP} value={minPriceValue} onChange={event=>updateMinimumPrice(event.target.value)} onKeyDown={adjustMinimumPriceWithKeyboard} aria-label="حداقل قیمت" aria-valuetext={`${minPriceValue.toLocaleString('fa-IR')} تومان`}/>
              </div>
              <div className="price-range-scale" aria-hidden="true"><span>۰</span><span>۵۰ میلیون</span><span>۱۰۰ میلیون</span></div>
              <div className="price-inputs">
                <label>
                  <span className="price-input-label">حداقل قیمت</span>
                  <span className="price-input-control">
                    <input type="number" min={PRICE_RANGE_MIN} max={PRICE_RANGE_MAX} step={PRICE_RANGE_STEP} value={filterDraft.minPrice} onChange={event=>updateMinimumPrice(event.target.value)} placeholder="بدون حداقل" dir="ltr" aria-label="حداقل قیمت به تومان"/>
                    <span className="price-input-unit">تومان</span>
                  </span>
                </label>
              </div>
            </div>
          </div>
        </details>
        <details className="filter-group" open>
          <summary><span><Layers3 aria-hidden="true"/> دسته‌بندی‌ها</span><ChevronDown aria-hidden="true"/></summary>
          <div className="filter-group-content">
            <div className="filter-group-content-inner">
              {categories.map(item=><Link key={item.id} to={`/category/${item.slug}`} className={category===item.slug?'active':''}>{item.name}</Link>)}
            </div>
          </div>
        </details>
        <details className="filter-group">
          <summary><span><Tag aria-hidden="true"/> برندها <small>({filterDraft.brands.length} انتخاب)</small></span><ChevronDown aria-hidden="true"/></summary>
          <div className="filter-group-content">
            <div className="filter-group-content-inner">
              <input className="brand-search" type="search" value={brandSearch} onChange={event=>setBrandSearch(event.target.value)} placeholder="جست‌وجوی برند" aria-label="جست‌وجوی برند"/>
              <div className="brand-options">{visibleBrands.map(item=><label key={item.id}><input type="checkbox" checked={filterDraft.brands.includes(item.id)} onChange={event=>setFilterDraft(current=>({...current,brands:event.target.checked?[...current.brands,item.id]:current.brands.filter(id=>id!==item.id)}))}/><span>{item.name}</span><small>{item.country}</small></label>)}</div>
            </div>
          </div>
        </details>
        <details className="filter-group" open>
          <summary><span><ShieldCheck aria-hidden="true"/> ویژگی‌های خرید</span><ChevronDown aria-hidden="true"/></summary>
          <div className="filter-group-content">
            <div className="filter-group-content-inner">
              <label className="check-filter"><input type="checkbox" checked={filterDraft.inStock} onChange={event=>setFilterDraft(current=>({...current,inStock:event.target.checked}))}/> فقط کالاهای موجود</label>
              {!saleOnly&&<label className="check-filter"><input type="checkbox" checked={filterDraft.onSale} onChange={event=>setFilterDraft(current=>({...current,onSale:event.target.checked}))}/> محصولات تخفیف‌دار</label>}
              <label className="check-filter"><input type="checkbox" checked={filterDraft.bestSeller} onChange={event=>setFilterDraft(current=>({...current,bestSeller:event.target.checked}))}/> پرفروش‌ها</label>
              <label className="check-filter"><input type="checkbox" checked={filterDraft.newArrival} onChange={event=>setFilterDraft(current=>({...current,newArrival:event.target.checked}))}/> تازه‌واردها</label>
            </div>
          </div>
        </details>
        <details className="filter-group">
          <summary><span><Check aria-hidden="true"/> حداقل امتیاز</span><ChevronDown aria-hidden="true"/></summary>
          <div className="filter-group-content">
            <div className="filter-group-content-inner">
              <label className="rating-filter-label" htmlFor="minimum-rating">امتیاز کاربران</label>
              <select id="minimum-rating" className="rating-filter" value={filterDraft.minRating} onChange={event=>setFilterDraft(current=>({...current,minRating:event.target.value}))}>
                <option value="">همه امتیازها</option><option value="3">۳ از ۵ و بالاتر</option><option value="4">۴ از ۵ و بالاتر</option><option value="4.5">۴٫۵ از ۵ و بالاتر</option>
              </select>
            </div>
          </div>
        </details>
        <div className="filter-actions"><button type="button" className="apply-filters" onClick={applyFilters}>اعمال فیلتر</button><button type="button" className="clear-filters" onClick={clearFilters}>پاک‌کردن همه</button></div>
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
  const {slug}=useParams(),[product,setProduct]=useState(null),[relatedProducts,setRelatedProducts]=useState([]),[relatedError,setRelatedError]=useState(''),[qty,setQty]=useState(1),[activeImage,setActiveImage]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState(''),[addingToCart,setAddingToCart]=useState(false),[rating,setRating]=useState(0),[ratingError,setRatingError]=useState('');
  const {addToCart,toggleFavorite,toggleCompare,favorites,compare}=useStore();
  useLayoutEffect(()=>{
    const root=document.documentElement,previous=root.style.scrollBehavior;
    root.style.scrollBehavior='auto';
    window.scrollTo(0,0);
    root.style.scrollBehavior=previous;
  },[slug]);
  useEffect(()=>{let active=true;setProduct(null);setError('');setLoading(true);setActiveImage(0);setQty(1);setRatingError('');api.product(slug).then(value=>{if(active){setProduct(value);try{const savedRating=Number(localStorage.getItem(`sina-product-rating:${value.id}`));setRating(Number.isInteger(savedRating)&&savedRating>=1&&savedRating<=5?savedRating:0)}catch(error){setRatingError(`امتیاز ذخیره‌شده خوانده نشد: ${error.message}`)}}}).catch(err=>{if(active)setError(err.message)}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[slug]);
  useEffect(()=>{
    if(!product)return;
    let active=true;setRelatedProducts([]);setRelatedError('');
    const categoryKey=product.categoryId||product.category;
    if(!categoryKey)return()=>{active=false};
    api.products({category:categoryKey,limit:'8'}).then(result=>{
      if(active)setRelatedProducts(result.items
        .filter(item=>item.id!==product.id&&(product.categoryId?item.categoryId===product.categoryId:item.category===product.category))
        .slice(0,4));
    }).catch(err=>{if(active)setRelatedError(err.message)});
    return()=>{active=false};
  },[product?.id,product?.categoryId]);
  if(loading)return <main className="container page"><p role="status">در حال بارگذاری محصول…</p></main>;
  if(!product)return <main className="container page"><div className="empty-state"><h2>{error==='محصول یافت نشد'?'محصولی یافت نشد':'بارگذاری محصول ممکن نشد'}</h2>{error&&error!=='محصول یافت نشد'&&<p role="alert">{error}</p>}<Link className="primary" to="/products">بازگشت به محصولات</Link></div></main>;
  const images=getProductImages(product),minimum=product.minimumOrderQuantity||1,maximum=Math.min(product.maximumOrderQuantity||99,product.stockQuantity||0),favorite=favorites.some(item=>item.id===product.id),comparing=compare.some(item=>item.id===product.id),specifications=Object.entries(product.specifications||{}),technicalSpecifications=specifications.filter(([name])=>!['وضعیت','اطلاعات','status','information'].includes(name.trim().toLocaleLowerCase()));
  const rateProduct=value=>{try{localStorage.setItem(`sina-product-rating:${product.id}`,String(value));setRating(value);setRatingError('')}catch(error){setRatingError(`امتیاز ذخیره نشد: ${error.message}`)}};
  const addProductToCart=async()=>{
    if(addingToCart)return;
    setAddingToCart(true);
    try{await addToCart(product,qty)}
    finally{setAddingToCart(false)}
  };
  return <main className={`container page product-page${product.isAmazingOffer?' is-amazing-offer':''}`}>
    <nav className="breadcrumbs" aria-label="مسیر صفحه"><Link to="/">خانه</Link> / <Link to={`/category/${product.categoryId||'home'}`}>{product.category||'محصولات'}</Link> / <b>{product.name}</b></nav>
    <div className="product-detail">
      <div className="gallery">
        <div className="main-image"><ProductImage product={product} image={images[activeImage]}/></div>
        {images.length>1&&<div className="gallery-thumbnails" aria-label="تصاویر محصول">{images.map((image,index)=><button key={image} className={index===activeImage?'active':''} aria-label={`نمایش تصویر ${index+1}`} aria-pressed={index===activeImage} onClick={()=>setActiveImage(index)}><ProductImage product={product} image={image}/></button>)}</div>}
      </div>
      <div className="product-info">
        <div className="product-detail-topline"><span className="brand-name">{product.brand||'بدون برند'}</span>{product.isAmazingOffer&&<span className="amazing-offer-detail-badge"><Gift size={14} aria-hidden="true"/>شگفت‌انگیز</span>}{product.demoData&&<span className="demo-product-label">نمونه نمایشی</span>}</div><h1>{product.name}</h1><div className="sku">کد محصول: {product.sku||'ثبت نشده'}</div>
        <div className="product-rating" aria-label="ثبت امتیاز برای محصول"><span>{rating?'امتیاز شما':'به این محصول امتیاز دهید'}</span><div role="group" aria-label="انتخاب امتیاز از یک تا پنج ستاره">{[1,2,3,4,5].map(value=><button key={value} type="button" className={value<=rating?'selected':''} aria-label={`${value} از ۵ ستاره`} aria-pressed={rating===value} onClick={()=>rateProduct(value)}>★</button>)}</div></div>{ratingError&&<p className="form-error" role="alert">{ratingError}</p>}
        <p>{product.shortDescription}</p><div className="stock-line">{product.stockQuantity>0?'● موجود در انبار':'● ناموجود'}</div>
        {product.demoData&&<div className="demo-notice compact" role="note"><strong>صرفاً محتوای آزمایشی</strong><span>قیمت، تصویر و مشخصات این کالا واقعی یا تأییدشده نیست.</span></div>}
        <div className="detail-price"><strong>{Number(product.price||0).toLocaleString('fa-IR')} <small>تومان</small></strong>{product.onSale&&product.originalPrice>product.price&&<del>{product.originalPrice.toLocaleString('fa-IR')} تومان</del>}</div>
        <div className="warranty"><ShieldCheck/> <span>{product.warranty||'اطلاعات گارانتی ثبت نشده است'}</span></div>
        <div className="product-facts"><span><small>برند</small><b>{product.brand||'—'}</b></span><span><small>مدل</small><b>{product.model||'—'}</b></span><span><small>کشور سازنده</small><b>{product.countryOfOrigin||'—'}</b></span><span><small>موجودی</small><b>{product.stockQuantity>0?`${product.stockQuantity} عدد`:'ناموجود'}</b></span></div>
        {product.quoteOnly?<Link className="add-cart quote" to="/quote">درخواست استعلام قیمت</Link>:<div className="purchase-box"><div className="qty" aria-label="تعداد محصول"><button aria-label="کاهش تعداد" disabled={qty<=minimum} onClick={()=>setQty(value=>Math.max(minimum,value-1))}><Minus/></button><span>{qty}</span><button aria-label="افزایش تعداد" disabled={qty>=maximum} onClick={()=>setQty(value=>Math.min(maximum,value+1))}><Plus/></button></div><button className="add-cart" disabled={!product.stockQuantity||addingToCart} aria-busy={addingToCart} onClick={addProductToCart}>{addingToCart?'در حال افزودن…':product.stockQuantity?'افزودن به سبد خرید':'ناموجود'}</button></div>}
        <div className="detail-actions"><button className={favorite?'is-favorite':''} aria-pressed={favorite} onClick={()=>toggleFavorite(product)}>{favorite?'♥ حذف از علاقه‌مندی':'♡ افزودن به علاقه‌مندی'}</button><button className={`product-compare-action${comparing?' is-comparing':''}`} aria-pressed={comparing} onClick={()=>toggleCompare(product)}><Scale size={17}/>{comparing?'حذف از مقایسه':'مقایسه کردن'}</button><Link to="/compare">مشاهده مقایسه‌ها</Link></div>
      </div>
      <aside className="product-spec-sidebar" aria-label="ویژگی‌ها و مشخصات محصول">
        {technicalSpecifications.length>0&&<section className="product-side-card product-key-features"><h2><Activity size={19}/> ویژگی‌های کلیدی</h2><ul>{technicalSpecifications.slice(0,6).map(([name,value])=><li key={name}><small>{String(value)}</small></li>)}</ul></section>}
        <section className="product-side-card product-technical-card"><h2><SlidersHorizontal size={19}/> مشخصات فنی</h2><dl><div><dt>برند</dt><dd>{product.brand||'—'}</dd></div><div><dt>مدل</dt><dd>{product.model||'—'}</dd></div><div><dt>کشور سازنده</dt><dd>{product.countryOfOrigin||'—'}</dd></div><div><dt>گارانتی</dt><dd>{product.warranty||'ثبت نشده'}</dd></div>{technicalSpecifications.slice(0,3).map(([name,value])=><div key={name}><dt>{name.replaceAll('_',' ')}</dt><dd>{String(value)}</dd></div>)}<div className="product-description-row"><dt>درباره محصول</dt><dd>{product.description||'توضیحات این محصول هنوز ثبت نشده است.'}</dd></div></dl></section>
      </aside>
      <div className="detail-sections"><section><h2>محتویات و خدمات</h2><p><b>محتویات بسته:</b> {product.packageContents||'اطلاعاتی ثبت نشده است.'}</p><p><b>گارانتی:</b> {product.warranty||'اطلاعات گارانتی ثبت نشده است.'}</p></section></div>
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
  return <main className="container page cart-page"><h1>سبد خرید</h1>{error&&<div className="form-error" role="alert">{error}</div>}{loading?<p role="status">در حال بارگذاری سبد خرید…</p>:detailed.length?<div className="cart-layout"><div className="cart-items">{detailed.map(({line,product})=><div className="cart-item" key={line.productId}><ProductImage product={product}/><div className="cart-item-info"><Link to={`/product/${product.slug}`}>{product.name}</Link><span>{product.brand||'بدون برند'}{product.model?` · ${product.model}`:''} · {product.sku}</span></div><div className="qty"><button aria-label={`کاهش تعداد ${product.name}`} disabled={line.quantity<=(product.minimumOrderQuantity||1)} onClick={()=>updateQuantity(line.productId,line.quantity-1)}><Minus/></button><span>{line.quantity}</span><button aria-label={`افزایش تعداد ${product.name}`} disabled={line.quantity>=Math.min(product.maximumOrderQuantity||99,product.stockQuantity)} onClick={()=>updateQuantity(line.productId,line.quantity+1)}><Plus/></button></div><strong>{(product.price*line.quantity).toLocaleString('fa-IR')} تومان</strong><button className="remove" aria-label={`حذف ${product.name}`} onClick={()=>removeCartItem(line.productId)}><Trash2/></button></div>)}<div className="cart-benefits"><span><ShieldCheck/> ضمانت اصالت کالا</span><span><Truck/> ارسال قابل پیگیری</span><span><RotateCcw/> پشتیبانی پس از خرید</span></div></div><aside className="cart-summary"><h3>خلاصه خرید</h3><div><span>جمع اقلام</span><b>{subtotal.toLocaleString('fa-IR')} تومان</b></div><div><span>ارسال</span><b>{settings?(shipping?`${shipping.toLocaleString('fa-IR')} تومان`:'رایگان'):'در حال محاسبه…'}</b></div><hr/><div className="total"><span>مبلغ سفارش</span><b>{total.toLocaleString('fa-IR')} تومان</b></div><button className="primary full" disabled={!settings} onClick={()=>navigate('/checkout')}>ادامه جهت تسویه‌حساب</button><Link to="/products" className="cart-continue-shopping">ادامه خرید از فروشگاه</Link></aside></div>:sourceCart.items.length?<div className="empty-state"><h2>اطلاعات یکی از کالاهای سبد در دسترس نیست</h2><p>سبد را همگام کنید یا با پشتیبانی تماس بگیرید.</p><button className="primary" onClick={()=>navigate('/products')}>بازگشت به محصولات</button></div>:<div className="empty-state"><ShoppingIcon/><h2>سبد خرید شما خالی است</h2><Link className="primary" to="/products">مشاهده محصولات</Link></div>}</main>
}
function ShoppingIcon(){return <Grid3X3/>}

function Checkout(){
  const {cart,cartReady,notify,syncCart,user,demoMode}=useStore(),[serverCart,setServerCart]=useState(null),[settings,setSettings]=useState(null),[loadError,setLoadError]=useState(''),[submitting,setSubmitting]=useState(false),[form,setForm]=useState({fullName:'',mobile:'',province:'تهران',city:'تهران',address:'',postalCode:'',notes:''});
  const idempotencyKey=useRef(typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():`checkout-${Date.now()}`);
  const cartKey=cart.items.map(item=>`${item.productId}:${item.quantity}`).join('|');
  useEffect(()=>{let active=true;if(!cartReady||demoMode)return()=>{active=false};Promise.all([api.settings(),syncCart().then(()=>api.cart(cart.id))]).then(([storeSettings,savedCart])=>{if(active){setSettings(storeSettings);setServerCart(savedCart);setLoadError('')}}).catch(error=>{if(active)setLoadError(error.message)});return()=>{active=false}},[cart.id,cartKey,cartReady,demoMode]);
  useEffect(()=>{if(user)setForm(current=>({...current,fullName:current.fullName||user.name,mobile:current.mobile||user.phone,province:current.province||user.profile?.province||'تهران',city:current.city||user.profile?.city||'تهران',address:current.address||user.profile?.address||'',postalCode:current.postalCode||user.profile?.postalCode||''}))},[user?.id]);
  const sourceCart=serverCart?.id===cart.id?serverCart:cart;
  const detailed=sourceCart.items.map(line=>({line,product:line.product})).filter(x=>x.product);
  const subtotal=detailed.reduce((s,x)=>s+x.product.price*x.line.quantity,0),shipping=settings?(subtotal>=settings.freeShippingThreshold?0:settings.shippingFee):0,total=subtotal+shipping;
  const deliveryAddress=[form.province,form.city,form.address].filter(Boolean).join('، ');
  const submit=async(e)=>{
    e.preventDefault();
    if(isDemoFrontend){notify('این نسخه فقط برای نمایش است؛ سفارش به سرور ارسال نمی‌شود.','error');return}
    if(demoMode){notify('در حساب نمایشی امکان ثبت سفارش واقعی وجود ندارد','error');return}
    setSubmitting(true);
    try{await syncCart();const order=await api.checkout({cartId:cart.id,customer:form,idempotencyKey:idempotencyKey.current});if(!order.payment?.redirectUrl)throw new Error('نشانی انتقال به درگاه از سرور دریافت نشد');window.location.assign(order.payment.redirectUrl)}
    catch(err){if(err.code==='PAYMENT_REQUEST_FAILED')idempotencyKey.current=typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():`checkout-${Date.now()}`;notify(err.message,'error')}
    finally{setSubmitting(false)}
  };
  return <main className="container page"><h1>تکمیل سفارش</h1>{loadError&&<div className="form-error" role="alert">{loadError}</div>}<p className="owner-input-note">پس از ثبت اطلاعات، برای پرداخت امن به درگاه زرین‌پال منتقل می‌شوید. سفارش تنها پس از تأیید درگاه پرداخت‌شده محسوب می‌شود.</p><form className="checkout-layout" onSubmit={submit}><section className="checkout-form"><h2>اطلاعات تحویل‌گیرنده</h2><div className="checkout-address-preview" aria-live="polite"><span><MapPin size={18}/></span><div><strong>{form.fullName||'نام تحویل‌گیرنده ثبت نشده'}</strong><small>{form.mobile||'شماره تماس ثبت نشده'}</small><p>{deliveryAddress||'نشانی تحویل را در فرم وارد کنید.'}</p>{form.postalCode&&<small>کد پستی: {form.postalCode}</small>}</div></div><div className="form-grid"><label>نام و نام خانوادگی<input required maxLength="120" value={form.fullName} onChange={e=>setForm({...form,fullName:e.target.value})}/></label><label>شماره موبایل<input required inputMode="tel" pattern="09[0-9]{9}" value={form.mobile} onChange={e=>setForm({...form,mobile:e.target.value})}/></label><label>استان<input maxLength="80" value={form.province} onChange={e=>setForm({...form,province:e.target.value})}/></label><label>شهر<input maxLength="80" value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></label><label>کد پستی<input inputMode="numeric" maxLength="10" value={form.postalCode} onChange={e=>setForm({...form,postalCode:e.target.value})}/></label><label className="full">آدرس دقیق<textarea required maxLength="1000" value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label><label className="full">توضیحات سفارش<textarea maxLength="1000" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></label></div><h2>روش پرداخت</h2><div className="payment-option"><span><strong>درگاه امن زرین‌پال</strong><small>پرداخت آنلاین؛ وضعیت سفارش پس از بازگشت از درگاه بررسی می‌شود.</small></span></div></section><aside className="cart-summary"><h3>خلاصه سفارش</h3>{detailed.map(x=><div key={x.product.id}><span>{x.product.name} × {x.line.quantity}</span><b>{(x.product.price*x.line.quantity).toLocaleString('fa-IR')}</b></div>)}<hr/><div><span>جمع اقلام</span><b>{subtotal.toLocaleString('fa-IR')} تومان</b></div><div><span>ارسال</span><b>{settings?(shipping?`${shipping.toLocaleString('fa-IR')} تومان`:'رایگان'):'در حال محاسبه…'}</b></div><div className="total"><span>مبلغ سفارش</span><b>{total.toLocaleString('fa-IR')} تومان</b></div><button className="primary full" type="submit" disabled={!detailed.length||!settings||Boolean(loadError)||submitting}>{submitting?'در حال انتقال…':'انتقال به درگاه اینترنتی'}</button></aside></form></main>
}

function PaymentResult(){
  const [searchParams]=useSearchParams(),location=useLocation(),{setCart}=useStore(),[result,setResult]=useState(null),[error,setError]=useState(''),[retrying,setRetrying]=useState(false);
  const orderId=searchParams.get('orderId')||'',token=new URLSearchParams(location.hash.slice(1)).get('token')||'';
  useEffect(()=>{
    let active=true;
    if(!orderId||!token){setError('اطلاعات بازگشت پرداخت معتبر نیست.');return()=>{active=false}}
    api.zarinpalPaymentStatus(orderId,token).then(payment=>{
      if(!active)return;
      setResult(payment);
      if(payment.paymentStatus==='paid')setCart(current=>({...current,items:[]}));
    }).catch(err=>{if(active)setError(err.message)});
    return()=>{active=false};
  },[orderId,token,setCart]);
  const retryVerification=async()=>{
    setRetrying(true);
    setError('');
    try{
      const payment=await api.retryZarinpalPayment(orderId,token);
      setResult(payment);
      if(payment.paymentStatus==='paid')setCart(current=>({...current,items:[]}));
    }catch(err){setError(err.message)}
    finally{setRetrying(false)}
  };
  const paid=result?.paymentStatus==='paid';
  const canceled=['cancelled','failed'].includes(result?.paymentStatus);
  return <main className="container page success-page"><div className="success-icon">{paid?<Check/>:<ShieldCheck/>}</div><h1>{paid?'پرداخت با موفقیت تأیید شد':canceled?'پرداخت انجام نشد':'بررسی وضعیت پرداخت'}</h1>{error&&<p role="alert">{error}</p>}{!result?<p>در حال بررسی پاسخ زرین‌پال…</p>:paid?<><p>پرداخت سفارش با تأیید سرور ثبت شد.</p><p>شماره سفارش: <b>{result.number}</b></p><p>مبلغ پرداخت‌شده: <b>{Number(result.total).toLocaleString('fa-IR')} تومان</b></p><Link className="primary" to={`/track/${result.id}`}>پیگیری سفارش</Link></>:canceled?<><p>پرداخت تأیید نشد و سفارش پرداخت‌شده محسوب نمی‌شود؛ اقلام سبد خرید حفظ شده‌اند.</p><Link className="primary" to="/cart">بازگشت به سبد خرید</Link></>:<><p>هنوز تأیید قطعی از درگاه دریافت نشده است. این سفارش پرداخت‌شده محسوب نمی‌شود.</p><p>شماره سفارش: <b>{result.number}</b></p><button className="primary" type="button" onClick={retryVerification} disabled={retrying}>{retrying?'در حال بررسی…':'بررسی دوباره پرداخت'}</button><Link className="primary" to="/contact">تماس با پشتیبانی</Link></>}</main>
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
    <Link className={section==='favorites'?'active':''} to="/favorites">علاقه‌مندی‌ها</Link><Link to="/compare">لیست مقایسه‌ها</Link><Link to="/lists">لیست‌های خرید</Link>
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

function AdminTrendChart({stats,isDemo}){
  const labels=stats.trendLabels||[];
  const charts=[
    {key:'sales',title:'فروش پرداخت‌شده',values:stats.monthlySalesTrend||[],format:value=>`${Number(value).toLocaleString('fa-IR')} تومان`},
    {key:'logins',title:'کاربران واردشده',values:stats.monthlyLoginTrend||[],format:value=>`${Number(value).toLocaleString('fa-IR')} کاربر`}
  ];
  return <div className="admin-trends">{charts.map(chart=>{
    const peak=Math.max(1,...chart.values);
    return <article className="admin-trend-card" key={chart.key}><header><h2>{chart.title}</h2>{isDemo&&<span>دادهٔ آزمایشی</span>}</header><div className="admin-trend-bars" role="img" aria-label={`${chart.title} در شش ماه اخیر`}>
      {chart.values.map((value,index)=><div className="admin-trend-column" key={`${chart.key}-${index}`}><strong>{chart.format(value)}</strong><i style={{height:`${Math.max(4,(value/peak)*100)}%`}}/><small>{labels[index]||`ماه ${index+1}`}</small></div>)}
    </div></article>
  })}</div>
}

function Admin(){
  const {section:routeSection='dashboard'}=useParams(),navigate=useNavigate(),{user,demoMode,sessionReady,signIn,signOut,notify}=useStore();
  const adminApi=demoMode?demoApi:api;
  const [phone,setPhone]=useState(''),[password,setPassword]=useState(''),[loginError,setLoginError]=useState(''),[busy,setBusy]=useState(false);
  const [stats,setStats]=useState(null),[orders,setOrders]=useState([]),[products,setProducts]=useState([]),[offerProducts,setOfferProducts]=useState([]),[categories,setCategories]=useState([]),[brands,setBrands]=useState([]),[quotes,setQuotes]=useState([]),[users,setUsers]=useState([]),[settings,setSettings]=useState(null);
  const [loading,setLoading]=useState(false),[savingProduct,setSavingProduct]=useState(false),[savingOffers,setSavingOffers]=useState(false),[error,setError]=useState(''),[productForm,setProductForm]=useState(emptyProductForm),[productFiles,setProductFiles]=useState([]),[editingProduct,setEditingProduct]=useState(null),[categoryForm,setCategoryForm]=useState({name:'',slug:'',description:''}),[brandForm,setBrandForm]=useState({name:'',slug:'',country:''});
  const section=routeSection||'dashboard';
  const load=useCallback(async()=>{
    if(!user||!['admin','super_admin','demo_admin'].includes(user.role))return;
    setLoading(true);setError('');
    try{
      if(section==='dashboard'){const [nextStats,nextOrders]=await Promise.all([adminApi.adminStats(),adminApi.adminOrders()]);setStats(nextStats);setOrders(nextOrders)}
      if(section==='products'){const [result,categoryList,brandList,nextSettings]=await Promise.all([adminApi.adminProducts(),adminApi.adminCategories(),adminApi.adminBrands(),adminApi.settings()]);setProducts(result.items);setCategories(categoryList);setBrands(brandList);setSettings(nextSettings)}
      if(section==='offers'){const [nextSettings,nextProducts]=await Promise.all([adminApi.settings(),fetchAdminProducts(adminApi)]);setSettings(nextSettings);setOfferProducts(nextProducts)}
      if(section==='orders')setOrders(await adminApi.adminOrders());
      if(section==='quotes')setQuotes(await adminApi.adminQuotes());
      if(section==='categories')setCategories(await adminApi.adminCategories());
      if(section==='brands')setBrands(await adminApi.adminBrands());
      if(section==='settings')setSettings(await adminApi.settings());
      if(section==='users')setUsers(await adminApi.adminUsers());
    }catch(err){setError(err.message)}finally{setLoading(false)}
  },[user?.id,user?.role,section,demoMode]);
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
    if(savingProduct)return;
    setSavingProduct(true);
    try{
      const currentImages=productForm.images||[];
      if(currentImages.length+productFiles.length>5)throw new Error('حداکثر پنج تصویر برای هر محصول مجاز است');
      const price=Number(productForm.price),originalPrice=productForm.onSale?Number(productForm.originalPrice):price;
      if(!Number.isFinite(price)||!Number.isFinite(originalPrice))throw new Error('قیمت محصول معتبر نیست');
      if(productForm.onSale&&(price<=0||originalPrice<=price))throw new Error('قیمت تخفیف‌خورده باید بیشتر از صفر و کمتر از قیمت اصلی باشد');
      const discountPercentage=productForm.onSale?Math.round((1-price/originalPrice)*100):0;
      const newImages=productFiles.length?(demoMode?await Promise.all(productFiles.map(readImageAsDataUrl)):await adminApi.uploadProductImages(productFiles)):[];
      const specifications=Object.fromEntries((productForm.specificationsText||'').split(/\r?\n/).map(line=>line.split(':')).filter(parts=>parts.length>1&&parts[0].trim()&&parts.slice(1).join(':').trim()).map(parts=>[parts[0].trim(),parts.slice(1).join(':').trim()]));
      const body={...productForm,price,originalPrice,discountPercentage,stockQuantity:Number(productForm.stockQuantity),images:[...currentImages,...newImages],adminManagedImages:true,specifications};
      if(editingProduct)await adminApi.updateProduct(editingProduct.id,body);else await adminApi.createProduct(body);
      setEditingProduct(null);setProductForm(emptyProductForm);setProductFiles([]);await load();notify('محصول ذخیره شد');
    }catch(err){setError(err.message)}finally{setSavingProduct(false)}
  };
  const startEditing=product=>{
    setEditingProduct(product);
    setProductForm({...emptyProductForm,...product,isAmazingOffer:(settings?.amazingOfferProductIds||[]).includes(product.id),specificationsText:Object.entries(product.specifications||{}).map(([key,value])=>`${key}:${value}`).join('\n'),images:[...(product.images||[])]});
    setProductFiles([]);
    window.scrollTo({top:0,behavior:'smooth'});
  };
  const saveOrderStatus=async(order,status)=>{
    try{await adminApi.updateOrderStatus(order.id,status);await load();notify('وضعیت سفارش به‌روزرسانی شد')}
    catch(err){setError(err.message)}
  };
  const addCategory=async e=>{
    e.preventDefault();
    try{await adminApi.createCategory(categoryForm);setCategoryForm({name:'',slug:'',description:''});await load();notify('دسته‌بندی ایجاد شد')}
    catch(err){setError(err.message)}
  };
  const addBrand=async e=>{
    e.preventDefault();
    try{await adminApi.createBrand(brandForm);setBrandForm({name:'',slug:'',country:''});await load();notify('برند ایجاد شد')}
    catch(err){setError(err.message)}
  };
  const saveSettings=async e=>{
    e.preventDefault();
    try{await adminApi.updateSettings({...settings,shippingFee:Number(settings.shippingFee),freeShippingThreshold:Number(settings.freeShippingThreshold)});await load();notify('تنظیمات ذخیره شد')}
    catch(err){setError(err.message)}
  };
  const saveOffers=async e=>{
    e.preventDefault();
    if(savingOffers)return;
    setSavingOffers(true);setError('');
    try{
      await adminApi.updateSettings({...settings,amazingOfferProductIds:settings.amazingOfferProductIds||[]});
      await load();notify('پیشنهادهای شگفت‌انگیز ذخیره شدند');
    }catch(err){setError(err.message)}finally{setSavingOffers(false)}
  };
  if(!sessionReady&&!user)return <main className="container page"><p>در حال بررسی نشست مدیر…</p></main>;
  if(!user)return <main className="container page auth-page"><form className="auth-box" onSubmit={login}><h1>ورود مدیر فروشگاه</h1>
    <label>شماره موبایل مدیر<input required inputMode="tel" autoComplete="username" pattern="09[0-9]{9}" value={phone} onChange={e=>setPhone(e.target.value)}/></label>
    <label>رمز عبور مدیر<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label>
    {loginError&&<div className="form-error" role="alert">{loginError}</div>}<button className="primary full" disabled={busy}>{busy?'در حال ورود…':'ورود به پنل مدیریت'}</button></form></main>;
  if(!['admin','super_admin','demo_admin'].includes(user.role))return <main className="container page"><div className="empty-state"><h1>این حساب دسترسی مدیریت ندارد</h1><button className="primary" onClick={()=>signOut().then(()=>navigate('/admin')).catch(err=>setError(err.message))}>خروج از حساب مشتری</button></div></main>;
  const nav=[['dashboard','نمای کلی'],['products','محصولات'],['offers','پیشنهاد شگفت‌انگیز'],['orders','سفارش‌ها'],['quotes','استعلام‌ها'],['categories','دسته‌بندی‌ها'],['brands','برندها'],['users','کاربران'],['settings','تنظیمات']];
  const discountPreview=productForm.onSale&&Number(productForm.originalPrice)>Number(productForm.price)?Math.round((1-Number(productForm.price)/Number(productForm.originalPrice))*100):0;
  const field=(label,key,type='text')=><label key={key} className="admin-field">{label}<input required={['name','sku','slug','price','stockQuantity'].includes(key)||(productForm?.onSale&&key==='originalPrice')} min={type==='number'?'0':undefined} step={type==='number'?'1':undefined} type={type} value={productForm?.[key]??''} onChange={e=>setProductForm({...productForm,[key]:e.target.value})}/></label>;
  return <main className="admin-page"><aside><div className="admin-brand">تجهیزات پزشکی سینا</div>{nav.map(([key,label])=><Link key={key} className={section===key?'active':''} to={key==='dashboard'?'/admin':`/admin/${key}`}>{label}</Link>)}<button onClick={()=>signOut().then(()=>navigate('/admin')).catch(err=>setError(err.message))}>خروج مدیر</button></aside>
    <section><h1>{nav.find(item=>item[0]===section)?.[1]||'داشبورد مدیریت'}</h1>{user.role==='demo_admin'&&<div className="demo-notice" role="note"><strong>حالت آزمایشی پنل</strong><span>آمار و سفارش‌ها ساختگی‌اند؛ تغییرات محصولات فقط در فضای ذخیره‌سازی همین مرورگر می‌مانند و هیچ داده واقعی کاربر نمایش داده نمی‌شود.</span></div>}{error&&<div className="form-error" role="alert">{error}</div>}{loading&&<p>در حال بارگذاری…</p>}
      {section==='dashboard'&&stats&&<><div className="admin-stats">{[[stats.todayOrders,'سفارش امروز'],[Number(stats.todaySales||0).toLocaleString('fa-IR'),'فروش پرداخت‌شده امروز'],[Number(stats.monthlySales||0).toLocaleString('fa-IR'),'فروش پرداخت‌شده ماه'],[stats.totalProducts,'کل محصولات'],[stats.lowStock,'کمبود موجودی'],[stats.pendingOrders,'سفارش در جریان'],[stats.pendingQuotes,'استعلام جدید'],[stats.totalCustomers,'کل مشتریان']].map(([value,label])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><AdminTrendChart stats={stats} isDemo={user.role==='demo_admin'}/><h2>آخرین سفارش‌ها</h2><div className="admin-table"><table><thead><tr><th>شماره</th><th>مشتری</th><th>مبلغ</th><th>وضعیت</th></tr></thead><tbody>{orders.slice(0,8).map(order=><tr key={order.id}><td>{order.number}</td><td>{order.customer?.fullName||'کاربر آزمایشی'}</td><td>{Number(order.total||0).toLocaleString('fa-IR')} تومان</td><td>{order.status}</td></tr>)}</tbody></table></div></>}
      {section==='products'&&<><form className="checkout-form admin-product-form" onSubmit={saveProduct}>
        <header className="admin-product-form-header"><span>مدیریت کاتالوگ</span><h2>{editingProduct?'ویرایش محصول':'افزودن محصول جدید'}</h2><p>مشخصات، قیمت و تصاویر محصول را ثبت کنید تا در فروشگاه نمایش داده شود.</p></header>
        <section className="admin-form-section"><header><b>۱</b><div><h3>اطلاعات پایه</h3><p>نام و دسته‌بندی محصول را وارد کنید.</p></div></header><div className="form-grid">
          {field('نام محصول','name')}{field('کد محصول (SKU)','sku')}{field('نامک لاتین','slug')}
          <label className="admin-field">دسته‌بندی<select required value={productForm?.categoryId||''} onChange={e=>setProductForm({...productForm,categoryId:e.target.value})}><option value="">انتخاب دسته‌بندی</option>{categories.map(category=><option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <label className="admin-field">برند ثبت‌شده<select value={productForm?.brandId||''} onChange={e=>{const brand=brands.find(item=>item.id===e.target.value);setProductForm({...productForm,brandId:e.target.value,brand:brand?.name||''})}}><option value="">بدون برند ثبت‌شده</option>{brands.map(brand=><option key={brand.id} value={brand.id}>{brand.name}</option>)}</select></label>
          {field('نام برند (در صورت نیاز)','brand')}{field('مدل','model')}{field('کشور سازنده','countryOfOrigin')}
        </div></section>
        <section className="admin-form-section"><header><b>۲</b><div><h3>قیمت و موجودی</h3><p>قیمت فروش را به تومان وارد کنید.</p></div></header><div className="form-grid">
          {productForm?.onSale?<>{field('قیمت اصلی (تومان)','originalPrice','number')}{field('قیمت تخفیف‌خورده (تومان)','price','number')}</>:field('قیمت فروش (تومان)','price','number')}
          {field('موجودی','stockQuantity','number')}
          <label className="admin-check"><input type="checkbox" checked={Boolean(productForm?.onSale)} onChange={e=>setProductForm({...productForm,onSale:e.target.checked})}/><span>محصول تخفیف‌دار</span></label>
          {productForm?.onSale&&<div className="admin-discount-preview"><span>درصد تخفیف محاسبه‌شده</span><strong>{discountPreview?`${discountPreview.toLocaleString('fa-IR')}٪`:'پس از واردکردن هر دو قیمت نمایش داده می‌شود'}</strong></div>}
        </div></section>
        <section className="admin-form-section"><header><b>۳</b><div><h3>توضیحات و ویژگی‌ها</h3><p>اطلاعاتی بنویسید که به انتخاب بهتر محصول کمک کند.</p></div></header><div className="form-grid">
          <label className="admin-field full">توضیح کوتاه<textarea maxLength="500" value={productForm?.shortDescription||''} onChange={e=>setProductForm({...productForm,shortDescription:e.target.value})}/></label>
          <label className="admin-field full">توضیحات محصول<textarea maxLength="10000" value={productForm?.description||''} onChange={e=>setProductForm({...productForm,description:e.target.value})}/></label>
          <label className="admin-field full">ویژگی‌های کلیدی <small>هر ویژگی را در یک خط و به‌شکل «ویژگی: مقدار» بنویسید.</small><textarea value={productForm?.specificationsText||''} onChange={e=>setProductForm({...productForm,specificationsText:e.target.value})} placeholder={'نوع: دیجیتال\nمدل: نمونه'}/></label>
          <label className="admin-field full">گارانتی<textarea maxLength="1000" value={productForm?.warranty||''} onChange={e=>setProductForm({...productForm,warranty:e.target.value})}/></label>
        </div></section>
        <section className="admin-form-section"><header><b>۴</b><div><h3>تصاویر محصول</h3><p>حداکثر ۵ تصویر JPEG، PNG یا WebP؛ هر تصویر تا {demoMode?'۶۰۰ کیلوبایت':'۳ مگابایت'}.</p></div></header><div className="form-grid">
          <label className="admin-upload-field full"><span>انتخاب تصویر برای افزودن به گالری</span><input aria-label="انتخاب تصاویر محصول" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={event=>{const files=Array.from(event.target.files||[]),limit=demoMode?600*1024:3*1024*1024;if((productForm.images||[]).length+files.length>5){setError('حداکثر پنج تصویر برای هر محصول مجاز است');event.target.value='';return}const invalid=files.find(file=>!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>limit);if(invalid){setError(`فرمت یا حجم فایل «${invalid.name}» مجاز نیست`);event.target.value='';return}setError('');setProductFiles(files)}}/><small>{(productForm.images||[]).length+productFiles.length} از ۵ تصویر انتخاب شده{demoMode?' · در حالت نمایشی فایل‌ها فقط در همین مرورگر ذخیره می‌شوند.':''}</small></label>
          {(productForm.images||[]).length>0&&<div className="admin-image-previews full">{productForm.images.map((image,index)=><div key={`${image}-${index}`}><img src={image} alt={`تصویر فعلی ${index+1}`}/><button type="button" onClick={()=>setProductForm({...productForm,images:productForm.images.filter((_,imageIndex)=>imageIndex!==index)})}>حذف تصویر</button></div>)}</div>}
          {productFiles.length>0&&<div className="admin-selected-files full" aria-live="polite">{productFiles.map(file=><span key={`${file.name}-${file.lastModified}`}>{file.name}</span>)}</div>}
        </div></section>
        <section className="admin-form-section"><header><b>۵</b><div><h3>نمایش در فروشگاه</h3><p>وضعیت انتشار و نشان‌های محصول را انتخاب کنید.</p></div></header><div className="admin-check-grid">
          <label className="admin-check"><input type="checkbox" checked={productForm?.published!==false} onChange={e=>setProductForm({...productForm,published:e.target.checked})}/><span>انتشار محصول</span></label>
          <label className="admin-check"><input type="checkbox" checked={Boolean(productForm?.featured)} onChange={e=>setProductForm({...productForm,featured:e.target.checked})}/><span>پیشنهاد ویژه</span></label>
          <label className="admin-check"><input type="checkbox" checked={Boolean(productForm?.bestSeller)} onChange={e=>setProductForm({...productForm,bestSeller:e.target.checked})}/><span>پرفروش</span></label>
          <label className="admin-check"><input type="checkbox" checked={Boolean(productForm?.newArrival)} onChange={e=>setProductForm({...productForm,newArrival:e.target.checked})}/><span>تازه‌وارد</span></label>
        </div><label className="admin-field admin-offer-select">نوع نمایش محصول<select value={productForm?.isAmazingOffer?'amazing':'normal'} onChange={e=>setProductForm({...productForm,isAmazingOffer:e.target.value==='amazing'})}><option value="normal">عادی</option><option value="amazing">پیشنهاد شگفت‌انگیز</option></select><small>محصولات شگفت‌انگیز در فروشگاه با نشان ویژه مشخص می‌شوند.</small></label></section>
        <div className="admin-form-actions"><button className="primary" disabled={savingProduct}>{savingProduct?'در حال ذخیره…':editingProduct?'ذخیره تغییرات':'ثبت محصول'}</button>{editingProduct&&<button type="button" className="text-button" onClick={()=>{setProductForm(emptyProductForm);setProductFiles([]);setEditingProduct(null)}}>انصراف</button>}</div>
      </form>
        <div className="admin-table"><table><thead><tr><th>محصول</th><th>موجودی</th><th>قیمت</th><th>وضعیت</th><th>عملیات</th></tr></thead><tbody>{products.map(product=><tr key={product.id}><td>{product.name}</td><td>{product.stockQuantity}</td><td>{Number(product.price||0).toLocaleString('fa-IR')}</td><td>{product.published?'منتشرشده':'پیش‌نویس'}</td><td><button onClick={()=>startEditing(product)}>ویرایش</button>{product.published&&<button onClick={async()=>{if(window.confirm('این محصول از فروشگاه حذف شود؟')){try{await adminApi.deleteProduct(product.id);await load()}catch(err){setError(err.message)}}}}>حذف محصول</button>}</td></tr>)}</tbody></table></div></>}
      {section==='offers'&&settings&&<form className="checkout-form admin-offers-form" onSubmit={saveOffers}>
        <p>محصولات منتشرشده‌ای را که می‌خواهید در پیشنهاد شگفت‌انگیز صفحهٔ اصلی نمایش داده شوند انتخاب کنید. درصد تخفیف محصول در انتخاب آن نقشی ندارد.</p>
        <div className="admin-offer-product-list">{offerProducts.filter(product=>product.published!==false).map(product=><label key={product.id}>
          <input type="checkbox" checked={(settings.amazingOfferProductIds||[]).includes(product.id)} onChange={event=>setSettings(current=>{
            const ids=current.amazingOfferProductIds||[];
            return {...current,amazingOfferProductIds:event.target.checked?[...new Set([...ids,product.id])]:ids.filter(id=>id!==product.id)};
          })}/>
          <ProductImage product={product}/><span><strong>{product.name}</strong><small>{Number(product.price||0).toLocaleString('fa-IR')} تومان</small></span>
        </label>)}</div>
        {!offerProducts.some(product=>product.published!==false)&&<p className="owner-input-note">محصول منتشرشده‌ای برای انتخاب وجود ندارد.</p>}
        <button className="primary" disabled={savingOffers}>{savingOffers?'در حال ذخیره…':'ذخیره پیشنهادها'}</button>
      </form>}
      {section==='orders'&&<div className="admin-table"><table><thead><tr><th>شماره / مشتری</th><th>مبلغ</th><th>وضعیت</th><th>به‌روزرسانی</th></tr></thead><tbody>{orders.map(order=><tr key={order.id}><td>{order.number}<br/>{order.customer?.fullName||'کاربر آزمایشی'} · {order.customer?.mobile||'—'}</td><td>{Number(order.total||0).toLocaleString('fa-IR')} تومان</td><td>{order.status}<br/><small>{order.payment?.status==='not_configured'?'پرداخت آنلاین پیکربندی نشده':order.payment?.status==='paid'?'پرداخت‌شده':'نمونه آزمایشی'}</small></td><td><select value={order.status.replace(/ \(نمونه\)$/,'')} onChange={e=>saveOrderStatus(order,e.target.value)}>{['در انتظار پرداخت','در حال پردازش','ارسال شده','تحویل شده','لغو شده'].map(status=><option key={status}>{status}</option>)}</select></td></tr>)}</tbody></table></div>}
      {section==='quotes'&&<div className="admin-table"><table><thead><tr><th>نام و سازمان</th><th>تماس</th><th>شرح درخواست</th><th>وضعیت</th></tr></thead><tbody>{quotes.map(quote=><tr key={quote.id}><td>{quote.name}<br/>{quote.organization}</td><td>{quote.phone}</td><td>{quote.notes||'—'}</td><td><select value={quote.status} onChange={async e=>{try{await adminApi.updateQuoteStatus(quote.id,e.target.value);await load()}catch(err){setError(err.message)}}}>{['جدید','در حال پیگیری','پاسخ داده شد','بسته شد'].map(status=><option key={status}>{status}</option>)}</select></td></tr>)}</tbody></table></div>}
      {section==='categories'&&<><form className="track-form" onSubmit={addCategory}><input required placeholder="نام دسته‌بندی" value={categoryForm.name} onChange={e=>setCategoryForm({...categoryForm,name:e.target.value})}/><input required placeholder="نامک لاتین" value={categoryForm.slug} onChange={e=>setCategoryForm({...categoryForm,slug:e.target.value})}/><button className="primary">افزودن</button></form><div className="admin-table"><table><thead><tr><th>نام دسته</th><th>نامک</th><th>نمایش</th><th>عملیات</th></tr></thead><tbody>{categories.map(category=><tr key={category.id}><td><input aria-label={`نام ${category.name}`} value={category.name} onChange={e=>setCategories(items=>items.map(item=>item.id===category.id?{...item,name:e.target.value}:item))}/></td><td><input aria-label={`نامک ${category.name}`} value={category.slug} onChange={e=>setCategories(items=>items.map(item=>item.id===category.id?{...item,slug:e.target.value}:item))}/></td><td>{category.visible===false?'پنهان':'نمایش'}</td><td><button onClick={async()=>{try{await adminApi.updateCategory(category.id,category);await load()}catch(err){setError(err.message)}}}>ذخیره</button><button onClick={async()=>{if(window.confirm('این دسته حذف شود؟')){try{await adminApi.deleteCategory(category.id);await load()}catch(err){setError(err.message)}}}}>حذف</button></td></tr>)}</tbody></table></div></>}
      {section==='brands'&&<><form className="track-form" onSubmit={addBrand}><input required placeholder="نام برند" value={brandForm.name} onChange={e=>setBrandForm({...brandForm,name:e.target.value})}/><input required placeholder="نامک لاتین" value={brandForm.slug} onChange={e=>setBrandForm({...brandForm,slug:e.target.value})}/><input placeholder="کشور سازنده" value={brandForm.country} onChange={e=>setBrandForm({...brandForm,country:e.target.value})}/><button className="primary">افزودن برند</button></form><div className="admin-table"><table><thead><tr><th>نام برند</th><th>نامک</th><th>کشور</th><th>نمایش</th><th>عملیات</th></tr></thead><tbody>{brands.map(brand=><tr key={brand.id}><td><input aria-label={`نام برند ${brand.name}`} value={brand.name} onChange={e=>setBrands(items=>items.map(item=>item.id===brand.id?{...item,name:e.target.value}:item))}/></td><td><input aria-label={`نامک برند ${brand.name}`} value={brand.slug} onChange={e=>setBrands(items=>items.map(item=>item.id===brand.id?{...item,slug:e.target.value}:item))}/></td><td><input aria-label={`کشور برند ${brand.name}`} value={brand.country||''} onChange={e=>setBrands(items=>items.map(item=>item.id===brand.id?{...item,country:e.target.value}:item))}/></td><td>{brand.visible===false?'پنهان':'نمایش'}</td><td><button onClick={async()=>{try{await adminApi.updateBrand(brand.id,brand);await load()}catch(err){setError(err.message)}}}>ذخیره</button><button onClick={async()=>{if(window.confirm('این برند از فهرست عمومی پنهان شود؟')){try{await adminApi.deleteBrand(brand.id);await load()}catch(err){setError(err.message)}}}}>پنهان‌کردن</button></td></tr>)}</tbody></table></div></>}
      {section==='settings'&&settings&&<form className="checkout-form" onSubmit={saveSettings}><div className="form-grid">
        <p className="owner-input-note full">شماره و نشانی ثبت‌شده در این بخش به‌صورت عمومی نمایش داده می‌شود؛ فقط اطلاعات تماس تأییدشده را وارد کنید.</p>
        <label>نام فروشگاه<input required value={settings.name||''} onChange={e=>setSettings({...settings,name:e.target.value})}/></label>
        <label>تلفن پشتیبانی<input value={settings.phone||''} onChange={e=>setSettings({...settings,phone:e.target.value})}/></label>
        <label>هزینه ارسال (تومان)<input required type="number" min="0" value={settings.shippingFee} onChange={e=>setSettings({...settings,shippingFee:e.target.value})}/></label>
        <label>حد ارسال رایگان (تومان)<input required type="number" min="0" value={settings.freeShippingThreshold} onChange={e=>setSettings({...settings,freeShippingThreshold:e.target.value})}/></label>
        <label className="full">نشانی فروشگاه<textarea value={settings.address||''} onChange={e=>setSettings({...settings,address:e.target.value})}/></label>
      </div><button className="primary">ذخیره تنظیمات</button></form>}
      {section==='users'&&<div className="admin-table"><table><thead><tr><th>نام</th><th>موبایل</th><th>نقش</th><th>وضعیت</th><th>ثبت‌نام</th><th>عملیات</th></tr></thead><tbody>{users.map(item=><tr key={item.id}><td>{item.name}</td><td>{item.phone}</td><td>{item.role}</td><td>{item.active?'فعال':'غیرفعال'}</td><td>{new Date(item.createdAt).toLocaleDateString('fa-IR')}</td><td>{item.id!==user.id&&<button onClick={async()=>{try{await adminApi.updateUserActive(item.id,!item.active);await load()}catch(err){setError(err.message)}}}>{item.active?'غیرفعال‌کردن':'فعال‌کردن'}</button>}</td></tr>)}</tbody></table></div>}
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
      {isDemoFrontend&&<p className="content-notice">توجه: این نسخه نمایشی است؛ ثبت سفارش، پرداخت یا موجودی کالا به سرور واقعی متصل نیست.</p>}
    </section>
    <div className="content-page-cta"><div><strong>پرسشی دربارهٔ یک محصول دارید؟</strong><span>برای راهنمایی دربارهٔ مشخصات یا استعلام، با ما در ارتباط باشید.</span></div><Link className="primary" to="/#contact">راه‌های تماس <ArrowLeft size={17}/></Link></div>
  </main>
}
function ContactPage(){
  const [settings,setSettings]=useState(null),[loadError,setLoadError]=useState('');
  useEffect(()=>{let active=true;api.settings().then(value=>{if(active){setSettings(value);setLoadError('')}}).catch(error=>{if(active)setLoadError(error.message)});return()=>{active=false}},[]);
  const contact=getPublicContact(settings);
  const hasDirectContact=Boolean(contact.phone||contact.whatsappUrl);
  return <main className="container page content-page contact-page" dir="rtl">
    <header className="content-page-hero">
      <span className="content-eyebrow">پشتیبانی و پاسخ‌گویی</span>
      <h1>ارتباط با تجهیزات پزشکی سینا</h1>
      <p>برای پرسش دربارهٔ محصولات یا استعلام قیمت، از راه‌های تماس ثبت‌شده یا فرم آنلاین استفاده کنید.</p>
    </header>
    <section className="contact-methods" aria-label="راه‌های ارتباطی">{loadError&&<div className="form-error full" role="alert">اطلاعات تماس بارگذاری نشد: {loadError}</div>}
      {contact.phone&&<article className="contact-method"><span className="content-icon"><PhoneCall size={21}/></span><div><h2>تماس تلفنی</h2><p>برای گفت‌وگوی مستقیم با فروشگاه تماس بگیرید.</p><div className="contact-links"><a href={contact.phoneHref} dir="ltr">{contact.phone}</a></div></div></article>}
      {contact.whatsappUrl&&<article className="contact-method"><span className="content-icon"><MessageCircle size={21}/></span><div><h2>واتساپ</h2><p>برای پیام‌رسانی با فروشگاه از لینک زیر استفاده کنید.</p><a className="contact-email" href={contact.whatsappUrl} target="_blank" rel="noreferrer">گفت‌وگو در واتساپ</a></div></article>}
      {contact.address&&<article className="contact-method contact-address"><span className="content-icon"><MapPin size={21}/></span><div><h2>نشانی فروشگاه</h2><p>{contact.address}</p></div></article>}
      {!hasDirectContact&&<article className="contact-method"><span className="content-icon"><MessageCircle size={21}/></span><div><h2>درخواست استعلام</h2><p>راه تماس مستقیم هنوز در تنظیمات فروشگاه ثبت نشده است؛ برای پیگیری محصول، درخواست خود را از فرم آنلاین ارسال کنید.</p><Link className="primary" to="/quote">ثبت درخواست استعلام</Link></div></article>}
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
  const previousPath=useRef(location.pathname),[transition,setTransition]=useState(false),[scrollProgress,setScrollProgress]=useState(0);
  const [categoryMenuOpen,setCategoryMenuOpen]=useState(false),[categoryMenuTrigger,setCategoryMenuTrigger]=useState(null);
  useEffect(()=>{
    let frame=0;
    const update=()=>{
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>{
        const height=document.documentElement.scrollHeight-window.innerHeight;
        setScrollProgress(height>0?Math.min(1,Math.max(0,window.scrollY/height)):0);
      });
    };
    update();
    window.addEventListener('scroll',update,{passive:true});
    window.addEventListener('resize',update);
    return()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',update);window.removeEventListener('resize',update)};
  },[location.pathname]);
  useEffect(()=>{
    if(previousPath.current===location.pathname)return;
    previousPath.current=location.pathname;
    if(location.state?.showRouteTransition!==true){setTransition(false);return}
    setTransition(true);
    const timer=setTimeout(()=>setTransition(false),780);
    return()=>clearTimeout(timer);
  },[location.pathname,location.state]);
  return <><div className="site-scroll-progress" aria-hidden="true"><i style={{transform:`scaleX(${scrollProgress})`}}/></div><Header categoryMenuOpen={categoryMenuOpen} onOpenCategories={trigger=>{setCategoryMenuTrigger(trigger);setCategoryMenuOpen(true)}}/><div className={`route-stage${location.pathname==='/'?' home-route':''}`} key={location.pathname}><Routes>
    <Route path="/" element={<Home/>}/><Route path="/products" element={<Catalog/>}/><Route path="/category/:category" element={<Catalog/>}/><Route path="/brand/:brand" element={<Catalog/>}/><Route path="/search" element={<Catalog/>}/>
    <Route path="/product/:slug" element={<ProductDetail/>}/><Route path="/cart" element={<Cart/>}/><Route path="/checkout" element={<Checkout/>}/><Route path="/payment-result" element={<PaymentResult/>}/><Route path="/compare" element={<Comparison/>}/><Route path="/finder" element={<Finder/>}/><Route path="/quote" element={<Quote/>}/>
    <Route path="/login" element={<Auth/>}/><Route path="/register" element={<Auth/>}/><Route path="/account" element={<Account/>}/><Route path="/account/quotes" element={<Account/>}/><Route path="/favorites" element={<Account/>}/><Route path="/track/:id?" element={<Track/>}/>
    <Route path="/admin" element={<Admin/>}/><Route path="/admin/:section" element={<Admin/>}/>
    <Route path="/offers" element={<Catalog saleOnly/>}/><Route path="/bundles" element={<StaticPage title="پک‌ها و بسته‌های ویژه"/>}/>
    <Route path="/lists" element={<ShoppingLists/>}/><Route path="/orders" element={<Account/>}/>
    <Route path="/shipping" element={<StaticPage title="روش‌های ارسال"/>}/><Route path="/returns" element={<StaticPage title="رویه بازگشت"/>}/><Route path="/warranty" element={<StaticPage title="گارانتی"/>}/><Route path="/faq" element={<StaticPage title="پرسش‌های متداول"/>}/><Route path="/about" element={<AboutPage/>}/><Route path="/contact" element={<ContactPage/>}/><Route path="/blog" element={<StaticPage title="مجله سلامت"/>}/><Route path="/privacy" element={<StaticPage title="حریم خصوصی"/>}/><Route path="/terms" element={<StaticPage title="قوانین استفاده"/>}/><Route path="*" element={<NotFound/>}/>
  </Routes></div><Footer/><BottomNav categoryOpen={categoryMenuOpen} setCategoryOpen={setCategoryMenuOpen} categoryMenuTrigger={categoryMenuTrigger} setCategoryMenuTrigger={setCategoryMenuTrigger}/><Toast/><div className={`route-transition${transition?' is-active':''}`} aria-hidden="true"><img src={`${import.meta.env.BASE_URL}images/sina-med-logo.png`} alt=""/><span>تجهیزات پزشکی سینا تجهیز</span></div></>
}
