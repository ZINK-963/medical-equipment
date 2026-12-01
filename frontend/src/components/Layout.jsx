import React,{useEffect,useRef,useState} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {Search,User,Heart,ShoppingCart,Grid3X3,X,ChevronDown,ArrowLeft,PackageCheck,Trash2,Minus,Plus,Headphones,ShieldCheck,Truck,Stethoscope,HeartPulse,Pill,Syringe,Activity,Play,MapPin,GitCompareArrows,Info,Phone,PhoneCall,Instagram,Home as HomeIcon,Mail} from 'lucide-react';
import {api} from '../services/api';
import {useStore} from '../context/StoreContext';
import ProductImage from './ProductImage';
import useAnimatedPresence from './useAnimatedPresence';

const logoSrc = `${import.meta.env.BASE_URL}images/sina-med-logo.png`;

export function Header(){
  const [categories,setCategories]=useState([]),[brands,setBrands]=useState([]),[navError,setNavError]=useState(''),[query,setQuery]=useState(''),[suggestions,setSuggestions]=useState(null),[searchError,setSearchError]=useState(''),[mega,setMega]=useState(false),[navOpen,setNavOpen]=useState(false),[account,setAccount]=useState(false),[cartOpen,setCartOpen]=useState(false),[scrolled,setScrolled]=useState(false);
  const navigate=useNavigate(),{pathname}=useLocation(),{cart,favorites,user,updateQuantity,removeCartItem,signOut}=useStore();
  const searchRef=useRef(null),megaTimer=useRef(null);
  useEffect(()=>{let active=true;Promise.all([api.categories(),api.brands()]).then(([c,b])=>{if(active){setCategories(c);setBrands(b);setNavError('')}}).catch(error=>{if(active)setNavError(error.message)});return()=>{active=false}},[]);
  useEffect(()=>{
    const update=()=>setScrolled(window.scrollY>24);
    update();
    window.addEventListener('scroll',update,{passive:true});
    return ()=>window.removeEventListener('scroll',update);
  },[]);
  useEffect(()=>{
    const close=e=>{if(e.key==='Escape'){setMega(false);setNavOpen(false);setAccount(false);setSuggestions(null);setSearchError('');setCartOpen(false)}};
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
  const openMega=()=>{
    clearTimeout(megaTimer.current);
    setAccount(false);setSuggestions(null);setSearchError('');
    setNavOpen(true);setMega(true);
  };
  const closeMega=()=>{
    clearTimeout(megaTimer.current);
    megaTimer.current=setTimeout(()=>{setNavOpen(false);setMega(false)},140);
  };
  useEffect(()=>()=>clearTimeout(megaTimer.current),[]);
  const cartItems=cart.items||[];
  const subtotal=cartItems.reduce((sum,line)=>sum+(Number(line.price)||0)*line.quantity,0);
  const navExpanded=Boolean(navOpen||mega);
  const suggestionsOpen=Boolean(suggestions||searchError);
  const [megaMounted,megaClosing]=useAnimatedPresence(navExpanded);
  const [accountMounted,accountClosing]=useAnimatedPresence(account,200);
  const [suggestionsMounted,suggestionsClosing]=useAnimatedPresence(suggestionsOpen,180);
  const [cartMounted,cartClosing]=useAnimatedPresence(cartOpen);
  const expanded=Boolean(navExpanded||account||suggestionsOpen);
  return <>
    <header className={`header island-header site-header${expanded?' is-expanded':''}${scrolled?' is-scrolled':''}`} onMouseLeave={closeMega} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))closeMega()}}>
      <div className="header-main">
        <Link to="/" className="brand site-brand"><img src={logoSrc} alt="نشان تجهیزات پزشکی سینا"/><span><strong>تجهیزات پزشکی سینا</strong></span></Link>
        <nav className="main-navigation" aria-label="ناوبری اصلی">
          <Link className={pathname==='/'?'active':''} to="/">خانه</Link>
          <Link className={pathname==='/about'?'active':''} to="/about">درباره ما</Link>
          <Link className={pathname==='/faq'?'active':''} to="/faq">خدمات</Link>
          <button className={`nav-category${navExpanded?' active':''}`} aria-expanded={navExpanded} aria-controls="category-mega-menu" onMouseEnter={openMega} onMouseLeave={closeMega} onFocus={openMega} onClick={openMega}>تجهیزات پزشکی<ChevronDown size={15}/></button>
          <Link className={pathname==='/contact'?'active':''} to="/contact">تماس با ما</Link>
        </nav>
        <form className="search" onSubmit={submit} ref={searchRef} role="search">
          <Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} aria-label="جست‌وجوی محصولات" aria-autocomplete="list" aria-expanded={Boolean(suggestions||searchError)} aria-controls="search-suggestions" onFocus={()=>{setSearchError('');setMega(false);setNavOpen(false);setAccount(false)}} placeholder="جستجو در سایت..."/>
          {query&&<button type="button" className="search-clear" onClick={()=>{setQuery('');setSuggestions(null);setSearchError('');searchRef.current?.querySelector('input')?.focus()}} aria-label="پاک کردن جست‌وجو"><X size={15}/></button>}
          <button type="submit" aria-label="جست‌وجو"><Search size={17}/></button>
          {suggestionsMounted&&<div className={`suggestions${suggestionsClosing?' is-closing':''}`} id="search-suggestions" aria-live="polite"><div className="suggestion-title">نتیجه‌های جست‌وجو</div>{searchError?<div className="no-suggestion" role="alert">{searchError}</div>:suggestions? suggestions.products.length===0&&suggestions.categories.length===0&&suggestions.brands.length===0?<div className="no-suggestion">نتیجه‌ای برای «{query}» پیدا نشد</div>:<>{suggestions.products.map(p=><Link key={p.id} to={`/product/${p.slug}`} onClick={()=>{setSuggestions(null);setSearchError('')}}><ProductImage product={p}/><span><small>محصول</small>{p.name}</span><b>{p.price.toLocaleString('fa-IR')} <small>تومان</small></b></Link>)}{suggestions.categories.map(c=><Link key={c.id} to={`/category/${c.slug}`} onClick={()=>setSuggestions(null)}><PackageCheck size={18}/><span>{c.name}</span><small>دسته‌بندی</small></Link>)}{suggestions.brands.map(b=><Link key={b.id} to={`/brand/${b.slug}`} onClick={()=>setSuggestions(null)}><PackageCheck size={18}/><span>{b.name}</span><small>برند</small></Link>)}</>:null}</div>}
        </form>
        <nav className="header-actions" aria-label="دسترسی سریع">
          <Link to="/contact" className="header-contact-action" aria-label="ارتباط با ما"><PhoneCall/></Link>
          <div className={`account-menu-wrap${user?' has-user':''}`}><button onClick={()=>{setMega(false);setNavOpen(false);setSuggestions(null);setSearchError('');setAccount(v=>!v)}} aria-expanded={account} aria-controls="account-menu" aria-label={user?.name||'ورود به حساب کاربری'}><User/><span>{user?.name||'ورود'}</span></button>{accountMounted&&<div className={`account-menu${accountClosing?' is-closing':''}`} id="account-menu"><strong>{user?.name||'حساب کاربری'}</strong>{user?<><Link to="/account" onClick={()=>setAccount(false)}>داشبورد حساب</Link><Link to="/track" onClick={()=>setAccount(false)}>پیگیری سفارش</Link><button type="button" onClick={async()=>{setAccount(false);await signOut();navigate('/login')}}>خروج از حساب</button></>:<><Link to="/login" state={{showRouteTransition:true}} onClick={()=>setAccount(false)}>ورود با کد یک‌بارمصرف</Link><Link to="/track" onClick={()=>setAccount(false)}>پیگیری سفارش</Link></>}</div>}</div>
          <Link to="/favorites" className="favorites-action" aria-label={`علاقه‌مندی‌ها، ${favorites.length} کالا`}><Heart/>{favorites.length>0&&<b>{favorites.length}</b>}</Link>
          <button className="cart-action" onClick={()=>{setCartOpen(true);setAccount(false);setMega(false);setNavOpen(false)}} aria-label={`سبد خرید، ${cartItems.length} کالا`} aria-expanded={cartOpen} aria-controls="cart-drawer"><ShoppingCart/>{cartItems.length>0&&<b>{cartItems.length}</b>}</button>
        </nav>
      </div>
      {megaMounted&&<div className={`nav-shell${megaClosing?' is-closing':''}`}><div className="nav-wrap"><section className={`mega-menu${megaClosing?' is-closing':''}`} id="category-mega-menu" aria-label="دسته‌بندی‌ها و دسترسی سریع" onMouseEnter={()=>clearTimeout(megaTimer.current)} onMouseLeave={closeMega}>
        <header className="mega-menu-head"><div><span className="mega-label">راهنمای فروشگاه</span><strong>دنبال چه چیزی هستید؟</strong></div><div><Link to="/products" onClick={()=>{setMega(false);setNavOpen(false)}}>همهٔ محصولات <ArrowLeft size={14}/></Link></div></header>
        <div className="mega-menu-body">
          <div className="mega-categories"><span className="mega-label">دسته‌بندی‌ها</span>{navError&&<span className="form-error" role="alert">بارگذاری دسته‌بندی‌ها ناموفق بود: {navError}</span>}{categories.slice(0,10).map((c,i)=><Link key={c.id} to={`/category/${c.slug}`} onClick={()=>{setMega(false);setNavOpen(false)}}><i>{['⌂','◉','✚','♢','♿','⚕','⌬','☻','◌','＋'][i]}</i><span><strong>{c.name}</strong><small>{c.shortName||c.description}</small></span><ArrowLeft size={15}/></Link>)}</div>
          <aside className="mega-feature"><span className="mega-label">دسترسی سریع</span><Link to="/finder" onClick={()=>{setMega(false);setNavOpen(false)}}><b>دستیار هوشمند AI</b><small>گزینه‌های متناسب را بر اساس دسته و بودجه پیدا کنید</small><em>شروع دستیار ←</em></Link><div className="mega-quick-links"><Link to="/offers" onClick={()=>{setMega(false);setNavOpen(false)}}>پیشنهادهای ویژه</Link><Link to="/track" onClick={()=>{setMega(false);setNavOpen(false)}}>پیگیری سفارش</Link><Link to="/quote" onClick={()=>{setMega(false);setNavOpen(false)}}>استعلام قیمت</Link></div><div className="mega-brands"><span>برندهای فروشگاه</span>{brands.slice(0,4).map(b=><Link key={b.id} to={`/brand/${b.slug}`} onClick={()=>{setMega(false);setNavOpen(false)}}>{b.name}</Link>)}</div></aside>
        </div>
      </section></div></div>}
    </header>
    {cartMounted&&<><div className={`overlay cart-overlay${cartClosing?' is-closing':''}`} onClick={()=>setCartOpen(false)}></div><aside className={`cart-drawer${cartClosing?' is-closing':''}`} id="cart-drawer" role="dialog" aria-modal={cartOpen||undefined} aria-label="سبد خرید"><div className="drawer-head"><div><strong>سبد خرید شما</strong><small>{cartItems.length} کالا</small></div><button onClick={()=>setCartOpen(false)} aria-label="بستن سبد خرید"><X/></button></div><div className="cart-drawer-items">{cartItems.length?cartItems.map(line=><div className="drawer-cart-item" key={line.productId}><div className="drawer-item-name"><strong>{line.name}</strong><span>{Number(line.price).toLocaleString('fa-IR')} تومان</span></div><div className="qty"><button aria-label={`کاهش تعداد ${line.name}`} onClick={()=>updateQuantity(line.productId,Math.max(1,line.quantity-1))}><Minus/></button><span>{line.quantity}</span><button aria-label={`افزایش تعداد ${line.name}`} onClick={()=>updateQuantity(line.productId,line.quantity+1)}><Plus/></button></div><button className="remove" aria-label={`حذف ${line.name} از سبد`} onClick={()=>removeCartItem(line.productId)}><Trash2 size={16}/></button></div>):<div className="drawer-empty"><ShoppingCart/><strong>سبد خرید خالی است</strong><Link to="/products" onClick={()=>setCartOpen(false)}>مشاهده محصولات</Link></div>}</div>{cartItems.length>0&&<div className="drawer-cart-summary"><div><span>جمع جزء</span><b>{subtotal.toLocaleString('fa-IR')} تومان</b></div><Link to="/cart" onClick={()=>setCartOpen(false)}>مشاهده سبد خرید</Link><button onClick={()=>{setCartOpen(false);navigate('/checkout')}}>ادامه خرید</button></div>}</aside></>}
  </>
}

export function Footer(){
  return <footer className="site-footer"><div className="container footer-grid"><div><Link to="/" className="brand site-brand footer-brand"><img src={logoSrc} alt="نشان تجهیزات پزشکی سینا"/><span><strong>تجهیزات پزشکی سینا</strong></span></Link><p>محصولات پزشکی را جست‌وجو کنید، مشخصات ثبت‌شده را بررسی کنید و در صورت نیاز با فروشگاه در ارتباط باشید.</p><div className="footer-contact-bubbles"><a href="tel:09911749536" aria-label="تماس با شماره ۰۹۹۱۱۷۴۹۵۳۶"><PhoneCall/><span>۰۹۹۱۱۷۴۹۵۳۶</span></a><a href="tel:09916407642" aria-label="تماس با شماره ۰۹۹۱۶۴۰۷۶۴۲"><PhoneCall/><span>۰۹۹۱۶۴۰۷۶۴۲</span></a><a href="mailto:mohammad.tahadabiri9536@gmail.com" aria-label="ارسال ایمیل"><Mail/><span>ایمیل</span></a><a href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="صفحه اینستاگرام"><Instagram/><span>اینستاگرام</span></a></div></div><div><strong>خدمات مشتریان</strong><Link to="/shipping">روش‌های ارسال</Link><Link to="/returns">رویه بازگشت</Link><Link to="/warranty">گارانتی</Link><Link to="/faq">پرسش‌های متداول</Link></div><div><strong>دسترسی سریع</strong><Link to="/finder">انتخاب هوشمند</Link><Link to="/quote">درخواست استعلام</Link><Link to="/track">پیگیری سفارش</Link><Link to="/account">حساب کاربری</Link></div><div><strong>درباره فروشگاه</strong><Link to="/about">درباره ما</Link><Link to="/contact">تماس با ما</Link><Link to="/blog">مجله سلامت</Link><a href={`${import.meta.env.BASE_URL}images/products/ATTRIBUTIONS.md`}>منابع و مجوز تصاویر</a></div></div><div className="container copyright"><span>تمام حقوق محفوظ است.</span><span>نسخهٔ نمایشی فرانت‌اند</span></div></footer>
}

export function BottomNav(){
  const [moreOpen,setMoreOpen]=useState(false);
  const {pathname}=useLocation(),{cart,favorites}=useStore();
  const [moreMounted,moreClosing]=useAnimatedPresence(moreOpen);
  const panelRef=useRef(null),moreButtonRef=useRef(null),touchStart=useRef(null);
  const cartCount=(cart.items||[]).reduce((total,item)=>total+(Number(item.quantity)||0),0);
  const moreRoutes=['/contact','/terms','/warranty','/shipping','/returns','/compare','/about','/faq','/products','/offers','/finder','/quote'];
  const active=pathname==='/'?'home':pathname.startsWith('/search')?'search':pathname.startsWith('/favorites')?'favorites':pathname==='/cart'||pathname==='/checkout'?'cart':moreRoutes.includes(pathname)||pathname.startsWith('/category/')||pathname.startsWith('/brand/')||pathname.startsWith('/product/')?'more':'';
  const closeMore=()=>{
    setMoreOpen(false);
    moreButtonRef.current?.focus();
  };
  useEffect(()=>{
    if(!moreOpen||!moreMounted)return undefined;
    const panel=panelRef.current;
    panel?.querySelector('a')?.focus();
    const handleKeyDown=event=>{
      if(event.key==='Escape'){event.preventDefault();closeMore();return}
      if(event.key!=='Tab'||!panel)return;
      const focusable=[...panel.querySelectorAll('a[href],button:not([disabled])')];
      if(!focusable.length)return;
      const first=focusable[0],last=focusable[focusable.length-1];
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
    };
    document.addEventListener('keydown',handleKeyDown);
    return ()=>document.removeEventListener('keydown',handleKeyDown);
  },[moreOpen,moreMounted]);
  const panelLinks=[
    {label:'ارتباط با ما',to:'/contact',Icon:Phone},
    {label:'شرایط و ضمانت‌ها',to:'/warranty',Icon:ShieldCheck},
    {label:'آدرس خرید حضوری',to:'/contact',Icon:MapPin},
    {label:'مقایسه محصولات',to:'/compare',Icon:GitCompareArrows},
    {label:'همه محصولات',to:'/products',Icon:PackageCheck},
    {label:'درباره ما',to:'/about',Icon:Info},
    {label:'خدمات',to:'/faq',Icon:Stethoscope}
  ];
  const handleTouchStart=event=>{touchStart.current=event.touches[0]?.clientY??null};
  const handleTouchEnd=event=>{
    const end=event.changedTouches[0]?.clientY;
    if(touchStart.current!==null&&end!==undefined&&end-touchStart.current>45)closeMore();
    touchStart.current=null;
  };
  return <>
    {moreMounted&&<>
      <button className={`more-panel-backdrop${moreClosing?' is-closing':''}`} onClick={closeMore} aria-label="بستن پنل بیشتر"/>
      <section className={`more-panel${moreClosing?' is-closing':''}`} id="more-navigation-panel" ref={panelRef} role="dialog" aria-modal={moreOpen||undefined} aria-labelledby="more-panel-title" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
        <div className="more-panel-heading"><div><span>دسترسی سریع</span><h2 id="more-panel-title">بیشتر از فروشگاه</h2></div><button type="button" className="more-panel-close" onClick={closeMore} aria-label="بستن پنل"><X/></button></div>
        <div className="more-panel-links">{panelLinks.map(({label,to,Icon})=><Link key={label} to={to} onClick={closeMore}><span><Icon aria-hidden="true"/></span><strong>{label}</strong><ArrowLeft aria-hidden="true"/></Link>)}</div>
      </section>
    </>}
    <nav className="bottom-nav" aria-label="ناوبری اصلی" data-active={moreOpen?'more':active}>
      <button ref={moreButtonRef} className="bottom-nav-item" type="button" aria-expanded={moreOpen} aria-controls="more-navigation-panel" onClick={()=>setMoreOpen(value=>!value)}>
        <span className="nav-icon"><Grid3X3 aria-hidden="true"/></span><small>بیشتر</small>
      </button>
      <Link to="/search" className="bottom-nav-item" aria-current={active==='search'?'page':undefined} onClick={()=>setMoreOpen(false)}><span className="nav-icon"><Search aria-hidden="true"/></span><small>جستجو</small></Link>
      <Link to="/favorites" className="bottom-nav-item" aria-current={active==='favorites'?'page':undefined} onClick={()=>setMoreOpen(false)}><span className="nav-icon"><Heart aria-hidden="true"/></span><small>علاقه‌مندی</small>{favorites.length>0&&<b className="nav-badge">{favorites.length>99?'99+':favorites.length.toLocaleString('fa-IR')}</b>}</Link>
      <Link to="/cart" className="bottom-nav-item" aria-current={active==='cart'?'page':undefined} onClick={()=>setMoreOpen(false)}><span className="nav-icon"><ShoppingCart aria-hidden="true"/></span><small>سبد خرید</small>{cartCount>0&&<b className="nav-badge">{cartCount>99?'99+':cartCount.toLocaleString('fa-IR')}</b>}</Link>
      <Link to="/" className="bottom-nav-item" aria-current={active==='home'?'page':undefined} onClick={()=>setMoreOpen(false)}><span className="nav-icon"><HomeIcon aria-hidden="true"/></span><small>خانه</small></Link>
    </nav>
  </>;
}
