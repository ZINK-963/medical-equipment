import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, isDemoFrontend } from '../services/api';
import { demoProducts } from '../data/demoData';

const StoreContext = createContext(null);

function readStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return false;
  }
  return true;
}

function createGuestCart() {
  const id = typeof crypto !== 'undefined' && crypto.randomUUID
    ? `guest-${crypto.randomUUID()}`
    : `guest-${Date.now()}`;
  return { id, items: [] };
}

export function StoreProvider({ children }) {
  const [cart, setCart] = useState(() => {
    const stored = readStorage('sina-cart', null);
    return stored && typeof stored.id === 'string' && Array.isArray(stored.items) ? stored : createGuestCart();
  });
  const [favorites, setFavorites] = useState(() => {
    const stored = readStorage('sina-favorites', []);
    return Array.isArray(stored) ? stored : [];
  });
  const [compare, setCompare] = useState(() => {
    const stored = readStorage('sina-compare', []);
    return Array.isArray(stored) ? stored : [];
  });
  const cachedSession = readStorage('sina-auth', null);
  const [user, setUser] = useState(cachedSession?.user || null);
  const [demoMode, setDemoMode] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [cartReady, setCartReady] = useState(false);
  const [toast, setToast] = useState(null);
  const cartRef = useRef(cart);
  const cartSaveQueue = useRef(Promise.resolve());
  const toastTimer = useRef(null);
  const authRevision = useRef(0);

  useEffect(() => {
    cartRef.current = cart;
    saveStorage('sina-cart', cart);
  }, [cart]);
  useEffect(() => { saveStorage('sina-favorites', favorites); }, [favorites]);
  useEffect(() => { saveStorage('sina-compare', compare); }, [compare]);

  const notify = useCallback((message, type = 'success') => {
    clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    if (isDemoFrontend) {
      setUser(null);
      saveStorage('sina-auth', null);
      setSessionReady(true);
      return undefined;
    }
    let active = true;
    const revision = authRevision.current;
    api.me().then(data => {
      if (!active || revision !== authRevision.current) return;
      setUser(data.user);
      saveStorage('sina-auth', { user: data.user });
    }).catch(error => {
      if (!active || revision !== authRevision.current) return;
      if (error.status === 401) {
        setUser(null);
        saveStorage('sina-auth', null);
      }
    }).finally(() => {
      if (active) setSessionReady(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!user) return;
    if (demoMode) {
      setFavorites(user.role === 'demo_customer' ? demoProducts.slice(0, 3) : []);
      return;
    }
    let active = true;
    api.favorites().then(items => {
      if (active) setFavorites(items);
    }).catch(error => {
      if (error.status === 401) {
        setUser(null);
        saveStorage('sina-auth', null);
      } else {
        notify(`بارگذاری علاقه‌مندی‌ها ناموفق بود: ${error.message}`, 'error');
      }
    });
    return () => { active = false; };
  }, [user?.id, demoMode, notify]);

  useEffect(() => {
    if (isDemoFrontend) {
      setCartReady(true);
      return undefined;
    }
    let active = true;
    const currentCart = cartRef.current;
    const hydrate = async () => {
      try {
        let serverCart = await api.cart(currentCart.id);
        if (!serverCart.items?.length && currentCart.items.length) {
          await api.saveCart(currentCart.id, currentCart.items);
          serverCart = await api.cart(currentCart.id);
        }
        if (active && cartRef.current === currentCart) {
          cartRef.current = serverCart;
          setCart(serverCart);
        }
      } catch (error) {
        if (active) notify(`بارگذاری سبد خرید ناموفق بود: ${error.message}`, 'error');
      } finally {
        if (active) setCartReady(true);
      }
    };
    hydrate();
    return () => { active = false; };
  }, [notify]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const persistCartItems = items => {
    const next = { ...cartRef.current, items };
    cartRef.current = next;
    setCart(next);
    const save = cartSaveQueue.current.then(() => api.saveCart(next.id, items));
    const result = save.then(() => true).catch(error => {
      notify(`ذخیره سبد خرید ناموفق بود: ${error.message}`, 'error');
      return false;
    });
    cartSaveQueue.current = result.then(() => undefined);
    return result;
  };

  const syncCart = () => cartSaveQueue.current.then(() =>
    api.saveCart(cartRef.current.id, cartRef.current.items)
  );

  const addToCart = async (product, quantity = 1) => {
    const items = [...cartRef.current.items];
    const index = items.findIndex(item => item.productId === product.id);
    if (index >= 0) items[index] = { ...items[index], quantity: items[index].quantity + quantity };
    else items.push({ productId: product.id, quantity, price: product.price, name: product.name, product });
    if (await persistCartItems(items)) notify(`${product.name} به سبد اضافه شد`);
  };

  const updateQuantity = (productId, quantity) => {
    const items = cartRef.current.items.map(item =>
      item.productId === productId ? { ...item, quantity: Math.max(1, quantity) } : item
    );
    return persistCartItems(items);
  };

  const removeCartItem = productId =>
    persistCartItems(cartRef.current.items.filter(item => item.productId !== productId));

  const toggleFavorite = async product => {
    const exists = favorites.some(item => item.id === product.id);
    if (user && !demoMode) {
      try {
        const result = await api.toggleFavorite(product.id);
        setFavorites(await api.favorites());
        notify(result.saved ? 'به علاقه‌مندی‌ها اضافه شد' : 'از علاقه‌مندی‌ها حذف شد');
      } catch (error) {
        notify(`ذخیره علاقه‌مندی ناموفق بود: ${error.message}`, 'error');
      }
      return;
    }
    setFavorites(current => current.some(item => item.id === product.id)
      ? current.filter(item => item.id !== product.id)
      : [...current, product]);
    notify(exists ? 'از علاقه‌مندی‌ها حذف شد' : 'به علاقه‌مندی‌ها اضافه شد');
  };

  const toggleCompare = product => {
    const exists = compare.some(item => item.id === product.id);
    if (!exists && compare.length >= 4) {
      notify('حداکثر ۴ محصول قابل مقایسه است', 'error');
      return;
    }
    setCompare(exists ? compare.filter(item => item.id !== product.id) : [...compare, product]);
  };

  const signIn = data => {
    authRevision.current += 1;
    setDemoMode(false);
    setUser(data.user);
    saveStorage('sina-auth', { user: data.user });
  };

  const signInDemo = async demoUser => {
    authRevision.current += 1;
    if (!isDemoFrontend) await api.logout();
    setDemoMode(true);
    setUser(demoUser);
    setSessionReady(true);
    setFavorites(demoUser.role === 'demo_customer' ? demoProducts.slice(0, 3) : []);
    saveStorage('sina-auth', null);
  };

  const signOut = async () => {
    authRevision.current += 1;
    try {
      if (!demoMode && !isDemoFrontend) await api.logout();
    } finally {
      setDemoMode(false);
      setUser(null);
      setFavorites([]);
      saveStorage('sina-auth', null);
    }
  };

  const value = useMemo(() => ({
    cart, favorites, compare, toast, user, demoMode, sessionReady, cartReady, notify, addToCart,
    updateQuantity, removeCartItem, toggleFavorite, toggleCompare, setCart,
    syncCart, signIn, signInDemo, signOut, setUser
  }), [cart, favorites, compare, toast, user, demoMode, sessionReady, cartReady, notify]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);
