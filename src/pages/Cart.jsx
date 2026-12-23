import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Tag, Trash2, Truck, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { inr } from '../lib/format.js';
import QuantityStepper from '../components/QuantityStepper.jsx';

export default function Cart() {
  const {
    cartItems,
    cartCount,
    cartSubtotal,
    cartMrpTotal,
    couponCode,
    couponDetails,
    applyCoupon,
    removeCoupon,
    updateQty,
    removeFromCart,
    meta,
    loading,
    user,
    notify,
  } = useStore();
  const [code, setCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [applying, setApplying] = useState(false);

  const threshold = meta.freeShippingThreshold || 999;
  const standardShipping = 79;
  const discount = couponDetails?.discount || 0;
  const afterDiscount = Math.max(0, cartSubtotal - discount);
  const shippingEstimate = cartItems.length === 0 || afterDiscount >= threshold ? 0 : standardShipping;
  const totalEstimate = afterDiscount + shippingEstimate;
  const amountForFree = Math.max(0, threshold - afterDiscount);
  const bagSavings = Math.max(0, cartMrpTotal - cartSubtotal) + discount;

  const submitCoupon = async (event, directCode) => {
    event?.preventDefault();
    const value = (directCode || code).trim().toUpperCase();
    if (!value) {
      setCouponError('Enter a coupon code first.');
      return;
    }
    setCouponError('');
    setApplying(true);
    try {
      await applyCoupon(value, cartSubtotal);
      setCode('');
    } catch (error) {
      setCouponError(error.message);
      notify(error.message, 'error');
    } finally {
      setApplying(false);
    }
  };

  const removeItem = (item) => {
    removeFromCart(item.productId);
    notify(`${item.product.name} removed from your bag.`, 'info');
  };

  const checkoutLink = user
    ? '/checkout'
    : `/login?redirect=${encodeURIComponent('/checkout')}`;

  if (loading) {
    return (
      <section className="section">
        <div className="container page-loader inline">
          <span className="spinner dark" />
          <p>Loading your bag…</p>
        </div>
      </section>
    );
  }

  return (
    <section className="section cart-page">
      <div className="container">
        <div className="page-head">
          <span className="eyebrow">Almost yours</span>
          <h1>Shopping bag</h1>
        </div>

        {cartItems.length === 0 ? (
          <div className="empty-state card">
            <span className="empty-icon">🛍️</span>
            <h2>Your bag is feeling light</h2>
            <p>Add a few lovely things and they will show up here.</p>
            <Link to="/shop" className="btn btn-primary btn-lg">
              Start shopping <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-items card">
              <div className="cart-items-head">
                <h2>
                  Your items <span>({cartCount})</span>
                </h2>
                <Link to="/shop" className="text-link">
                  Add more items
                </Link>
              </div>

              <ul className="cart-list">
                {cartItems.map((item) => {
                  const stockShort = item.product.stock < item.qty;
                  const maxQty = Math.max(1, Math.min(10, item.product.stock));
                  return (
                    <li className="cart-item" key={item.productId}>
                      <Link to={`/product/${item.productId}`} className="cart-thumb">
                        <img src={item.product.image} alt={item.product.name} />
                      </Link>
                      <div className="cart-item-info">
                        <span className="product-cat">{item.product.category}</span>
                        <h3>
                          <Link to={`/product/${item.productId}`}>{item.product.name}</Link>
                        </h3>
                        <p className="cart-unit">
                          {inr(item.product.price)} <span>each</span>
                          {item.product.mrp > item.product.price && (
                            <s className="cart-unit-mrp">{inr(item.product.mrp)}</s>
                          )}
                        </p>
                        {stockShort && (
                          <p className="cart-warning" role="alert">
                            Only {item.product.stock} left. Please lower the quantity.
                          </p>
                        )}
                        <div className="cart-item-controls">
                          <QuantityStepper
                            value={item.qty}
                            onChange={(next) => updateQty(item.productId, next)}
                            min={1}
                            max={maxQty}
                            small
                            label={`Quantity for ${item.product.name}`}
                          />
                          <button
                            type="button"
                            className="remove-btn"
                            onClick={() => removeItem(item)}
                            aria-label={`Remove ${item.product.name} from bag`}
                          >
                            <Trash2 size={15} aria-hidden="true" /> Remove
                          </button>
                        </div>
                      </div>
                      <div className="cart-line-total">
                        <strong>{inr(item.lineTotal)}</strong>
                        {item.lineMrp > item.lineTotal && (
                          <s>{inr(item.lineMrp)}</s>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <aside className="summary-card card" aria-label="Order summary">
              <h2>Price details</h2>

              <div className="ship-progress">
                {amountForFree > 0 ? (
                  <p>
                    <Truck size={16} aria-hidden="true" /> Add <strong>{inr(amountForFree)}</strong> more for free
                    delivery
                  </p>
                ) : (
                  <p className="ship-done">
                    <Truck size={16} aria-hidden="true" /> You&apos;ve unlocked free delivery!
                  </p>
                )}
                <div className="progress-track">
                  <span style={{ width: `${Math.min(100, (afterDiscount / threshold) * 100)}%` }} />
                </div>
              </div>

              <dl className="price-list">
                <div>
                  <dt>Bag total (MRP)</dt>
                  <dd>{inr(cartMrpTotal)}</dd>
                </div>
                <div>
                  <dt>Bag discount</dt>
                  <dd className="green">− {inr(cartMrpTotal - cartSubtotal)}</dd>
                </div>
                <div>
                  <dt>Subtotal</dt>
                  <dd>{inr(cartSubtotal)}</dd>
                </div>
                {discount > 0 && (
                  <div>
                    <dt>
                      Coupon discount <span className="coupon-tag">{couponDetails.code}</span>
                    </dt>
                    <dd className="green">− {inr(discount)}</dd>
                  </div>
                )}
                <div>
                  <dt>Delivery (standard)</dt>
                  <dd className={shippingEstimate === 0 ? 'green' : ''}>
                    {shippingEstimate === 0 ? 'FREE' : inr(shippingEstimate)}
                  </dd>
                </div>
                <div className="price-total">
                  <dt>Total</dt>
                  <dd>{inr(totalEstimate)}</dd>
                </div>
              </dl>

              <div className="coupon-box">
                {couponDetails ? (
                  <div className="coupon-applied">
                    <span className="coupon-check">✓</span>
                    <div>
                      <strong>{couponDetails.code} applied</strong>
                      <small>You&apos;re saving {inr(discount)} on this order.</small>
                    </div>
                    <button type="button" aria-label="Remove coupon" onClick={removeCoupon}>
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <>
                    <form className="coupon-form" onSubmit={(event) => submitCoupon(event)}>
                      <label htmlFor="coupon-code" className="sr-only">
                        Coupon code
                      </label>
                      <div className="coupon-input">
                        <Tag size={16} aria-hidden="true" />
                        <input
                          id="coupon-code"
                          type="text"
                          placeholder="Enter coupon code"
                          value={code}
                          onChange={(event) => setCode(event.target.value.toUpperCase())}
                          disabled={applying}
                        />
                      </div>
                      <button type="submit" className="btn btn-outline" disabled={applying}>
                        {applying ? <span className="spinner dark" /> : 'Apply'}
                      </button>
                    </form>
                    {couponError && (
                      <p className="field-error" role="alert">
                        {couponError}
                      </p>
                    )}
                    {couponCode && !couponDetails && (
                      <p className="field-hint">
                        {couponCode} needs a higher order value. It will apply again when your bag qualifies.
                      </p>
                    )}
                    {meta.coupons?.length > 0 && (
                      <div className="coupon-hints">
                        {meta.coupons.map((coupon) => (
                          <button
                            key={coupon.code}
                            type="button"
                            className="coupon-hint"
                            onClick={() => submitCoupon(null, coupon.code)}
                            disabled={applying}
                          >
                            <strong>{coupon.code}</strong>
                            <span>{coupon.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>

              {bagSavings > 0 && (
                <p className="savings-note">
                  You&apos;re saving <strong>{inr(bagSavings)}</strong> on this order.
                </p>
              )}

              <Link to={checkoutLink} className="btn btn-primary btn-lg btn-block">
                Proceed to checkout <ArrowRight size={18} aria-hidden="true" />
              </Link>
              {!user && (
                <p className="field-hint center">You&apos;ll sign in or create an account before paying.</p>
              )}

              <div className="summary-trust">
                <span>
                  <ShieldCheck size={16} aria-hidden="true" /> Secure payments
                </span>
                <span>
                  <Truck size={16} aria-hidden="true" /> COD available
                </span>
              </div>
              <p className="summary-note">
                Final prices, coupon and delivery charges are confirmed on the checkout page.
              </p>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
