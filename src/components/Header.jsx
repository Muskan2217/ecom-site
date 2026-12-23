import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { inr } from '../lib/format.js';

function Logo({ onClick }) {
  return (
    <Link to="/" className="logo" aria-label="Lumora home" onClick={onClick}>
      <span className="logo-mark" aria-hidden="true">
        l
      </span>
      <span className="logo-word">
        lumora<span className="logo-dot">.</span>
      </span>
    </Link>
  );
}

export default function Header() {
  const { meta, cartCount, cartSubtotal, wishlistCount, user, logout, notify } = useStore();
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.pathname === '/shop') {
      setQuery(new URLSearchParams(location.search).get('q') || '');
    }
  }, [location.pathname, location.search]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const runSearch = (event, value) => {
    event.preventDefault();
    const text = value.trim();
    navigate(text ? `/shop?q=${encodeURIComponent(text)}` : '/shop');
    setMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    notify('You have been signed out.', 'info');
    navigate('/');
  };

  return (
    <>
      <div className="announce">
        <div className="container announce-inner">
          <p>
            <span className="announce-strong">Free delivery</span> on orders above ₹999 · Easy 7-day returns
          </p>
          <Link to="/shop?deal=1" className="announce-link">
            Shop offers <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <header className="site-header">
        <div className="container header-main">
          <button
            type="button"
            className="icon-btn menu-btn"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={22} />
          </button>

          <Logo />

          <form className="header-search" role="search" onSubmit={(event) => runSearch(event, query)}>
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search for products, brands and more…"
              aria-label="Search products"
            />
            <button type="submit" className="search-submit">
              Search
            </button>
          </form>

          <nav className="header-actions" aria-label="Account and shopping">
            <Link
              to={user ? (user.role === 'admin' ? '/admin' : '/account') : '/login'}
              className="action-btn"
              aria-label={user ? `Account: ${user.name}` : 'Sign in'}
            >
              <User size={21} aria-hidden="true" />
              <span className="action-text">
                <small>{user ? 'Hello,' : 'Sign in'}</small>
                <strong>{user ? user.name.split(' ')[0] : 'Account'}</strong>
              </span>
            </Link>
            <Link to="/wishlist" className="action-btn" aria-label={`Wishlist, ${wishlistCount} items`}>
              <span className="icon-badge-wrap">
                <Heart size={21} aria-hidden="true" />
                {wishlistCount > 0 && <span className="count-badge">{wishlistCount}</span>}
              </span>
              <span className="action-text">
                <small>Saved</small>
                <strong>Wishlist</strong>
              </span>
            </Link>
            <Link to="/cart" className="action-btn bag-btn" aria-label={`Shopping bag, ${cartCount} items`}>
              <span className="icon-badge-wrap">
                <ShoppingBag size={21} aria-hidden="true" />
                {cartCount > 0 && <span className="count-badge">{cartCount}</span>}
              </span>
              <span className="action-text">
                <small>{cartCount > 0 ? inr(cartSubtotal) : 'Your bag'}</small>
                <strong>Bag</strong>
              </span>
            </Link>
          </nav>
        </div>

        <form className="container mobile-search" role="search" onSubmit={(event) => runSearch(event, query)}>
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search products…"
            aria-label="Search products"
          />
        </form>

        <nav className="category-nav" aria-label="Product categories">
          <div className="container category-nav-inner">
            <NavLink to="/shop" end className={({ isActive }) => `cat-link ${isActive ? 'active' : ''}`}>
              Shop all
            </NavLink>
            {meta.categories.map((category) => (
              <Link
                key={category.slug}
                to={`/shop?category=${encodeURIComponent(category.name)}`}
                className="cat-link"
              >
                {category.name}
              </Link>
            ))}
            <Link to="/shop?deal=1" className="cat-link cat-link-deal">
              Offers
            </Link>
          </div>
        </nav>
      </header>

      {menuOpen && (
        <div className="drawer-layer">
          <button
            type="button"
            className="drawer-backdrop"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="drawer" aria-label="Mobile menu">
            <div className="drawer-head">
              <Logo onClick={() => setMenuOpen(false)} />
              <button type="button" className="icon-btn" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
                <X size={22} />
              </button>
            </div>

            <form className="drawer-search" role="search" onSubmit={(event) => runSearch(event, query)}>
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search products…"
                aria-label="Search products"
              />
            </form>

            <div className="drawer-section">
              <p className="drawer-label">Shop</p>
              <Link to="/shop" className="drawer-link" onClick={() => setMenuOpen(false)}>
                Shop all products
              </Link>
              {meta.categories.map((category) => (
                <Link
                  key={category.slug}
                  to={`/shop?category=${encodeURIComponent(category.name)}`}
                  className="drawer-link"
                  onClick={() => setMenuOpen(false)}
                >
                  {category.name}
                </Link>
              ))}
              <Link to="/shop?deal=1" className="drawer-link drawer-deal" onClick={() => setMenuOpen(false)}>
                Offers &amp; deals
              </Link>
            </div>

            <div className="drawer-section">
              <p className="drawer-label">Your account</p>
              <Link to="/wishlist" className="drawer-link" onClick={() => setMenuOpen(false)}>
                Wishlist ({wishlistCount})
              </Link>
              <Link to="/cart" className="drawer-link" onClick={() => setMenuOpen(false)}>
                Shopping bag ({cartCount})
              </Link>
              {user ? (
                <>
                  {user.role === 'admin' && (
                    <Link to="/admin" className="drawer-link" onClick={() => setMenuOpen(false)}>
                      <LayoutDashboard size={16} aria-hidden="true" /> Admin dashboard
                    </Link>
                  )}
                  <Link to="/account" className="drawer-link" onClick={() => setMenuOpen(false)}>
                    My profile &amp; orders
                  </Link>
                  <button type="button" className="drawer-link drawer-logout" onClick={handleLogout}>
                    <LogOut size={16} aria-hidden="true" /> Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="drawer-link" onClick={() => setMenuOpen(false)}>
                    Sign in
                  </Link>
                  <Link to="/register" className="drawer-link" onClick={() => setMenuOpen(false)}>
                    Create account
                  </Link>
                </>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
