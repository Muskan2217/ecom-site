import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  ChevronRight,
  Heart,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Truck,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { discountPercent, inr } from '../lib/format.js';
import ProductCard from '../components/ProductCard.jsx';
import QuantityStepper from '../components/QuantityStepper.jsx';

export default function Product() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    products,
    loading,
    loadError,
    loadStore,
    addToCart,
    toggleWishlist,
    wishlist,
    meta,
    notify,
  } = useStore();
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    setQty(1);
    setCopied('');
  }, [id]);

  if (loading) {
    return (
      <section className="section">
        <div className="container page-loader inline">
          <span className="spinner dark" />
          <p>Loading product…</p>
        </div>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="section">
        <div className="container narrow">
          <div className="notice">
            <p>{loadError}</p>
            <button type="button" className="btn btn-primary" onClick={loadStore}>
              Try again
            </button>
          </div>
        </div>
      </section>
    );
  }

  const product = products.find((entry) => entry.id === id);

  if (!product) {
    return (
      <section className="section">
        <div className="container narrow">
          <div className="empty-state card">
            <span className="empty-icon">🛍️</span>
            <h1>We couldn&apos;t find that product</h1>
            <p>It may have been removed, or the link is not correct. Explore the rest of the collection instead.</p>
            <Link to="/shop" className="btn btn-primary">
              Continue shopping
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const discount = discountPercent(product);
  const saved = wishlist.includes(product.id);
  const outOfStock = product.stock <= 0;
  const maxQty = Math.max(1, Math.min(10, product.stock));
  const related = [...products]
    .filter((entry) => entry.id !== product.id)
    .sort(
      (a, b) =>
        Number(b.category === product.category) - Number(a.category === product.category) ||
        Number(b.featured) - Number(a.featured) ||
        b.rating - a.rating,
    )
    .slice(0, 4);

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      notify(`Coupon code ${code} copied.`);
      setTimeout(() => setCopied(''), 2200);
    } catch {
      setCopied(code);
      notify(`Use code ${code} at checkout.`, 'info');
    }
  };

  const buyNow = () => {
    const added = addToCart(product.id, qty, { silent: true });
    if (added) navigate('/checkout');
    else notify('Sorry, this product is not available in that quantity.', 'error');
  };

  return (
    <>
      <section className="section product-page">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <Link to="/shop">Shop</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <Link to={`/shop?category=${encodeURIComponent(product.category)}`}>{product.category}</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span>{product.name}</span>
          </nav>

          <div className="product-layout">
            <div className="product-gallery">
              <div className="product-main-image">
                <img src={product.image} alt={product.name} />
                <div className="product-flags">
                  {product.badge && <span className="badge badge-dark">{product.badge}</span>}
                  {discount > 0 && <span className="badge badge-sale">-{discount}%</span>}
                </div>
              </div>
              <div className="gallery-perks">
                <div>
                  <Truck size={18} aria-hidden="true" />
                  <span>Free delivery over ₹999</span>
                </div>
                <div>
                  <RotateCcw size={18} aria-hidden="true" />
                  <span>7-day easy returns</span>
                </div>
                <div>
                  <ShieldCheck size={18} aria-hidden="true" />
                  <span>Genuine product promise</span>
                </div>
              </div>
            </div>

            <div className="product-details">
              <Link to={`/shop?category=${encodeURIComponent(product.category)}`} className="pill-category">
                {product.category}
              </Link>
              <h1>{product.name}</h1>

              <div className="product-rating">
                <span className="rating-pill">
                  {Number(product.rating).toFixed(1)} ★
                </span>
                <span>{Number(product.reviews).toLocaleString('en-IN')} ratings</span>
              </div>

              <div className="product-price-row">
                <span className="product-price">{inr(product.price)}</span>
                {discount > 0 && (
                  <>
                    <span className="mrp">{inr(product.mrp)}</span>
                    <span className="off-pill">{discount}% off</span>
                  </>
                )}
              </div>
              <p className="tax-note">Inclusive of all taxes · {inr(product.price)}</p>

              <p className="stock-line">
                {outOfStock ? (
                  <span className="stock out">Out of stock</span>
                ) : product.stock <= 5 ? (
                  <span className="stock low">Only {product.stock} left — order soon</span>
                ) : (
                  <span className="stock in">In stock</span>
                )}
              </p>

              <p className="product-description">{product.description}</p>

              {product.highlights?.length > 0 && (
                <div className="highlights">
                  <h2>Why you&apos;ll love it</h2>
                  <ul>
                    {product.highlights.map((highlight) => (
                      <li key={highlight}>
                        <Check size={16} aria-hidden="true" /> {highlight}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {meta.coupons?.length > 0 && (
                <div className="offer-box">
                  <p className="offer-title">
                    <Tag size={16} aria-hidden="true" /> Available offers
                  </p>
                  {meta.coupons.map((coupon) => (
                    <div className="offer-row" key={coupon.code}>
                      <div>
                        <strong>{coupon.code}</strong>
                        <span>{coupon.label}</span>
                      </div>
                      <button type="button" className="copy-btn" onClick={() => copyCode(coupon.code)}>
                        {copied === coupon.code ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="buy-row">
                <div className="buy-qty">
                  <span className="buy-label">Quantity</span>
                  <QuantityStepper
                    value={qty}
                    onChange={setQty}
                    min={1}
                    max={maxQty}
                    label={`Quantity for ${product.name}`}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => addToCart(product.id, qty)}
                  disabled={outOfStock}
                >
                  <ShoppingBag size={18} aria-hidden="true" /> Add to bag
                </button>
                <button
                  type="button"
                  className="btn btn-accent btn-lg"
                  onClick={buyNow}
                  disabled={outOfStock}
                >
                  <Zap size={18} aria-hidden="true" /> Buy now
                </button>
              </div>

              <button
                type="button"
                className={`btn btn-outline btn-block wish-toggle ${saved ? 'active' : ''}`}
                onClick={() => toggleWishlist(product.id)}
                aria-pressed={saved}
              >
                <Heart size={17} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
                {saved ? 'Saved to wishlist' : 'Save to wishlist'}
              </button>

              <div className="delivery-box">
                <div>
                  <Truck size={18} aria-hidden="true" />
                  <p>
                    <strong>Standard delivery: 3–5 working days</strong>
                    <span>Free on orders of ₹999 or more. Express delivery is available at checkout for ₹149.</span>
                  </p>
                </div>
                <div>
                  <ShieldCheck size={18} aria-hidden="true" />
                  <p>
                    <strong>Pay your way</strong>
                    <span>UPI, cards, net banking or cash on delivery — all on a secure checkout.</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section section-tint">
          <div className="container">
            <div className="section-head">
              <div>
                <span className="eyebrow">Pairs well with</span>
                <h2>You may also like</h2>
              </div>
              <Link to={`/shop?category=${encodeURIComponent(product.category)}`} className="text-link">
                More in {product.category} <ChevronRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="product-grid">
              {related.map((entry) => (
                <ProductCard product={entry} key={entry.id} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
