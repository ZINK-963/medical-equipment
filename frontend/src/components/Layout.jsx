import React,{useEffect,useRef,useState} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {Search,User,ShoppingCart,Grid3X3,X,ChevronDown,PackageCheck,Phone,PhoneCall,MessageCircle,House,Menu} from 'lucide-react';
import {api} from '../services/api';
import {useStore} from '../context/StoreContext';
import ProductImage from './ProductImage';
import useAnimatedPresence from './useAnimatedPresence';
import {getPublicContact} from '../utils/contactInfo';
import {categorySubcategories} from '../data/categoryNavigation';

export function Header({categoryMenuOpen,onOpenCategories}){
  const [categories,setCategories]=useState([]),[navError,setNavError]=useState(''),[query,setQuery]=useState(''),[suggestions,setSuggestions]=useState(null),[searchError,setSearchError]=useState(''),[account,setAccount]=useState(false),[scrolled,setScrolled]=useState(false),[openNavCategory,setOpenNavCategory]=useState('');
  const navigate=useNavigate(),{pathname,hash}=useLocation(),{cart,user,signOut,favorites,compare}=useStore();
  const searchRef=useRef(null),categoryNavRef=useRef(null);
  useEffect(()=>{let active=true;api.categories().then(result=>{if(active){setCategories(result);setNavError('')}}).catch(error=>{if(active)setNavError(error.message)});return()=>{active=false}},[]);
  useEffect(()=>{
    const update=()=>setScrolled(window.scrollY>24);
    update();
    window.addEventListener('scroll',update,{passive:true});
    return ()=>window.removeEventListener('scroll',update);
  },[]);
  useEffect(()=>{
    const close=e=>{if(e.key==='Escape'){setAccount(false);setSuggestions(null);setSearchError('');setOpenNavCategory('')}};
    document.addEventListener('keydown',close);
    return ()=>document.removeEventListener('keydown',close);
  },[]);
  useEffect(()=>{
    const close=e=>{if(categoryNavRef.current&&!categoryNavRef.current.contains(e.target))setOpenNavCategory('')};
    document.addEventListener('pointerdown',close);
    return ()=>document.removeEventListener('pointerdown',close);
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
  const cartItems=cart.items||[];
  const userPanelPath=['/account','/login','/register','/orders','/favorites','/compare','/lists'].includes(pathname)||pathname.startsWith('/account/');
  const suggestionsOpen=Boolean(suggestions||searchError);
  const [accountMounted,accountClosing]=useAnimatedPresence(account,200);
  const [suggestionsMounted,suggestionsClosing]=useAnimatedPresence(suggestionsOpen,180);
  const expanded=Boolean(account||suggestionsOpen);
  return <>
    <header className={`header island-header site-header${expanded?' is-expanded':''}${scrolled?' is-scrolled':''}`} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setAccount(false)}}>
      <div className="header-main">
        <Link to="/" className="brand site-brand" aria-label="سینا تجهیز"><span className="brand-wordmark">سینا تجهیز</span></Link>
        <nav className="main-navigation" aria-label="ناوبری اصلی">
          <Link className={pathname==='/'?'active':''} aria-current={pathname==='/'?'page':undefined} to="/">خانه</Link>
          <Link className={pathname==='/about'||(pathname==='/'&&hash==='#about')?'active':''} aria-current={pathname==='/about'||(pathname==='/'&&hash==='#about')?'location':undefined} to="/#about">درباره ما</Link>
          <Link className={pathname==='/faq'?'active':''} aria-current={pathname==='/faq'?'page':undefined} to="/faq">سوالات متداول</Link>
          <Link className={`contact-navigation-link${pathname==='/contact'||(pathname==='/'&&hash==='#contact')?' active':''}`} aria-current={pathname==='/contact'||(pathname==='/'&&hash==='#contact')?'location':undefined} to="/#contact">تماس با ما</Link>
        </nav>
        <form className={`search${pathname==='/search'?' is-active':''}`} onSubmit={submit} ref={searchRef} role="search" aria-current={pathname==='/search'?'page':undefined}>
          <Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} aria-label="جست‌وجوی محصولات" aria-autocomplete="list" aria-expanded={Boolean(suggestions||searchError)} aria-controls="search-suggestions" onFocus={()=>{setSearchError('');setAccount(false)}} placeholder="جستجو در سایت..."/>
          {query&&<button type="button" className="search-clear" onClick={()=>{setQuery('');setSuggestions(null);setSearchError('');searchRef.current?.querySelector('input')?.focus()}} aria-label="پاک کردن جست‌وجو"><X size={15}/></button>}
          <button type="submit" aria-label="جست‌وجو"><Search size={17}/></button>
          {suggestionsMounted&&<div className={`suggestions${suggestionsClosing?' is-closing':''}`} id="search-suggestions" aria-live="polite"><div className="suggestion-title">نتیجه‌های جست‌وجو</div>{searchError?<div className="no-suggestion" role="alert">{searchError}</div>:suggestions? suggestions.products.length===0&&suggestions.categories.length===0&&suggestions.brands.length===0?<div className="no-suggestion">نتیجه‌ای برای «{query}» پیدا نشد</div>:<>{suggestions.products.map(p=><Link key={p.id} to={`/product/${p.slug}`} onClick={()=>{setSuggestions(null);setSearchError('')}}><ProductImage product={p}/><span><small>محصول</small>{p.name}</span><b>{p.price.toLocaleString('fa-IR')} <small>تومان</small></b></Link>)}{suggestions.categories.map(c=><Link key={c.id} to={`/category/${c.slug}`} onClick={()=>setSuggestions(null)}><PackageCheck size={18}/><span>{c.name}</span><small>دسته‌بندی</small></Link>)}{suggestions.brands.map(b=><Link key={b.id} to={`/brand/${b.slug}`} onClick={()=>setSuggestions(null)}><PackageCheck size={18}/><span>{b.name}</span><small>برند</small></Link>)}</>:null}</div>}
        </form>
        <nav className="header-actions" aria-label="دسترسی سریع">
          <button type="button" className="mobile-category-menu-trigger" aria-label="نمایش دسته‌بندی محصولات" aria-expanded={categoryMenuOpen} aria-controls="product-category-panel" onClick={event=>onOpenCategories(event.currentTarget)}><Menu aria-hidden="true"/></button>
          <Link to="/search" className="mobile-search-action" aria-label="جست‌وجوی محصولات" aria-current={pathname==='/search'?'page':undefined}><Search aria-hidden="true"/></Link>
          <div className={`account-menu-wrap${user?' has-user':''}${userPanelPath?' is-route-active':''}`}><button onClick={()=>{setSuggestions(null);setSearchError('');setAccount(v=>!v)}} aria-current={userPanelPath?'page':undefined} aria-expanded={account} aria-controls="account-menu" aria-label={user?.name||'ورود به حساب کاربری'}><User/><span>{user?.name||'ورود'}</span></button>{accountMounted&&<div className={`account-menu${accountClosing?' is-closing':''}`} id="account-menu"><strong>{user?.name||'حساب کاربری'}</strong>{user&&<Link to="/account" onClick={()=>setAccount(false)}>داشبورد حساب</Link>}<Link to="/favorites" onClick={()=>setAccount(false)}>علاقه‌مندی‌ها ({favorites.length.toLocaleString('fa-IR')})</Link><Link to="/compare" onClick={()=>setAccount(false)}>لیست مقایسه‌ها ({compare.length.toLocaleString('fa-IR')})</Link>{user?<><Link to="/track" onClick={()=>setAccount(false)}>پیگیری سفارش</Link><button type="button" onClick={async()=>{setAccount(false);await signOut();navigate('/login')}}>خروج از حساب</button></>:<><Link to="/login" state={{showRouteTransition:true}} onClick={()=>setAccount(false)}>ورود با کد یک‌بارمصرف</Link><Link to="/track" onClick={()=>setAccount(false)}>پیگیری سفارش</Link></>}</div>}</div>
          <button className={`cart-action${pathname==='/cart'||pathname==='/checkout'?' active':''}`} aria-current={pathname==='/cart'||pathname==='/checkout'?'page':undefined} onClick={()=>{setAccount(false);navigate('/cart')}} aria-label={`سبد خرید، ${cartItems.length} کالا`}><ShoppingCart/>{cartItems.length>0&&<b>{cartItems.length}</b>}</button>
        </nav>
      </div>
      <nav className="category-navigation" aria-label="دسته‌بندی محصولات" ref={categoryNavRef}>
        {navError&&<span className="category-navigation-error" role="alert">دسته‌بندی‌ها بارگذاری نشدند</span>}
        {categories.filter(category=>category.visible!==false).map(category=>{
          const subcategories=categorySubcategories[category.slug]||[];
          const isOpen=openNavCategory===category.id,isActive=pathname===`/category/${category.slug}`;
          return <div key={category.id} className={`category-nav-item${isOpen?' is-open':''}${isActive?' is-active':''}`} onMouseEnter={()=>setOpenNavCategory(category.id)} onMouseLeave={()=>setOpenNavCategory('')} onFocusCapture={event=>{if(!event.target.closest('.category-nav-toggle'))setOpenNavCategory(category.id)}} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpenNavCategory('')}}>
            <Link className={isActive?'active':''} aria-current={isActive?'page':undefined} to={`/category/${category.slug}`} onClick={()=>setOpenNavCategory('')}>{category.name}</Link>
            {subcategories.length>0&&<button type="button" className="category-nav-toggle" aria-label={`نمایش زیرگروه‌های ${category.name}`} aria-haspopup="true" aria-expanded={isOpen} aria-controls={`category-dropdown-${category.id}`} onClick={()=>setOpenNavCategory(open=>open===category.id?'':category.id)}><ChevronDown aria-hidden="true" size={14}/></button>}
            {subcategories.length>0&&<div className="category-nav-dropdown" id={`category-dropdown-${category.id}`} aria-label={`زیرگروه‌های ${category.name}`}>
              <div className="category-nav-dropdown-heading"><strong>{category.name}</strong><Link to={`/category/${category.slug}`} onClick={()=>setOpenNavCategory('')}>مشاهده همه</Link></div>
              <div className="category-nav-dropdown-links">{subcategories.map(item=><Link key={item} to={`/search?q=${encodeURIComponent(item)}`} onClick={()=>setOpenNavCategory('')}>{item}</Link>)}</div>
            </div>}
          </div>;
        })}
        <Link className={`mobile-contact-navigation${pathname==='/contact'||(pathname==='/'&&hash==='#contact')?' active':''}`} aria-current={pathname==='/contact'||(pathname==='/'&&hash==='#contact')?'location':undefined} to="/#contact">تماس با ما</Link>
      </nav>
    </header>
  </>
}

export function Footer(){
  const [settings,setSettings]=useState(null),[contactError,setContactError]=useState('');
  useEffect(()=>{
    let active=true;
    api.settings().then(value=>{if(active){setSettings(value);setContactError('')}}).catch(error=>{
      if(active)setContactError(`اطلاعات تماس بارگذاری نشد: ${error.message}`);
    });
    return()=>{active=false};
  },[]);
  const contact=getPublicContact(settings);
  const hasContact=Boolean(contact.phone||contact.whatsappUrl||contact.address);
  return <><footer className="site-footer"><div className="container footer-grid">
    <div className="footer-about"><Link to="/" className="brand site-brand footer-brand" aria-label="سینا تجهیز"><span className="brand-wordmark">سینا تجهیز</span></Link><p>فروشگاه اینترنتی تجهیزات پزشکی سینا تجهیز؛ برای پیدا کردن و بررسی تجهیزات مراقبت سلامت، پزشکی و بیمارستانی.</p>{contact.address&&<p className="footer-address">{contact.address}</p>}<div className="footer-contact-bubbles">{contact.phone&&<a href={contact.phoneHref} aria-label={`تماس با شماره ${contact.phone}`}><PhoneCall/><span>{contact.phone}</span></a>}{contact.whatsappUrl&&<a href={contact.whatsappUrl} target="_blank" rel="noreferrer" aria-label="گفت‌وگو در واتساپ"><MessageCircle/><span>واتساپ</span></a>}{!hasContact&&<Link to="/quote">ثبت درخواست استعلام</Link>}</div>{contactError&&<small role="alert">{contactError}</small>}</div>
    <div><strong>خرید از فروشگاه</strong><Link to="/products">همهٔ محصولات</Link><Link to="/offers">پیشنهادهای ویژه</Link><Link to="/category/home">تجهیزات پزشکی خانگی</Link><Link to="/category/diagnostic">تجهیزات تشخیصی</Link><Link to="/category/consumable">مصرفی‌های پزشکی</Link></div>
    <div><strong>خدمات مشتریان</strong><Link to="/shipping">روش‌های ارسال</Link><Link to="/returns">رویه بازگشت</Link><Link to="/warranty">گارانتی</Link><Link to="/faq">پرسش‌های متداول</Link><Link to="/track">پیگیری سفارش</Link></div>
    <div><strong>راهنمای فروشگاه</strong><Link to="/finder">انتخاب هوشمند محصول</Link><Link to="/quote">درخواست استعلام</Link><Link to="/account">حساب کاربری</Link><Link to="/#about">درباره ما</Link><Link to="/blog">مجله سلامت</Link></div>
    <div><strong>قوانین و ارتباط</strong><Link to="/#contact">تماس با ما</Link><Link to="/privacy">حریم خصوصی</Link><Link to="/terms">قوانین استفاده</Link>{contact.phone&&<a href={contact.phoneHref} dir="ltr">{contact.phone}</a>}{contact.whatsappUrl&&<a href={contact.whatsappUrl} target="_blank" rel="noreferrer">پشتیبانی در واتساپ</a>}</div>
  </div><div className="container copyright"><span>تمام حقوق محفوظ است.</span><span>فروشگاه اینترنتی تجهیزات پزشکی سینا تجهیز</span></div></footer>{(contact.phone||contact.whatsappUrl)&&<div className="floating-contact" aria-label="راه‌های ارتباطی سریع">{contact.phone&&<a className="floating-contact-phone" href={contact.phoneHref} aria-label="تماس تلفنی"><PhoneCall aria-hidden="true"/></a>}{contact.whatsappUrl&&<a className="floating-contact-whatsapp" href={contact.whatsappUrl} target="_blank" rel="noreferrer" aria-label="گفت‌وگو در واتساپ"><span><MessageCircle aria-hidden="true"/><Phone size={13} aria-hidden="true"/></span></a>}</div>}</>
}

export function BottomNav({categoryOpen,setCategoryOpen,categoryMenuTrigger,setCategoryMenuTrigger}){
  const [categories,setCategories]=useState([]),[categoriesLoaded,setCategoriesLoaded]=useState(false),[categoryError,setCategoryError]=useState('');
  const {pathname}=useLocation(),{cart,user}=useStore();
  const [categoryMounted,categoryClosing]=useAnimatedPresence(categoryOpen);
  const panelRef=useRef(null),categoryButtonRef=useRef(null);
  const closeCategories=()=>{
    setCategoryOpen(false);
    (categoryMenuTrigger||categoryButtonRef.current)?.focus();
    setCategoryMenuTrigger(null);
  };
  useEffect(()=>{
    let active=true;
    api.categories().then(result=>{
      if(active){setCategories(result.filter(category=>category.visible!==false));setCategoriesLoaded(true);setCategoryError('')}
    }).catch(error=>{
      if(active){setCategoriesLoaded(true);setCategoryError(error.message)}
    });
    return()=>{active=false};
  },[]);
  useEffect(()=>{
    if(!categoryOpen||!categoryMounted)return undefined;
    const panel=panelRef.current;
    panel?.querySelector('a,button,summary')?.focus();
    const handleKeyDown=event=>{
      if(event.key==='Escape'){event.preventDefault();closeCategories();return}
      if(event.key!=='Tab'||!panel)return;
      const focusable=[...panel.querySelectorAll('a[href],button:not([disabled]),summary')];
      if(!focusable.length)return;
      const first=focusable[0],last=focusable[focusable.length-1];
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
    };
    document.addEventListener('keydown',handleKeyDown);
    return ()=>document.removeEventListener('keydown',handleKeyDown);
  },[categoryOpen,categoryMounted]);
  const isCategoryRoute=pathname.startsWith('/category/')||pathname.startsWith('/brand/')||['/products','/offers'].includes(pathname);
  const isAccountRoute=pathname.startsWith('/account/')||['/account','/orders','/favorites','/lists','/login','/register'].includes(pathname);
  const cartCount=cart.items?.length||0;
  return <>
    {categoryMounted&&<>
      <button className={`category-panel-backdrop${categoryClosing?' is-closing':''}`} onClick={closeCategories} aria-label="بستن فهرست دسته‌بندی‌ها"/>
      <section className={`category-panel${categoryClosing?' is-closing':''}`} id="product-category-panel" ref={panelRef} role="dialog" aria-modal={categoryOpen||undefined} aria-labelledby="category-panel-title">
        <div className="category-panel-heading"><div><span>فروشگاه سینا</span><h2 id="category-panel-title">دسته‌بندی محصولات</h2></div><button type="button" onClick={closeCategories} aria-label="بستن پنل"><X aria-hidden="true"/></button></div>
        {categoryError?<p className="category-panel-error" role="alert">دسته‌بندی‌ها بارگذاری نشدند: {categoryError}</p>:categories.length>0?<nav className="category-panel-links" aria-label="دسته‌بندی محصولات">{categories.map(category=>{
          const subcategories=categorySubcategories[category.slug]||[];
          return <details key={category.id} className="category-panel-group">
            <summary><span>{category.name}</span><ChevronDown aria-hidden="true" size={16}/></summary>
            <div className="category-panel-group-links">
              <Link to={`/category/${category.slug}`} className={pathname===`/category/${category.slug}`?'active':''} aria-current={pathname===`/category/${category.slug}`?'page':undefined} onClick={()=>setCategoryOpen(false)}>همهٔ {category.name}</Link>
              {subcategories.map(item=><Link key={item} to={`/search?q=${encodeURIComponent(item)}`} onClick={()=>setCategoryOpen(false)}>{item}</Link>)}
            </div>
          </details>;
        })}</nav>:<p className="category-panel-empty" role="status">{categoriesLoaded?'دسته‌بندی‌ای برای نمایش وجود ندارد':'در حال بارگذاری دسته‌بندی‌ها…'}</p>}
      </section>
    </>}
    <nav className="bottom-nav category-bottom-nav" aria-label="ناوبری اصلی">
      <Link to="/" className="bottom-nav-item" aria-current={pathname==='/'?'page':undefined} onClick={()=>setCategoryOpen(false)}>
        <span className="nav-icon"><House aria-hidden="true"/></span><small>خانه</small>
      </Link>
      <button ref={categoryButtonRef} className={`bottom-nav-item category-nav-trigger${isCategoryRoute?' is-route-active':''}`} type="button" aria-label="نمایش دسته‌بندی محصولات" aria-expanded={categoryOpen} aria-controls="product-category-panel" onClick={event=>{setCategoryMenuTrigger(event.currentTarget);setCategoryOpen(value=>!value)}}>
        <span className="nav-icon"><Grid3X3 aria-hidden="true"/></span><small>دسته‌ها</small><ChevronDown className="category-nav-chevron" aria-hidden="true"/>
      </button>
      <Link to="/search" className="bottom-nav-item" aria-current={pathname==='/search'?'page':undefined} onClick={()=>setCategoryOpen(false)}>
        <span className="nav-icon"><Search aria-hidden="true"/></span><small>جست‌وجو</small>
      </Link>
      <Link to="/cart" className="bottom-nav-item" aria-current={pathname==='/cart'||pathname==='/checkout'?'page':undefined} aria-label={`سبد خرید، ${cartCount} کالا`} onClick={()=>setCategoryOpen(false)}>
        <span className="nav-icon"><ShoppingCart aria-hidden="true"/>{cartCount>0&&<b className="nav-badge">{cartCount.toLocaleString('fa-IR')}</b>}</span><small>سبد خرید</small>
      </Link>
      <Link to={user?'/account':'/login'} className="bottom-nav-item" aria-current={isAccountRoute?'page':undefined} aria-label={user?'حساب کاربری':'ورود به حساب کاربری'} onClick={()=>setCategoryOpen(false)}>
        <span className="nav-icon"><User aria-hidden="true"/></span><small>{user?'حساب':'ورود'}</small>
      </Link>
    </nav>
  </>;
}
