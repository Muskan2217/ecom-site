import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { inr } from '../lib/format.js';

const StoreContext = createContext(null);

const EMPTY_META = {
  categories: [],
  coupons: [],
  freeShippingThreshold: 999,
  expressShipping: 149,
  payments: { provider: 'demo', configured: false },
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [cart, setCart] = useState(() => readStorage('lumora_cart', []));
  const [wishlist, setWishlist] = useState(() => readStorage('lumora_wishlist', []));
  const [couponCode, setCouponCode] = useState(() => readStorage('lumora_coupon', null));
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const notify = useCallback((message, type = 'success') => {
    clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, type });
    toastTimer.current = setTimeout(() => setToast(null), 3600);
  }, []);

  const dismissToast = useCallback(() => {
    clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  const loadStore = useCallback(async () => {
    setLoadError('');
    try {
      const [productData, metaData] = await Promise.all([api('/products'), api('/meta')]);
      setProducts(productData.products);
      setMeta(metaData);
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStore();
  }, [loadStore]);

  useEffect(() => {
    const token = localStorage.getItem('lumora_token');
    if (!token) {
      setAuthReady(true);
      return;
    }
    api('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => localStorage.removeItem('lumora_token'))
      .finally(() => setAuthReady(true));
  }, []);

  useEffect(() => {
    localStorage.setItem('lumora_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('lumora_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    if (couponCode) localStorage.setItem('lumora_coupon', JSON.stringify(couponCode));
    else localStorage.removeItem('lumora_coupon');
  }, [couponCode]);

  const refreshProducts = useCallback(async () => {
    const data = await api('/products');
    setProducts(data.products);
    return data.products;
  }, []);

  const cartItems = useMemo(
    () =>
      cart
        .map((item) => {
          const product = products.find((entry) => entry.id === item.productId);
          if (!product) return null;
          return { ...item, product, lineTotal: product.price * item.qty, lineMrp: product.mrp * item.qty };
        })
        .filter(Boolean),
    [cart, products],
  );

  const cartCount = useMemo(() => cartItems.reduce((sum, item) => sum + item.qty, 0), [cartItems]);
  const cartSubtotal = useMemo(() => cartItems.reduce((sum, item) => sum + item.lineTotal, 0), [cartItems]);
  const cartMrpTotal = useMemo(() => cartItems.reduce((sum, item) => sum + item.lineMrp, 0), [cartItems]);

  const couponDetails = useMemo(() => {
    if (!couponCode) return null;
    const coupon = meta.coupons.find((entry) => entry.code === couponCode);
    if (!coupon || cartSubtotal < coupon.minOrder) return null;
    return {
      ...coupon,
      discount: Math.min(Math.round((cartSubtotal * coupon.percent) / 100), coupon.maxDiscount),
    };
  }, [couponCode, meta.coupons, cartSubtotal]);

  useEffect(() => {
    if (loading || !couponCode) return;
    const coupon = meta.coupons.find((entry) => entry.code === couponCode);
    if (!coupon || cartSubtotal < coupon.minOrder) setCouponCode(null);
  }, [loading, couponCode, meta.coupons, cartSubtotal]);

  const addToCart = useCallback(
    (productId, qty = 1, options = {}) => {
      const product = products.find((entry) => entry.id === productId);
      if (!product) return false;
      if (product.stock <= 0) {
        if (!options.silent) notify('Sorry, this product is out of stock.', 'error');
        return false;
      }
      const maxQty = Math.min(10, product.stock);
      const existing = cart.find((item) => item.productId === productId);
      const currentQty = existing?.qty || 0;
      const nextQty = Math.min(maxQty, currentQty + qty);

      if (nextQty <= currentQty) {
        if (!options.silent) notify(`You already have the maximum available quantity of ${product.name} in your bag.`, 'info');
        return false;
      }

      setCart((previous) => {
        const found = previous.find((item) => item.productId === productId);
        if (!found) return [...previous, { productId, qty: nextQty }];
        return previous.map((item) => (item.productId === productId ? { ...item, qty: nextQty } : item));
      });

      if (!options.silent) {
        if (currentQty + qty > maxQty) {
          notify(`Only ${maxQty} unit${maxQty > 1 ? 's' : ''} of ${product.name} can be added.`, 'info');
        } else {
          notify(`${product.name} added to your bag.`);
        }
      }
      return true;
    },
    [cart, notify, products],
  );

  const updateQty = useCallback(
    (productId, qty) => {
      if (qty <= 0) {
        setCart((previous) => previous.filter((item) => item.productId !== productId));
        return;
      }
      const product = products.find((entry) => entry.id === productId);
      const maxQty = product ? Math.min(10, product.stock) : 10;
      const nextQty = Math.min(maxQty, qty);
      setCart((previous) => previous.map((item) => (item.productId === productId ? { ...item, qty: nextQty } : item)));
    },
    [products],
  );

  const removeFromCart = useCallback((productId) => {
    setCart((previous) => previous.filter((item) => item.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setCouponCode(null);
  }, []);

  const toggleWishlist = useCallback(
    (productId) => {
      setWishlist((previous) => {
        if (previous.includes(productId)) {
          notify('Removed from your wishlist.', 'info');
          return previous.filter((id) => id !== productId);
        }
        notify('Saved to your wishlist.');
        return [...previous, productId];
      });
    },
    [notify],
  );

  const applyCoupon = useCallback(
    async (code, subtotal) => {
      const data = await api('/coupons/validate', { method: 'POST', body: { code, subtotal } });
      setCouponCode(data.code);
      notify(`Coupon applied — you saved ${inr(data.discount)}.`);
      return data;
    },
    [notify],
  );

  const removeCoupon = useCallback(() => setCouponCode(null), []);

  const login = useCallback(async (email, password) => {
    const data = await api('/auth/login', { method: 'POST', body: { email, password } });
    localStorage.setItem('lumora_token', data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await api('/auth/register', { method: 'POST', body: payload });
    localStorage.setItem('lumora_token', data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('lumora_token');
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const data = await api('/auth/profile', { method: 'PUT', body: payload });
    setUser(data.user);
    return data.user;
  }, []);

  const value = {
    products,
    loading,
    loadError,
    loadStore,
    meta,
    refreshProducts,
    user,
    authReady,
    login,
    register,
    logout,
    updateProfile,
    cart,
    cartItems,
    cartCount,
    cartSubtotal,
    cartMrpTotal,
    addToCart,
    updateQty,
    removeFromCart,
    clearCart,
    wishlist,
    wishlistCount: wishlist.length,
    toggleWishlist,
    couponCode,
    couponDetails,
    applyCoupon,
    removeCoupon,
    toast,
    notify,
    dismissToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used inside StoreProvider');
  return context;
}
