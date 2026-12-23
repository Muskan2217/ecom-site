import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  ClipboardList,
  ExternalLink,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { api } from '../lib/api.js';
import { formatDate, inr, orderStatusClass, paymentLabel } from '../lib/format.js';

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

function ProductFormModal({ product, categories, onClose, onSaved }) {
  const editing = Boolean(product?.id);
  const [form, setForm] = useState({
    name: product?.name || '',
    category: product?.category || categories[0]?.name || '',
    price: product?.price ?? '',
    mrp: product?.mrp ?? '',
    stock: product?.stock ?? '',
    badge: product?.badge || '',
    image: product?.image || `${import.meta.env.BASE_URL}images/products/lamp.jpg`,
    description: product?.description || '',
    highlights: (product?.highlights || []).join('\n'),
    featured: Boolean(product?.featured),
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  const update = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setForm((previous) => ({ ...previous, [key]: value }));
    setError('');
    if (key === 'image') setPreviewFailed(false);
  };

  const submit = async (event) => {
    event.preventDefault();
    const name = form.name.trim();
    const price = Number(form.price);
    const mrp = Number(form.mrp);
    const stock = Number(form.stock);
    const image = form.image.trim();
    const description = form.description.trim();

    if (name.length < 3) return setError('Product name must be at least 3 characters.');
    if (!Number.isFinite(price) || price <= 0) return setError('Selling price must be greater than zero.');
    if (!Number.isFinite(mrp) || mrp < price) return setError('MRP must be equal to or greater than the selling price.');
    if (!Number.isInteger(stock) || stock < 0) return setError('Stock must be a whole number of zero or more.');
    if (!image || !(image.startsWith('/') || image.startsWith('http://') || image.startsWith('https://'))) {
      return setError('Image must be a path starting with / or a full http(s) URL.');
    }
    if (description.length < 10) return setError('Description must be at least 10 characters long.');

    setBusy(true);
    setError('');
    try {
      const payload = {
        name,
        category: form.category,
        price,
        mrp,
        stock,
        badge: form.badge.trim(),
        image,
        description,
        highlights: form.highlights
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        featured: form.featured,
      };
      await api(editing ? `/admin/products/${product.id}` : '/admin/products', {
        method: editing ? 'PUT' : 'POST',
        body: payload,
      });
      await onSaved(editing ? 'Product updated.' : 'Product added to the store.');
    } catch (saveError) {
      setError(saveError.message);
      setBusy(false);
    }
  };

  return (
    <div className="modal-layer" role="presentation">
      <button
        type="button"
        className="modal-backdrop"
        aria-label="Close product form"
        onClick={() => !busy && onClose()}
      />
      <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="product-form-title">
        <div className="pay-head">
          <div>
            <span className="eyebrow">{editing ? 'Edit product' : 'New arrival'}</span>
            <h2 id="product-form-title">{editing ? 'Edit product' : 'Add a product'}</h2>
          </div>
          <button type="button" className="icon-btn" aria-label="Close product form" onClick={onClose} disabled={busy}>
            <X size={20} />
          </button>
        </div>

        <form className="form-stack admin-form" onSubmit={submit} noValidate>
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <div className="form-grid">
            <div className="field span-2">
              <label htmlFor="pf-name">Product name</label>
              <input id="pf-name" type="text" value={form.name} onChange={update('name')} disabled={busy} placeholder="e.g. Solstice Ceramic Mug" />
            </div>
            <div className="field">
              <label htmlFor="pf-category">Category</label>
              <select id="pf-category" value={form.category} onChange={update('category')} disabled={busy}>
                {categories.map((category) => (
                  <option key={category.slug} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="pf-badge">
                Badge <span className="optional">(optional)</span>
              </label>
              <input id="pf-badge" type="text" value={form.badge} onChange={update('badge')} disabled={busy} placeholder="e.g. Bestseller, New" />
            </div>
            <div className="field">
              <label htmlFor="pf-price">Selling price (₹)</label>
              <input id="pf-price" type="number" min="1" step="1" value={form.price} onChange={update('price')} disabled={busy} placeholder="999" />
            </div>
            <div className="field">
              <label htmlFor="pf-mrp">MRP (₹)</label>
              <input id="pf-mrp" type="number" min="1" step="1" value={form.mrp} onChange={update('mrp')} disabled={busy} placeholder="1499" />
            </div>
            <div className="field">
              <label htmlFor="pf-stock">Stock quantity</label>
              <input id="pf-stock" type="number" min="0" step="1" value={form.stock} onChange={update('stock')} disabled={busy} placeholder="20" />
            </div>
            <div className="field">
              <label htmlFor="pf-image">Image path or URL</label>
              <input id="pf-image" type="text" value={form.image} onChange={update('image')} disabled={busy} placeholder="/images/products/lamp.jpg" />
            </div>
            <div className="field span-2">
              <label htmlFor="pf-description">Description</label>
              <textarea id="pf-description" rows="3" value={form.description} onChange={update('description')} disabled={busy} placeholder="Describe what makes this product special…" />
            </div>
            <div className="field span-2">
              <label htmlFor="pf-highlights">
                Highlights <span className="optional">(one per line)</span>
              </label>
              <textarea id="pf-highlights" rows="3" value={form.highlights} onChange={update('highlights')} disabled={busy} placeholder={'Made by hand\nDishwasher safe'} />
            </div>
            <div className="field span-2">
              <label className="checkbox-line">
                <input type="checkbox" checked={form.featured} onChange={update('featured')} disabled={busy} />
                <span>Show this product in the Bestsellers section on the home page</span>
              </label>
            </div>
            {form.image.trim() && !previewFailed && (
              <div className="field span-2">
                <span className="field-label">Image preview</span>
                <img
                  className="admin-image-preview"
                  src={form.image.trim()}
                  alt="Product preview"
                  onError={() => setPreviewFailed(true)}
                />
              </div>
            )}
          </div>

          <div className="admin-form-actions">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? (
                <>
                  <span className="spinner" /> Saving…
                </>
              ) : editing ? (
                'Save changes'
              ) : (
                'Add product'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Admin() {
  const { products, refreshProducts, meta, notify, user } = useStore();

  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [productSearch, setProductSearch] = useState('');
  const [formProduct, setFormProduct] = useState(undefined); // undefined = closed, null = new, object = edit
  const [deletingId, setDeletingId] = useState('');

  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [updatingOrder, setUpdatingOrder] = useState('');

  const loadAdmin = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setLoadError('');
      try {
        const [statsData, ordersData] = await Promise.all([api('/admin/stats'), api('/admin/orders')]);
        setStats(statsData);
        setOrders(ordersData.orders);
      } catch (error) {
        setLoadError(error.message);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  const reloadEverything = useCallback(async () => {
    await loadAdmin(true);
    refreshProducts().catch(() => {});
  }, [loadAdmin, refreshProducts]);

  const filteredProducts = useMemo(() => {
    const text = productSearch.trim().toLowerCase();
    if (!text) return products;
    return products.filter((product) =>
      `${product.name} ${product.category} ${product.id}`.toLowerCase().includes(text),
    );
  }, [products, productSearch]);

  const filteredOrders = useMemo(() => {
    const text = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'All' && order.status !== statusFilter) return false;
      if (!text) return true;
      return `${order.orderNumber} ${order.customerName} ${order.customerEmail} ${order.address?.phone || ''}`
        .toLowerCase()
        .includes(text);
    });
  }, [orders, orderSearch, statusFilter]);

  const openNewProduct = () => setFormProduct(null);
  const openEditProduct = (product) => setFormProduct(product);
  const closeProductForm = () => setFormProduct(undefined);

  const handleProductSaved = async (message) => {
    setFormProduct(undefined);
    await reloadEverything();
    notify(message);
  };

  const deleteProduct = async (product) => {
    if (!window.confirm(`Delete “${product.name}”? This cannot be undone.`)) return;
    setDeletingId(product.id);
    try {
      await api(`/admin/products/${product.id}`, { method: 'DELETE' });
      await reloadEverything();
      notify(`${product.name} was deleted.`);
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setDeletingId('');
    }
  };

  const changeOrderStatus = async (order, status) => {
    if (status === order.status) return;
    if (status === 'Cancelled' && !window.confirm(`Cancel order ${order.orderNumber}? Stock will be returned to the store.`)) {
      return;
    }
    setUpdatingOrder(order.id);
    try {
      await api(`/admin/orders/${order.id}/status`, { method: 'PATCH', body: { status } });
      await reloadEverything();
      notify(`Order ${order.orderNumber} is now ${status}.`);
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setUpdatingOrder('');
    }
  };

  if (loading && !stats) {
    return (
      <section className="section">
        <div className="container page-loader inline">
          <span className="spinner dark" />
          <p>Loading the dashboard…</p>
        </div>
      </section>
    );
  }

  if (!stats) {
    return (
      <section className="section">
        <div className="container narrow">
          <div className="notice">
            <p>{loadError || 'Could not load the dashboard.'}</p>
            <button type="button" className="btn btn-primary" onClick={() => loadAdmin()}>
              Try again
            </button>
          </div>
        </div>
      </section>
    );
  }

  const maxTopRevenue = Math.max(1, ...stats.topProducts.map((item) => item.revenue));
  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'products', label: `Products (${stats.products})`, icon: Package },
    { id: 'orders', label: `Orders (${stats.totalOrders})`, icon: ClipboardList },
  ];

  return (
    <section className="section admin-page">
      <div className="container">
        <div className="admin-head">
          <div>
            <span className="eyebrow">Store manager</span>
            <h1>Admin dashboard</h1>
            <p>Hello {user?.name?.split(' ')[0] || 'there'}, here is how Lumora is doing today.</p>
          </div>
          <button type="button" className="btn btn-outline" onClick={() => loadAdmin()} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'spin' : ''} aria-hidden="true" /> Refresh
          </button>
        </div>

        {loadError && (
          <div className="alert alert-error" role="alert">
            {loadError}
          </div>
        )}

        <div className="admin-tabs" role="tablist" aria-label="Dashboard sections">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`admin-tab ${tab === id ? 'active' : ''}`}
              onClick={() => setTab(id)}
            >
              <Icon size={17} aria-hidden="true" /> {label}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <>
            <div className="stat-grid">
              <div className="stat-card card">
                <span className="stat-icon"><Wallet size={20} aria-hidden="true" /></span>
                <small>Total revenue</small>
                <strong>{inr(stats.revenue)}</strong>
                <p>From {stats.paidOrders} paid or COD order{stats.paidOrders === 1 ? '' : 's'}</p>
              </div>
              <div className="stat-card card">
                <span className="stat-icon"><ClipboardList size={20} aria-hidden="true" /></span>
                <small>Total orders</small>
                <strong>{stats.totalOrders}</strong>
                <p>{stats.totalOrders - stats.paidOrders} awaiting payment or cancelled</p>
              </div>
              <div className="stat-card card">
                <span className="stat-icon"><Package size={20} aria-hidden="true" /></span>
                <small>Products live</small>
                <strong>{stats.products}</strong>
                <p>{stats.lowStock.length} need stock attention</p>
              </div>
              <div className="stat-card card">
                <span className="stat-icon"><Users size={20} aria-hidden="true" /></span>
                <small>Customers</small>
                <strong>{stats.customers}</strong>
                <p>{stats.subscribers} newsletter subscriber{stats.subscribers === 1 ? '' : 's'}</p>
              </div>
            </div>

            <div className="admin-grid">
              <div className="card admin-panel">
                <div className="panel-head">
                  <div>
                    <h2>Top products</h2>
                    <p>By revenue from paid and COD orders.</p>
                  </div>
                </div>
                {stats.topProducts.length === 0 ? (
                  <p className="muted-text">No sales yet. Top sellers will appear here after the first paid order.</p>
                ) : (
                  <ul className="top-products">
                    {stats.topProducts.map((item, index) => (
                      <li key={item.productId}>
                        <span className="rank">{index + 1}</span>
                        <div className="top-product-info">
                          <div>
                            <strong>{item.name}</strong>
                            <small>{item.qty} sold</small>
                          </div>
                          <div className="bar-track">
                            <span style={{ width: `${Math.max(6, (item.revenue / maxTopRevenue) * 100)}%` }} />
                          </div>
                        </div>
                        <strong className="top-product-revenue">{inr(item.revenue)}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="card admin-panel">
                <div className="panel-head">
                  <div>
                    <h2>
                      <AlertTriangle size={18} aria-hidden="true" /> Low stock
                    </h2>
                    <p>Products with 10 units or fewer left.</p>
                  </div>
                </div>
                {stats.lowStock.length === 0 ? (
                  <p className="muted-text">Every product has healthy stock. Nice work!</p>
                ) : (
                  <ul className="low-stock-list">
                    {stats.lowStock.map((product) => (
                      <li key={product.id}>
                        <img src={product.image} alt="" />
                        <div>
                          <strong>{product.name}</strong>
                          <small>{product.category}</small>
                        </div>
                        <span className={`stock-pill ${product.stock <= 0 ? 'out' : 'low'}`}>
                          {product.stock <= 0 ? 'Out of stock' : `${product.stock} left`}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="card admin-panel">
              <div className="panel-head panel-head-row">
                <div>
                  <h2>Recent orders</h2>
                  <p>The latest orders across the store.</p>
                </div>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setTab('orders')}>
                  View all orders
                </button>
              </div>
              {stats.recentOrders.length === 0 ? (
                <p className="muted-text">No orders yet. They will show up here as soon as a customer checks out.</p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Customer</th>
                        <th>Total</th>
                        <th>Payment</th>
                        <th>Status</th>
                        <th aria-label="View" />
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recentOrders.map((order) => (
                        <tr key={order.id}>
                          <td>
                            <strong>{order.orderNumber}</strong>
                            <small className="block muted">{formatDate(order.createdAt)}</small>
                          </td>
                          <td>
                            {order.customerName}
                            <small className="block muted">{order.customerEmail || order.address?.phone}</small>
                          </td>
                          <td>
                            <strong>{inr(order.total)}</strong>
                          </td>
                          <td>
                            <span className={`status-pill ${orderStatusClass(order.paymentStatus)}`}>
                              {paymentLabel(order)}
                            </span>
                          </td>
                          <td>
                            <span className={`status-pill ${orderStatusClass(order.status)}`}>{order.status}</span>
                          </td>
                          <td className="align-right">
                            <Link to={`/order/${order.id}`} className="link-btn" aria-label={`View order ${order.orderNumber}`}>
                              View <ExternalLink size={13} aria-hidden="true" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'products' && (
          <div className="card admin-panel">
            <div className="panel-head panel-head-row">
              <div>
                <h2>Products</h2>
                <p>Add new arrivals, update prices and manage stock.</p>
              </div>
              <button type="button" className="btn btn-primary" onClick={openNewProduct}>
                <Plus size={17} aria-hidden="true" /> Add product
              </button>
            </div>

            <div className="admin-toolbar">
              <div className="input-icon-wrap">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  value={productSearch}
                  onChange={(event) => setProductSearch(event.target.value)}
                  placeholder="Search products by name, category or ID…"
                  aria-label="Search products"
                />
              </div>
              <p className="result-count">
                {filteredProducts.length} of {products.length} products
              </p>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="empty-state compact">
                <h3>No products match “{productSearch}”</h3>
                <p>Try another search or add a new product.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Featured</th>
                      <th className="align-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((product) => (
                      <tr key={product.id}>
                        <td>
                          <div className="table-product">
                            <img src={product.image} alt="" />
                            <div>
                              <strong>{product.name}</strong>
                              <small className="block muted">
                                {product.category} · {product.id}
                              </small>
                            </div>
                          </div>
                        </td>
                        <td>
                          <strong>{inr(product.price)}</strong>
                          <small className="block muted">
                            <s>{inr(product.mrp)}</s>
                          </small>
                        </td>
                        <td>
                          <span className={`stock-pill ${product.stock <= 0 ? 'out' : product.stock <= 10 ? 'low' : 'ok'}`}>
                            {product.stock <= 0 ? 'Out of stock' : `${product.stock} in stock`}
                          </span>
                        </td>
                        <td>{product.featured ? 'Yes' : 'No'}</td>
                        <td className="align-right">
                          <div className="table-actions">
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => openEditProduct(product)}
                            >
                              <Pencil size={14} aria-hidden="true" /> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-ghost btn-sm"
                              onClick={() => deleteProduct(product)}
                              disabled={deletingId === product.id}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                              {deletingId === product.id ? 'Deleting…' : 'Delete'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'orders' && (
          <div className="card admin-panel">
            <div className="panel-head panel-head-row">
              <div>
                <h2>Orders</h2>
                <p>Update delivery status as orders move through the store.</p>
              </div>
            </div>

            <div className="admin-toolbar">
              <div className="input-icon-wrap">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(event) => setOrderSearch(event.target.value)}
                  placeholder="Search by order number, customer, email or phone…"
                  aria-label="Search orders"
                />
              </div>
              <select
                className="sort-select"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Filter orders by status"
              >
                <option value="All">All statuses</option>
                {ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="empty-state compact">
                <h3>{orders.length === 0 ? 'No orders yet' : 'No orders match these filters'}</h3>
                <p>
                  {orders.length === 0
                    ? 'New orders will appear here as soon as customers check out.'
                    : 'Try a different search word or status.'}
                </p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Items</th>
                      <th>Total</th>
                      <th>Payment</th>
                      <th>Order status</th>
                      <th className="align-right">View</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => {
                      const count = order.items.reduce((sum, item) => sum + item.qty, 0);
                      return (
                        <tr key={order.id}>
                          <td>
                            <strong>{order.orderNumber}</strong>
                            <small className="block muted">{formatDate(order.createdAt)}</small>
                          </td>
                          <td>
                            {order.customerName}
                            <small className="block muted">{order.customerEmail || '—'}</small>
                            <small className="block muted">{order.address?.phone}</small>
                          </td>
                          <td>
                            {count} item{count === 1 ? '' : 's'}
                            <small className="block muted">
                              {order.items[0]?.name}
                              {order.items.length > 1 ? ` +${order.items.length - 1}` : ''}
                            </small>
                          </td>
                          <td>
                            <strong>{inr(order.total)}</strong>
                            <small className="block muted">
                              {order.deliveryMethod === 'express' ? 'Express' : 'Standard'}
                            </small>
                          </td>
                          <td>
                            <span className={`status-pill ${orderStatusClass(order.paymentStatus)}`}>
                              {paymentLabel(order)}
                            </span>
                          </td>
                          <td>
                            <select
                              className="status-select"
                              value={order.status}
                              onChange={(event) => changeOrderStatus(order, event.target.value)}
                              disabled={updatingOrder === order.id}
                              aria-label={`Order status for ${order.orderNumber}`}
                            >
                              {ORDER_STATUSES.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="align-right">
                            <Link to={`/order/${order.id}`} className="link-btn">
                              Details <ExternalLink size={13} aria-hidden="true" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {formProduct !== undefined && (
        <ProductFormModal
          product={formProduct}
          categories={meta.categories}
          onClose={closeProductForm}
          onSaved={handleProductSaved}
        />
      )}
    </section>
  );
}
