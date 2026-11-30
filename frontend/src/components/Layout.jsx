import React,{useEffect,useRef,useState} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {Search,User,Heart,ShoppingCart,Menu,Grid3X3,X,ChevronDown,ArrowLeft,PackageCheck,Trash2,Minus,Plus,Sun,Moon,Monitor,Headphones,ShieldCheck,Truck,Stethoscope,HeartPulse,Pill,Syringe,Activity,Play} from 'lucide-react';
import {api} from '../services/api';
import {useStore} from '../context/StoreContext';
import ProductImage from './ProductImage';

const logoSrc = `${import.meta.env.BASE_URL}images/sina-med-logo.png`;

function getThemePreference(){
  try{return localStorage.getItem('sina-theme')||'light'}
  catch{return 'light'}
}

export function Header(){
  const [categories,setCategories]=useState([]),[brands,setBrands]=useState([]),[navError,setNavError]=useState(''),[query,setQuery]=useState(''),[suggestions,setSuggestions]=useState(null),[searchError,setSearchError]=useState(''),[menu,setMenu]=useState(false),[mega,setMega]=useState(false),[navOpen,setNavOpen]=useState(false),[account,setAccount]=useState(false),[themeMenu,setThemeMenu]=useState(false),[themeMode,setThemeMode]=useState(getThemePreference),[cartOpen,setCartOpen]=useState(false),[scrolled,setScrolled]=useState(false);
  const navigate=useNavigate(),{pathname}=useLocation(),{cart,favorites,updateQuantity,removeCartItem,notify}=useStore();
  const searchRef=useRef(null),megaTimer=useRef(null);
  useEffect(()=>{let active=true;Promise.all([api.categories(),api.brands()]).then(([c,b])=>{if(active){setCategories(c);setBrands(b);setNavError('')}}).catch(error=>{if(active)setNavError(error.message)});return()=>{active=false}},[]);
  useEffect(()=>{
    const update=()=>setScrolled(window.scrollY>24);
    update();
    window.addEventListener('scroll',update,{passive:true});
    return ()=>window.removeEventListener('scroll',update);
  },[]);
  useEffect(()=>{
    const media=window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme=()=>{
      const theme=themeMode==='system'?(media.matches?'dark':'light'):themeMode;
      document.documentElement.dataset.theme=theme;
      document.documentElement.dataset.themeMode=themeMode;
      const themeColor=document.querySelector('meta[name="theme-color"]');
      if(themeColor)themeColor.content=theme==='dark'?'#10111B':'#F4F3F8';
    };
    applyTheme();
    if(themeMode!=='system')return;
    media.addEventListener?.('change',applyTheme);
    return ()=>media.removeEventListener?.('change',applyTheme);
  },[themeMode]);
  useEffect(()=>{
    const close=e=>{if(e.key==='Escape'){setMega(false);setNavOpen(false);setAccount(false);setThemeMenu(false);setSuggestions(null);setSearchError('');setCartOpen(false);setMenu(false)}};
    document.addEventListener('keydown',close);
    return ()=>document.removeEventListener('keydown',close);
  },[]);
  useEffect(()=>{
    const close=e=>{if(searchRef.current&&!searchRef.current.contains(e.target)){setSuggestions(null);setSearchError('')}};
    document.addEventListener('pointerdown',close);
    return ()=>document.removeEventListener('pointerdown',close);
  },[]);
  useEffect(()=>{
    if(query.trim().length<2){setSuggestions(null);setSearchError('');return;}
    const timer=setTimeout(()=>api.suggestions(query).then(data=>{
      if(searchRef.current?.querySelector('input')?.value===query){setSuggestions(data);setSearchError('')}
    }).catch(error=>{
      if(searchRef.current?.querySelector('input')?.value===query){setSuggestions(null);setSearchError(error.message)}
    }),250);
    return ()=>clearTimeout(timer);
  },[query]);
  const submit=e=>{e.preventDefault();if(query.trim()){navigate(`/search?q=${encodeURIComponent(query.trim())}`);setSuggestions(null);setSearchError('')}};
  const openMega=()=>{clearTimeout(megaTimer.current);setMega(true);setAccount(false);setThemeMenu(false);setSuggestions(null);setSearchError('')};
  const closeMega=()=>{megaTimer.current=setTimeout(()=>setMega(false),140)};
  const chooseTheme=mode=>{try{localStorage.setItem('sina-theme',mode)}catch{notify('تنظیم پوسته ذخیره نشد','error')}setThemeMode(mode);setThemeMenu(false)};
  const cartItems=cart.items||[];
  const subtotal=cartItems.reduce((sum,line)=>sum+(Number(line.price)||0)*line.quantity,0);
  const navExpanded=Boolean(navOpen||mega);
  const expanded=Boolean(navExpanded||account||themeMenu||suggestions||searchError);
  return <>
    <header className={`header island-header site-header${expanded?' is-expanded':''}${scrolled?' is-scrolled':''}`} onMouseLeave={()=>{if(!navOpen)closeMega()}}>
      <div className="header-main">
        <button className="icon-button mobile-menu" onClick={()=>{setMenu(true);setAccount(false);setThemeMenu(false);setMega(false);setNavOpen(false)}} aria-label="باز کردن منو" aria-expanded={menu}><Menu/></button>
        <Link to="/" className="brand site-brand"><img src={logoSrc} alt="نشان سینا مد"/><span><strong>سینا مد</strong><small>فناوری برای سلامت بهتر</small></span></Link>
        <nav className="main-navigation" aria-label="ناوبری اصلی">
          <Link className={pathname==='/'?'active':''} to="/">خانه</Link>
          <Link className={pathname==='/about'?'active':''} to="/about">درباره ما</Link>
          <Link className={pathname==='/faq'?'active':''} to="/faq">خدمات</Link>
          <button className={`nav-category${navExpanded?' active':''}`} aria-expanded={navExpanded} aria-controls="category-mega-menu" onClick={()=>{clearTimeout(megaTimer.current);setAccount(false);setThemeMenu(false);setSuggestions(null);setSearchError('');if(navOpen&&mega){setNavOpen(false);setMega(false)}else{setNavOpen(true);setMega(true)}}}>تجهیزات پزشکی<ChevronDown size={15}/></button>
          <Link className={pathname==='/contact'?'active':''} to="/contact">تماس با ما</Link>
        </nav>
        <form className="search" onSubmit={submit} ref={searchRef} role="search">
          <Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} aria-label="جست‌وجوی محصولات" aria-autocomplete="list" aria-expanded={Boolean(suggestions||searchError)} aria-controls="search-suggestions" onFocus={()=>{setSearchError('');setMega(false);setNavOpen(false);setAccount(false);setThemeMenu(false)}} placeholder="جستجو در سایت..."/>
          {query&&<button type="button" className="search-clear" onClick={()=>{setQuery('');setSuggestions(null);setSearchError('');searchRef.current?.querySelector('input')?.focus()}} aria-label="پاک کردن جست‌وجو"><X size={15}/></button>}
          <button type="submit" aria-label="جست‌وجو"><Search size={17}/></button>
          {(suggestions||searchError)&&<div className="suggestions" id="search-suggestions" aria-live="polite"><div className="suggestion-title">نتیجه‌های جست‌وجو</div>{searchError?<div className="no-suggestion" role="alert">{searchError}</div>:suggestions.products.length===0&&suggestions.categories.length===0&&suggestions.brands.length===0?<div className="no-suggestion">نتیجه‌ای برای «{query}» پیدا نشد</div>:<>{suggestions.products.map(p=><Link key={p.id} to={`/product/${p.slug}`} onClick={()=>{setSuggestions(null);setSearchError('')}}><ProductImage product={p}/><span><small>محصول</small>{p.name}</span><b>{p.price.toLocaleString('fa-IR')} <small>تومان</small></b></Link>)}{suggestions.categories.map(c=><Link key={c.id} to={`/category/${c.slug}`} onClick={()=>setSuggestions(null)}><PackageCheck size={18}/><span>{c.name}</span><small>دسته‌بندی</small></Link>)}{suggestions.brands.map(b=><Link key={b.id} to={`/brand/${b.slug}`} onClick={()=>setSuggestions(null)}><PackageCheck size={18}/><span>{b.name}</span><small>برند</small></Link>)}</>}</div>}
        </form>
        <nav className="header-actions" aria-label="دسترسی سریع">
          <div className="theme-menu-wrap"><button className="theme-trigger" onClick={()=>{setMega(false);setNavOpen(false);setAccount(false);setSuggestions(null);setSearchError('');setThemeMenu(value=>!value)}} aria-label="تغییر حالت روز و شب" aria-haspopup="menu" aria-expanded={themeMenu}>{themeMode==='dark'?<Moon/>:<Sun/>}</button>{themeMenu&&<div className="theme-menu" role="menu" aria-label="انتخاب پوسته"><strong>ظاهر فروشگاه</strong><button role="menuitemradio" aria-checked={themeMode==='light'} onClick={()=>chooseTheme('light')}><Sun size={16}/>روشن{themeMode==='light'&&<span>✓</span>}</button><button role="menuitemradio" aria-checked={themeMode==='dark'} onClick={()=>chooseTheme('dark')}><Moon size={16}/>تیره{themeMode==='dark'&&<span>✓</span>}</button><button role="menuitemradio" aria-checked={themeMode==='system'} onClick={()=>chooseTheme('system')}><Monitor size={16}/>سیستم{themeMode==='system'&&<span>✓</span>}</button></div>}</div>
          <Link to="/favorites" className="favorites-action" aria-label={`علاقه‌مندی‌ها، ${favorites.length} کالا`}><Heart/>{favorites.length>0&&<b>{favorites.length}</b>}</Link>
          <div className="account-menu-wrap"><button onClick={()=>{setMega(false);setNavOpen(false);setThemeMenu(false);setSuggestions(null);setSearchError('');setAccount(v=>!v)}} aria-expanded={account} aria-controls="account-menu" aria-label="حساب کاربری"><User/></button>{account&&<div className="account-menu" id="account-menu"><strong>حساب کاربری</strong><Link to="/login" onClick={()=>setAccount(false)}>ورود آزمایشی</Link><Link to="/account" onClick={()=>setAccount(false)}>داشبورد حساب</Link><Link to="/track" onClick={()=>setAccount(false)}>پیگیری سفارش</Link></div>}</div>
          <button className="cart-action" onClick={()=>{setCartOpen(true);setAccount(false);setThemeMenu(false);setMega(false);setNavOpen(false)}} aria-label={`سبد خرید، ${cartItems.length} کالا`} aria-expanded={cartOpen} aria-controls="cart-drawer"><ShoppingCart/>{cartItems.length>0&&<b>{cartItems.length}</b>}</button>
        </nav>
      </div>
      {navExpanded&&<div className="nav-shell"><div className="nav-wrap">{mega&&<section className="mega-menu" id="category-mega-menu" aria-label="دسته‌بندی‌ها و دسترسی سریع"><header className="mega-menu-head"><div><span className="mega-label">راهنمای فروشگاه</span><strong>دنبال چه چیزی هستید؟</strong></div><div><Link to="/products" onClick={()=>{setMega(false);setNavOpen(false)}}>همهٔ محصولات <ArrowLeft size={14}/></Link><button className="island-close" onClick={()=>{setNavOpen(false);setMega(false)}} aria-label="بستن دسته‌بندی‌ها"><X size={17}/> بستن</button></div></header><div className="mega-menu-body"><div className="mega-categories"><span className="mega-label">دسته‌بندی‌ها</span>{navError&&<span className="form-error" role="alert">بارگذاری دسته‌بندی‌ها ناموفق بود: {navError}</span>}{categories.slice(0,10).map((c,i)=><Link key={c.id} to={`/category/${c.slug}`} onClick={()=>{setMega(false);setNavOpen(false)}}><i>{['⌂','◉','✚','♢','♿','⚕','⌬','☻','◌','＋'][i]}</i><span><strong>{c.name}</strong><small>{c.shortName||c.description}</small></span><ArrowLeft size={15}/></Link>)}</div><aside className="mega-feature"><span className="mega-label">دسترسی سریع</span><Link to="/finder" onClick={()=>{setMega(false);setNavOpen(false)}}><b>راهنمای انتخاب محصول</b><small>گزینه‌ها را بر اساس دسته و بودجه پیدا کنید</small><em>شروع راهنما ←</em></Link><div className="mega-quick-links"><Link to="/offers" onClick={()=>{setMega(false);setNavOpen(false)}}>پیشنهادهای ویژه</Link><Link to="/track" onClick={()=>{setMega(false);setNavOpen(false)}}>پیگیری سفارش</Link><Link to="/quote" onClick={()=>{setMega(false);setNavOpen(false)}}>استعلام قیمت</Link></div><div className="mega-brands"><span>برندهای فروشگاه</span>{brands.slice(0,4).map(b=><Link key={b.id} to={`/brand/${b.slug}`} onClick={()=>{setMega(false);setNavOpen(false)}}>{b.name}</Link>)}</div></aside></div></section>}</div></div>}
    </header>
    {menu&&<><div className="overlay" onClick={()=>setMenu(false)}></div><aside className="mobile-drawer" role="dialog" aria-modal="true" aria-label="منوی اصلی"><div className="drawer-head"><strong>منوی سینا مد</strong><button onClick={()=>setMenu(false)} aria-label="بستن منو"><X/></button></div><nav className="mobile-nav-links" aria-label="ناوبری"><Link to="/" onClick={()=>setMenu(false)}>خانه</Link><Link to="/about" onClick={()=>setMenu(false)}>درباره ما</Link><Link to="/faq" onClick={()=>setMenu(false)}>خدمات</Link><Link to="/products" onClick={()=>setMenu(false)}>تجهیزات پزشکی</Link><Link to="/contact" onClick={()=>setMenu(false)}>تماس با ما</Link></nav><strong className="mobile-category-title">دسته‌بندی محصولات</strong>{categories.map(c=><Link key={c.id} to={`/category/${c.slug}`} onClick={()=>setMenu(false)}><span>{c.name}</span><b>‹</b></Link>)}</aside></>}
    {cartOpen&&<><div className="overlay cart-overlay" onClick={()=>setCartOpen(false)}></div><aside className="cart-drawer" id="cart-drawer" role="dialog" aria-modal="true" aria-label="سبد خرید"><div className="drawer-head"><div><strong>سبد خرید شما</strong><small>{cartItems.length} کالا</small></div><button onClick={()=>setCartOpen(false)} aria-label="بستن سبد خرید"><X/></button></div><div className="cart-drawer-items">{cartItems.length?cartItems.map(line=><div className="drawer-cart-item" key={line.productId}><div className="drawer-item-name"><strong>{line.name}</strong><span>{Number(line.price).toLocaleString('fa-IR')} تومان</span></div><div className="qty"><button aria-label={`کاهش تعداد ${line.name}`} onClick={()=>updateQuantity(line.productId,Math.max(1,line.quantity-1))}><Minus/></button><span>{line.quantity}</span><button aria-label={`افزایش تعداد ${line.name}`} onClick={()=>updateQuantity(line.productId,line.quantity+1)}><Plus/></button></div><button className="remove" aria-label={`حذف ${line.name} از سبد`} onClick={()=>removeCartItem(line.productId)}><Trash2 size={16}/></button></div>):<div className="drawer-empty"><ShoppingCart/><strong>سبد خرید خالی است</strong><Link to="/products" onClick={()=>setCartOpen(false)}>مشاهده محصولات</Link></div>}</div>{cartItems.length>0&&<div className="drawer-cart-summary"><div><span>جمع جزء</span><b>{subtotal.toLocaleString('fa-IR')} تومان</b></div><Link to="/cart" onClick={()=>setCartOpen(false)}>مشاهده سبد خرید</Link><button onClick={()=>{setCartOpen(false);navigate('/checkout')}}>ادامه خرید</button></div>}</aside></>}
  </>
}

export function Footer(){
  return <footer className="site-footer"><div className="container footer-grid"><div><Link to="/" className="brand site-brand footer-brand"><img src={logoSrc} alt="نشان سینا مد"/><span><strong>سینا مد</strong><small>فناوری برای سلامت بهتر</small></span></Link><p>تجهیزات پزشکی پیشرفته و محصولات باکیفیت برای مراقبت بهتر از سلامت شما.</p></div><div><strong>خدمات مشتریان</strong><Link to="/shipping">روش‌های ارسال</Link><Link to="/returns">رویه بازگشت</Link><Link to="/warranty">گارانتی</Link><Link to="/faq">پرسش‌های متداول</Link></div><div><strong>دسترسی سریع</strong><Link to="/finder">انتخاب هوشمند</Link><Link to="/quote">درخواست استعلام</Link><Link to="/track">پیگیری سفارش</Link><Link to="/account">حساب کاربری</Link></div><div><strong>با سینا مد</strong><Link to="/about">درباره ما</Link><Link to="/contact">تماس با ما</Link><Link to="/blog">مجله سلامت</Link></div></div><div className="container copyright"><span>تمام حقوق برای سینا مد محفوظ است.</span><span>نسخهٔ نمایشی فرانت‌اند</span></div></footer>
}

export function BottomNav(){
  const openCategories=()=>{const mobileMenu=document.querySelector('.mobile-menu');if(mobileMenu)mobileMenu.click();else document.querySelector('.category-trigger')?.click()};
  return <nav className="bottom-nav" aria-label="ناوبری اصلی"><Link to="/"><span>⌂</span><small>خانه</small></Link><button onClick={openCategories} aria-label="نمایش دسته‌بندی‌ها"><span>▦</span><small>دسته‌بندی</small></button><Link to="/search"><span>⌕</span><small>جست‌وجو</small></Link><Link to="/favorites"><span>♡</span><small>علاقه‌مندی</small></Link><Link to="/account"><span>♙</span><small>حساب کاربری</small></Link></nav>
}
