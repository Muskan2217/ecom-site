import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Package,
  ShoppingBag,
  Truck,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { api } from '../lib/api.js';
import { formatDate, inr, orderStatusClass, paymentLabel } from '../lib/format.js';

function formatTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

export default function OrderSuccess() {
  const { id } = useParams();
  const { refreshProducts } = useStore();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api(`/orders/${id}`)
      .then((data) => {
        if (active) setOrder(data.order);
      })
      .catch((fetchError) => {
        if (active) setError(fetchError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    refreshProducts().catch(() => {});
    return () => {
      active = false;
    };
  }, [id, refreshProducts]);

  if (loading) {
    return (
      <section className="section">
        <div className="container page-loader inline">
          <span className="spinner dark" />
          <p>Loading your order…</p>
        </div>
      </section>
    );
  }

  if (error || !order) {
    return (
      <section className="section">
        <div className="container narrow">
          <div className="empty-state card">
            <span className="empty-icon">🧾</span>
            <h1>We couldn&apos;t open this order</h1>
            <p>{error || 'The order was not found.'}</p>
            <div className="not-found-actions">
              <Link to="/account?tab=orders" className="btn btn-primary">
                View my orders
              </Link>
              <Link to="/shop" className="btn btn-outline">
                Continue shopping
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const isPending = order.paymentStatus === 'pending';
  const isCancelled = order.status === 'Cancelled';
  const itemCount = order.items.reduce((sum, item) => sum + item.qty, 0);
  const firstName = order.address?.fullName?.split(' ')[0] || 'there';

  let heroTitle = 'Your order is confirmed!';
  let heroText = `Thank you, ${firstName}. We're getting your order ready and will keep you posted.`;
  let HeroIcon = CheckCircle2;
  let heroTone = 'success';

  if (isCancelled) {
    heroTitle = 'This order was cancelled';
    heroText = 'No worries — you can always place a new order from the store.';
    HeroIcon = XCircle;
    heroTone = 'error';
  } else if (isPending) {
    heroTitle = 'Your order is reserved';
    heroText = `Thank you, ${firstName}. Payment for this order is still pending. You can check its status in My orders.`;
    HeroIcon = Clock;
    heroTone = 'pending';
  } else if (order.paymentMethod === 'cod') {
    heroTitle = 'Order placed — pay on delivery!';
    heroText = `Thank you, ${firstName}. Keep ${inr(order.total)} ready in cash when your order arrives.`;
    HeroIcon = Package;
    heroTone = 'success';
  }

  const deliveryDays = order.deliveryMethod === 'express' ? '1–2 working days' : '3–5 working days';

  return (
    <section className="section order-page">
      <div className="container">
        <div className={`order-hero card order-hero-${heroTone}`}>
          <span className="order-hero-icon">
            <HeroIcon size={34} aria-hidden="true" />
          </span>
          <div>
            <span className="eyebrow">Order {order.orderNumber}</span>
            <h1>{heroTitle}</h1>
            <p>{heroText}</p>
          </div>
          <div className="order-hero-actions">
            <Link to="/shop" className="btn btn-primary">
              Continue shopping <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link to="/account?tab=orders" className="btn btn-outline">
              My orders
            </Link>
          </div>
        </div>

        <div className="order-meta-grid">
          <div className="card order-meta">
            <small>Order number</small>
            <strong>{order.orderNumber}</strong>
          </div>
          <div className="card order-meta">
            <small>Placed on</small>
            <strong>{formatDate(order.createdAt)}</strong>
          </div>
          <div className="card order-meta">
            <small>Total paid / payable</small>
            <strong>{inr(order.total)}</strong>
          </div>
          <div className="card order-meta">
            <small>Payment</small>
            <strong>{paymentLabel(order)}</strong>
            <span className={`status-pill ${orderStatusClass(order.paymentStatus)}`}>{order.paymentStatus.replace('_', ' ')}</span>
          </div>
        </div>

        <div className="order-layout">
          <div className="order-main">
            <section className="card order-block" aria-labelledby="order-items-title">
              <div className="order-block-head">
                <h2 id="order-items-title">
                  <ShoppingBag size={19} aria-hidden="true" /> Items in this order
                </h2>
                <span className={`status-pill ${orderStatusClass(order.status)}`}>{order.status}</span>
              </div>
              <ul className="order-items">
                {order.items.map((item) => (
                  <li key={item.productId}>
                    <Link to={`/product/${item.productId}`} className="order-thumb">
                      <img src={item.image} alt={item.name} />
                    </Link>
                    <div className="order-item-info">
                      <span className="product-cat">{item.category}</span>
                      <strong>
                        <Link to={`/product/${item.productId}`}>{item.name}</Link>
                      </strong>
                      <small>
                        Qty {item.qty} · {inr(item.price)} each
                      </small>
                    </div>
                    <span className="order-item-total">{inr(item.price * item.qty)}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="card order-block" aria-labelledby="order-timeline-title">
              <h2 id="order-timeline-title">
                <Truck size={19} aria-hidden="true" /> Order progress
              </h2>
              <ol className="timeline">
                {[...order.timeline].reverse().map((entry, index) => (
                  <li key={`${entry.status}-${entry.at}-${index}`} className={index === 0 ? 'current' : ''}>
                    <span className="timeline-dot" aria-hidden="true" />
                    <div>
                      <strong>{entry.status}</strong>
                      <small>{formatTime(entry.at)}</small>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <aside className="order-side">
            <section className="card order-block" aria-labelledby="order-price-title">
              <h2 id="order-price-title">
                <CreditCard size={19} aria-hidden="true" /> Price details
              </h2>
              <dl className="price-list">
                <div>
                  <dt>
                    Subtotal ({itemCount} item{itemCount === 1 ? '' : 's'})
                  </dt>
                  <dd>{inr(order.subtotal)}</dd>
                </div>
                {order.discount > 0 && (
                  <div>
                    <dt>
                      Coupon discount {order.couponCode && <span className="coupon-tag">{order.couponCode}</span>}
                    </dt>
                    <dd className="green">− {inr(order.discount)}</dd>
                  </div>
                )}
                <div>
                  <dt>Delivery ({order.deliveryMethod})</dt>
                  <dd className={order.shipping === 0 ? 'green' : ''}>{order.shipping === 0 ? 'FREE' : inr(order.shipping)}</dd>
                </div>
                <div className="price-total">
                  <dt>Total</dt>
                  <dd>{inr(order.total)}</dd>
                </div>
              </dl>
            </section>

            <section className="card order-block" aria-labelledby="order-address-title">
              <h2 id="order-address-title">
                <MapPin size={19} aria-hidden="true" /> Delivery details
              </h2>
              <address className="order-address">
                <strong>
                  {order.address.fullName} <span className="address-type">{order.address.type}</span>
                </strong>
                <span>{order.address.line1}</span>
                {order.address.line2 && <span>{order.address.line2}</span>}
                <span>
                  {order.address.city}, {order.address.state} — {order.address.pincode}
                </span>
                <span>Phone: {order.address.phone}</span>
              </address>
              <p className="order-eta">
                <Truck size={16} aria-hidden="true" /> Estimated delivery: {deliveryDays}
              </p>
            </section>
          </aside>
        </div>
      </div>
    </section>
  );
}
