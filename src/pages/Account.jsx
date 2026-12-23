import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  LayoutDashboard,
  LogOut,
  Package,
  RefreshCw,
  ShoppingBag,
  UserRound,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { api } from '../lib/api.js';
import { formatDate, initials, inr, orderStatusClass, paymentLabel } from '../lib/format.js';

export default function Account() {
  const { user, updateProfile, logout, notify } = useStore();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') === 'orders' ? 'orders' : 'profile';

  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [profileError, setProfileError] = useState('');
  const [saving, setSaving] = useState(false);

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');

  const setTab = (nextTab) => {
    if (nextTab === 'orders') setSearchParams({ tab: 'orders' }, { replace: true });
    else setSearchParams({}, { replace: true });
  };

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true);
    setOrdersError('');
    try {
      const data = await api('/orders');
      setOrders(data.orders);
    } catch (error) {
      setOrdersError(error.message);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setProfileError('');
    const name = profile.name.trim();
    const phone = profile.phone.replace(/\D/g, '');
    if (name.length < 2) {
      setProfileError('Please enter your full name.');
      return;
    }
    if (phone && !/^[6-9]\d{9}$/.test(phone.slice(-10))) {
      setProfileError('Enter a valid 10-digit mobile number.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ name, phone });
      setProfile({ name, phone });
      notify('Your profile has been updated.');
    } catch (error) {
      setProfileError(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    notify('You have been signed out.', 'info');
    navigate('/');
  };

  return (
    <section className="section account-page">
      <div className="container">
        <div className="page-head">
          <span className="eyebrow">Your space</span>
          <h1>My account</h1>
        </div>

        <div className="account-layout">
          <aside className="account-side">
            <div className="account-card card">
              <span className="account-avatar" aria-hidden="true">
                {initials(user?.name)}
              </span>
              <strong>{user?.name}</strong>
              <small>{user?.email}</small>
              <div className="account-tabs" role="tablist" aria-label="Account sections">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'profile'}
                  className={`account-tab ${tab === 'profile' ? 'active' : ''}`}
                  onClick={() => setTab('profile')}
                >
                  <UserRound size={17} aria-hidden="true" /> Profile
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'orders'}
                  className={`account-tab ${tab === 'orders' ? 'active' : ''}`}
                  onClick={() => setTab('orders')}
                >
                  <Package size={17} aria-hidden="true" /> My orders
                  {orders.length > 0 && <span className="tab-count">{orders.length}</span>}
                </button>
                <Link to="/wishlist" className="account-tab">
                  <ShoppingBag size={17} aria-hidden="true" /> Wishlist
                </Link>
                {user?.role === 'admin' && (
                  <Link to="/admin" className="account-tab">
                    <LayoutDashboard size={17} aria-hidden="true" /> Admin dashboard
                  </Link>
                )}
              </div>
              <button type="button" className="btn btn-outline btn-block account-logout" onClick={handleLogout}>
                <LogOut size={16} aria-hidden="true" /> Sign out
              </button>
            </div>
          </aside>

          <div className="account-main">
            {tab === 'profile' && (
              <div className="card account-panel">
                <div className="panel-head">
                  <div>
                    <h2>Profile details</h2>
                    <p>Keep your contact details up to date so we can reach you about your orders.</p>
                  </div>
                </div>

                {profileError && (
                  <div className="alert alert-error" role="alert">
                    {profileError}
                  </div>
                )}

                <form className="form-stack" onSubmit={saveProfile} noValidate>
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="acc-name">Full name</label>
                      <input
                        id="acc-name"
                        type="text"
                        autoComplete="name"
                        value={profile.name}
                        onChange={(event) => setProfile((previous) => ({ ...previous, name: event.target.value }))}
                        disabled={saving}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="acc-phone">
                        Mobile number <span className="optional">(optional)</span>
                      </label>
                      <input
                        id="acc-phone"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel"
                        placeholder="10-digit mobile number"
                        value={profile.phone}
                        onChange={(event) => setProfile((previous) => ({ ...previous, phone: event.target.value }))}
                        disabled={saving}
                      />
                    </div>
                    <div className="field span-2">
                      <label htmlFor="acc-email">Email address</label>
                      <input id="acc-email" type="email" value={user?.email || ''} disabled readOnly />
                      <p className="field-hint">Your email is used to sign in and cannot be changed here.</p>
                    </div>
                  </div>
                  <div>
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                      {saving ? (
                        <>
                          <span className="spinner" /> Saving…
                        </>
                      ) : (
                        'Save changes'
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {tab === 'orders' && (
              <div className="account-panel">
                <div className="panel-head panel-head-row">
                  <div>
                    <h2>My orders</h2>
                    <p>Track your deliveries and view past orders.</p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={loadOrders}
                    disabled={ordersLoading}
                  >
                    <RefreshCw size={15} className={ordersLoading ? 'spin' : ''} aria-hidden="true" /> Refresh
                  </button>
                </div>

                {ordersLoading ? (
                  <div className="card page-loader inline">
                    <span className="spinner dark" />
                    <p>Loading your orders…</p>
                  </div>
                ) : ordersError ? (
                  <div className="notice">
                    <p>{ordersError}</p>
                    <button type="button" className="btn btn-primary" onClick={loadOrders}>
                      Try again
                    </button>
                  </div>
                ) : orders.length === 0 ? (
                  <div className="empty-state card">
                    <span className="empty-icon">📦</span>
                    <h3>No orders yet</h3>
                    <p>When you place an order, it will appear here with live status updates.</p>
                    <Link to="/shop" className="btn btn-primary">
                      Start shopping <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                ) : (
                  <div className="order-cards">
                    {orders.map((order) => {
                      const count = order.items.reduce((sum, item) => sum + item.qty, 0);
                      const first = order.items[0];
                      return (
                        <article className="order-card card" key={order.id}>
                          <div className="order-card-head">
                            <div className="order-card-id">
                              <small>Order</small>
                              <strong>{order.orderNumber}</strong>
                              <span>{formatDate(order.createdAt)}</span>
                            </div>
                            <div className="order-card-badges">
                              <span className={`status-pill ${orderStatusClass(order.status)}`}>{order.status}</span>
                              <span className={`status-pill ${orderStatusClass(order.paymentStatus)}`}>
                                {paymentLabel(order)}
                              </span>
                            </div>
                          </div>
                          <div className="order-card-body">
                            <div className="order-card-thumbs">
                              {order.items.slice(0, 3).map((item, index) => (
                                <img
                                  key={`${item.productId}-${index}`}
                                  src={item.image}
                                  alt={item.name}
                                  title={item.name}
                                />
                              ))}
                              {order.items.length > 3 && <span className="more-thumbs">+{order.items.length - 3}</span>}
                            </div>
                            <div className="order-card-info">
                              <strong>
                                {first?.name}
                                {order.items.length > 1 ? ` + ${order.items.length - 1} more` : ''}
                              </strong>
                              <small>
                                {count} item{count === 1 ? '' : 's'} · Total {inr(order.total)} ·{' '}
                                {order.deliveryMethod === 'express' ? 'Express delivery' : 'Standard delivery'}
                              </small>
                            </div>
                            <Link to={`/order/${order.id}`} className="btn btn-outline btn-sm">
                              View details <ArrowRight size={15} aria-hidden="true" />
                            </Link>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
