import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  CreditCard,
  Landmark,
  Lock,
  MapPin,
  ShieldCheck,
  Smartphone,
  Tag,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { api } from '../lib/api.js';
import { inr } from '../lib/format.js';
import DemoPaymentModal from '../components/DemoPaymentModal.jsx';

const STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];

const FIELD_IDS = {
  fullName: 'co-fullName',
  phone: 'co-phone',
  line1: 'co-line1',
  city: 'co-city',
  state: 'co-state',
  pincode: 'co-pincode',
};

function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve();
      return;
    }
    const existing = document.querySelector('script[data-razorpay-checkout]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Could not load the Razorpay checkout. Please check your connection or choose cash on delivery.')),
        { once: true },
      );
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.dataset.razorpayCheckout = 'true';
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error('Could not load the Razorpay checkout. Please check your connection or choose cash on delivery.'));
    document.body.appendChild(script);
  });
}

export default function Checkout() {
  const {
    cartItems,
    cartSubtotal,
    couponCode,
    couponDetails,
    removeCoupon,
    meta,
    user,
    loading,
    clearCart,
    refreshProducts,
    notify,
  } = useStore();
  const navigate = useNavigate();

  const [address, setAddress] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    pincode: '',
    type: 'Home',
  });
  const [deliveryMethod, setDeliveryMethod] = useState('standard');
  const [paymentMethod, setPaymentMethod] = useState('online');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [demoOrder, setDemoOrder] = useState(null);

  const threshold = meta.freeShippingThreshold || 999;
  const expressCharge = meta.expressShipping || 149;
  const standardCharge = 79;
  const discount = couponDetails?.discount || 0;
  const afterDiscount = Math.max(0, cartSubtotal - discount);
  const standardShipping = afterDiscount >= threshold ? 0 : standardCharge;
  const shipping = deliveryMethod === 'express' ? expressCharge : standardShipping;
  const total = afterDiscount + shipping;
  const razorpayOn = Boolean(meta.payments?.configured);

  const updateAddress = (key) => (event) => {
    const value = event.target.value;
    setAddress((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: '' }));
  };

  const validate = () => {
    const next = {};
    const phone = address.phone.replace(/\D/g, '').slice(-10);
    if (address.fullName.trim().length < 2) next.fullName = 'Please enter the full name for delivery.';
    if (!/^[6-9]\d{9}$/.test(phone)) next.phone = 'Enter a valid 10-digit mobile number.';
    if (address.line1.trim().length < 5) next.line1 = 'Please enter your house number and street.';
    if (address.city.trim().length < 2) next.city = 'Please enter your city.';
    if (address.state.trim().length < 2) next.state = 'Please select your state.';
    if (!/^\d{6}$/.test(address.pincode.trim())) next.pincode = 'Enter a valid 6-digit PIN code.';

    setErrors(next);
    const firstKey = Object.keys(next)[0];
    if (firstKey) {
      const element = document.getElementById(FIELD_IDS[firstKey]);
      element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element?.focus({ preventScroll: true });
      return false;
    }

    const shortItem = cartItems.find((item) => item.product.stock < item.qty);
    if (shortItem) {
      setServerError(
        shortItem.product.stock === 0
          ? `${shortItem.product.name} is now out of stock. Please remove it from your bag.`
          : `Only ${shortItem.product.stock} left of ${shortItem.product.name}. Please lower the quantity in your bag.`,
      );
      return false;
    }
    return true;
  };

  const startRazorpay = async (data) => {
    try {
      await loadRazorpayScript();
      const checkout = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency || 'INR',
        name: 'Lumora',
        description: `Order ${data.orderNumber}`,
        order_id: data.razorpayOrderId,
        prefill: data.prefill || {},
        theme: { color: '#1f3d33' },
        handler: async (response) => {
          try {
            const verified = await api('/payments/verify', {
              method: 'POST',
              body: {
                orderId: data.orderId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
            });
            clearCart();
            refreshProducts().catch(() => {});
            notify('Payment successful! Your order is confirmed.');
            navigate(`/order/${verified.order.id}`, { replace: true });
          } catch (verifyError) {
            setServerError(verifyError.message);
            notify(verifyError.message, 'error');
          }
        },
        modal: {
          ondismiss: () => {
            notify('Payment window closed. Your order is saved — you can try paying again.', 'info');
          },
        },
      });
      checkout.on('payment.failed', (response) => {
        const message = response?.error?.description || 'The payment did not go through. Please try again.';
        setServerError(message);
        notify(message, 'error');
      });
      checkout.open();
    } catch (gatewayError) {
      setServerError(gatewayError.message);
      notify(gatewayError.message, 'error');
    } finally {
      setPlacing(false);
    }
  };

  const submitOrder = async (event) => {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;

    setPlacing(true);
    try {
      const data = await api('/checkout', {
        method: 'POST',
        body: {
          items: cartItems.map((item) => ({ productId: item.productId, qty: item.qty })),
          address: { ...address, phone: address.phone.replace(/\D/g, '').slice(-10) },
          couponCode: couponDetails ? couponCode : null,
          deliveryMethod,
          paymentMethod,
        },
      });

      if (data.mode === 'cod') {
        clearCart();
        refreshProducts().catch(() => {});
        notify('Order placed! Pay in cash when it arrives.');
        navigate(`/order/${data.orderId}`, { replace: true });
        return;
      }

      if (data.mode === 'demo') {
        setPlacing(false);
        setDemoOrder(data);
        return;
      }

      if (data.mode === 'razorpay') {
        await startRazorpay(data);
        return;
      }

      throw new Error('Unexpected payment response. Please try again.');
    } catch (error) {
      setServerError(error.message);
      notify(error.message, 'error');
      setPlacing(false);
    }
  };

  const handleDemoPaid = (order) => {
    setDemoOrder(null);
    clearCart();
    refreshProducts().catch(() => {});
    notify('Payment successful! Your order is confirmed.');
    navigate(`/order/${order.id}`, { replace: true });
  };

  const closeDemo = () => {
    setDemoOrder(null);
    notify('Payment cancelled. Your order is saved — you can try again.', 'info');
  };

  if (loading) {
    return (
      <section className="section">
        <div className="container page-loader inline">
          <span className="spinner dark" />
          <p>Preparing checkout…</p>
        </div>
      </section>
    );
  }

  if (cartItems.length === 0 && !demoOrder) {
    return (
      <section className="section">
        <div className="container narrow">
          <div className="empty-state card">
            <span className="empty-icon">🧺</span>
            <h1>Your bag is empty</h1>
            <p>Add something lovely to your bag before heading to checkout.</p>
            <Link to="/shop" className="btn btn-primary btn-lg">
              Browse products
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="section checkout-page">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <Link to="/cart">Shopping bag</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span>Checkout</span>
          </nav>

          <div className="page-head">
            <span className="eyebrow">Almost there</span>
            <h1>Checkout</h1>
          </div>

          <div className="checkout-layout">
            <form id="checkout-form" className="checkout-main" onSubmit={submitOrder} noValidate>
              <section className="card checkout-block" aria-labelledby="step-address">
                <div className="checkout-block-head">
                  <span className="step-num">1</span>
                  <div>
                    <h2 id="step-address">
                      <MapPin size={19} aria-hidden="true" /> Delivery address
                    </h2>
                    <p>Where should we send your order?</p>
                  </div>
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="co-fullName">Full name</label>
                    <input
                      id="co-fullName"
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Riya Sharma"
                      value={address.fullName}
                      onChange={updateAddress('fullName')}
                      aria-invalid={Boolean(errors.fullName)}
                    />
                    {errors.fullName && <p className="field-error">{errors.fullName}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="co-phone">Mobile number</label>
                    <input
                      id="co-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      placeholder="10-digit mobile number"
                      value={address.phone}
                      onChange={updateAddress('phone')}
                      aria-invalid={Boolean(errors.phone)}
                    />
                    {errors.phone && <p className="field-error">{errors.phone}</p>}
                  </div>
                  <div className="field span-2">
                    <label htmlFor="co-line1">Flat, house no., building, company</label>
                    <input
                      id="co-line1"
                      type="text"
                      autoComplete="address-line1"
                      placeholder="e.g. 14, Rosewood Apartments, MG Road"
                      value={address.line1}
                      onChange={updateAddress('line1')}
                      aria-invalid={Boolean(errors.line1)}
                    />
                    {errors.line1 && <p className="field-error">{errors.line1}</p>}
                  </div>
                  <div className="field span-2">
                    <label htmlFor="co-line2">
                      Area, street, sector, village <span className="optional">(optional)</span>
                    </label>
                    <input
                      id="co-line2"
                      type="text"
                      autoComplete="address-line2"
                      placeholder="e.g. Near City Park, Indiranagar"
                      value={address.line2}
                      onChange={updateAddress('line2')}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="co-city">City</label>
                    <input
                      id="co-city"
                      type="text"
                      autoComplete="address-level2"
                      placeholder="e.g. Bengaluru"
                      value={address.city}
                      onChange={updateAddress('city')}
                      aria-invalid={Boolean(errors.city)}
                    />
                    {errors.city && <p className="field-error">{errors.city}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="co-state">State</label>
                    <select
                      id="co-state"
                      autoComplete="address-level1"
                      value={address.state}
                      onChange={updateAddress('state')}
                      aria-invalid={Boolean(errors.state)}
                    >
                      <option value="">Select state</option>
                      {STATES.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                    {errors.state && <p className="field-error">{errors.state}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="co-pincode">PIN code</label>
                    <input
                      id="co-pincode"
                      type="text"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      placeholder="6-digit PIN code"
                      maxLength={6}
                      value={address.pincode}
                      onChange={(event) =>
                        updateAddress('pincode')({ target: { value: event.target.value.replace(/\D/g, '').slice(0, 6) } })
                      }
                      aria-invalid={Boolean(errors.pincode)}
                    />
                    {errors.pincode && <p className="field-error">{errors.pincode}</p>}
                  </div>
                  <div className="field">
                    <span className="field-label">Address type</span>
                    <div className="segmented" role="group" aria-label="Address type">
                      {['Home', 'Work'].map((type) => (
                        <button
                          key={type}
                          type="button"
                          className={`segment ${address.type === type ? 'active' : ''}`}
                          aria-pressed={address.type === type}
                          onClick={() => setAddress((previous) => ({ ...previous, type }))}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              <section className="card checkout-block" aria-labelledby="step-delivery">
                <div className="checkout-block-head">
                  <span className="step-num">2</span>
                  <div>
                    <h2 id="step-delivery">
                      <Truck size={19} aria-hidden="true" /> Delivery options
                    </h2>
                    <p>Pick the pace that suits you.</p>
                  </div>
                </div>

                <div className="option-list">
                  <label className={`option-card ${deliveryMethod === 'standard' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="delivery"
                      value="standard"
                      checked={deliveryMethod === 'standard'}
                      onChange={() => setDeliveryMethod('standard')}
                    />
                    <span className="option-icon">
                      <Truck size={20} aria-hidden="true" />
                    </span>
                    <span className="option-text">
                      <strong>Standard delivery</strong>
                      <small>3–5 working days · Free on orders of ₹999 or more</small>
                    </span>
                    <span className={`option-price ${standardShipping === 0 ? 'green' : ''}`}>
                      {standardShipping === 0 ? 'FREE' : inr(standardShipping)}
                    </span>
                  </label>
                  <label className={`option-card ${deliveryMethod === 'express' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="delivery"
                      value="express"
                      checked={deliveryMethod === 'express'}
                      onChange={() => setDeliveryMethod('express')}
                    />
                    <span className="option-icon">
                      <Zap size={20} aria-hidden="true" />
                    </span>
                    <span className="option-text">
                      <strong>Express delivery</strong>
                      <small>1–2 working days · Priority handling</small>
                    </span>
                    <span className="option-price">{inr(expressCharge)}</span>
                  </label>
                </div>
              </section>

              <section className="card checkout-block" aria-labelledby="step-payment">
                <div className="checkout-block-head">
                  <span className="step-num">3</span>
                  <div>
                    <h2 id="step-payment">
                      <CreditCard size={19} aria-hidden="true" /> Payment method
                    </h2>
                    <p>Choose how you would like to pay.</p>
                  </div>
                </div>

                <div className="option-list">
                  <label className={`option-card option-payment ${paymentMethod === 'online' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="payment"
                      value="online"
                      checked={paymentMethod === 'online'}
                      onChange={() => setPaymentMethod('online')}
                    />
                    <span className="option-text">
                      <strong>
                        Pay online <span className="tiny-badge">{razorpayOn ? 'Razorpay secure' : 'Demo gateway'}</span>
                      </strong>
                      <small>
                        {razorpayOn
                          ? 'UPI, credit or debit cards and net banking through Razorpay.'
                          : 'UPI, cards and net banking. No real money is charged in demo mode.'}
                      </small>
                      <span className="pay-icons" aria-hidden="true">
                        <Smartphone size={16} /> UPI
                        <CreditCard size={16} /> Cards
                        <Landmark size={16} /> Net banking
                      </span>
                    </span>
                  </label>

                  <label className={`option-card option-payment ${paymentMethod === 'cod' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="payment"
                      value="cod"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                    />
                    <span className="option-text">
                      <strong>Cash on Delivery</strong>
                      <small>Pay in cash when your order arrives at your door.</small>
                    </span>
                  </label>
                </div>

                <p className="checkout-secure-note">
                  <ShieldCheck size={16} aria-hidden="true" />
                  {razorpayOn
                    ? 'Online payments are processed securely by Razorpay. We never store your card details.'
                    : 'Demo payment gateway is active. Add Razorpay keys in the server .env file to accept real payments.'}
                </p>
              </section>
            </form>

            <aside className="summary-card card checkout-summary" aria-label="Order summary">
              <h2>Order summary</h2>

              <ul className="summary-items">
                {cartItems.map((item) => (
                  <li key={item.productId}>
                    <span className="summary-thumb">
                      <img src={item.product.image} alt={item.product.name} />
                      <small>{item.qty}</small>
                    </span>
                    <span className="summary-item-name">
                      {item.product.name}
                      <small>Qty {item.qty}</small>
                    </span>
                    <strong>{inr(item.lineTotal)}</strong>
                  </li>
                ))}
              </ul>

              <dl className="price-list">
                <div>
                  <dt>Subtotal</dt>
                  <dd>{inr(cartSubtotal)}</dd>
                </div>
                {discount > 0 && (
                  <div>
                    <dt>
                      Coupon <span className="coupon-tag">{couponDetails.code}</span>
                      <button
                        type="button"
                        className="coupon-remove"
                        aria-label={`Remove coupon ${couponDetails.code}`}
                        onClick={() => {
                          removeCoupon();
                          notify('Coupon removed.', 'info');
                        }}
                      >
                        <X size={13} aria-hidden="true" />
                      </button>
                    </dt>
                    <dd className="green">− {inr(discount)}</dd>
                  </div>
                )}
                <div>
                  <dt>Delivery ({deliveryMethod === 'express' ? 'express' : 'standard'})</dt>
                  <dd className={shipping === 0 ? 'green' : ''}>{shipping === 0 ? 'FREE' : inr(shipping)}</dd>
                </div>
                <div className="price-total">
                  <dt>Total</dt>
                  <dd>{inr(total)}</dd>
                </div>
              </dl>

              {couponCode && !couponDetails && (
                <p className="field-hint">
                  <Tag size={14} aria-hidden="true" /> Coupon {couponCode} is saved, but your bag does not meet its
                  minimum order value.
                </p>
              )}

              {serverError && (
                <div className="alert alert-error" role="alert">
                  {serverError}
                </div>
              )}

              <button type="submit" form="checkout-form" className="btn btn-primary btn-lg btn-block" disabled={placing}>
                {placing ? (
                  <>
                    <span className="spinner" /> {paymentMethod === 'online' ? 'Starting payment…' : 'Placing order…'}
                  </>
                ) : (
                  <>
                    <Lock size={16} aria-hidden="true" />
                    {paymentMethod === 'cod' ? 'Place order' : 'Place order & pay'} · {inr(total)}
                  </>
                )}
              </button>

              <p className="summary-note">
                {paymentMethod === 'online'
                  ? razorpayOn
                    ? 'After placing the order, a secure Razorpay payment window will open.'
                    : 'After placing the order, a demo payment window will open. No real money is charged.'
                  : 'Pay in cash when our delivery partner hands over your order.'}
              </p>

              <div className="summary-trust">
                <span>
                  <ShieldCheck size={16} aria-hidden="true" /> Buyer protection
                </span>
                <span>
                  <Truck size={16} aria-hidden="true" /> Easy 7-day returns
                </span>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {demoOrder && (
        <DemoPaymentModal order={demoOrder} onClose={closeDemo} onSuccess={handleDemoPaid} />
      )}
    </>
  );
}
