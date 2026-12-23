import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { readDb, writeDb } from './db.js';
import { categories, coupons } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'lumora-local-development-secret';
const FREE_SHIPPING_THRESHOLD = 999;
const EXPRESS_SHIPPING = 149;
const STANDARD_SHIPPING = 79;
const ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

const razorpayKeys = () => ({
  keyId: process.env.RAZORPAY_KEY_ID || '',
  keySecret: process.env.RAZORPAY_KEY_SECRET || '',
});
const isRazorpayConfigured = () => {
  const { keyId, keySecret } = razorpayKeys();
  return Boolean(keyId && keySecret);
};

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

const asyncRoute = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, phone: user.phone || '', role: user.role };
}

function makeToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
}

function authRequired(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) throw httpError(401, 'Please log in to continue.');
    const payload = jwt.verify(token, JWT_SECRET);
    const db = readDb();
    const user = db.users.find((entry) => entry.id === payload.id);
    if (!user) throw httpError(401, 'Your session is no longer valid. Please log in again.');
    req.db = db;
    req.user = user;
    next();
  } catch (error) {
    next(error.status ? error : httpError(401, 'Please log in to continue.'));
  }
}

function adminRequired(req, res, next) {
  authRequired(req, res, (error) => {
    if (error) return next(error);
    if (req.user.role !== 'admin') return next(httpError(403, 'Admin access is required.'));
    next();
  });
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

function validPhone(phone) {
  return /^[6-9]\d{9}$/.test(String(phone || '').replace(/\D/g, '').slice(-10));
}

function makeOrderNumber(db) {
  let number;
  do {
    const stamp = Date.now().toString(36).toUpperCase().slice(-6);
    const random = Math.floor(1000 + Math.random() * 9000);
    number = `LUM-${stamp}-${random}`;
  } while (db.orders.some((order) => order.orderNumber === number));
  return number;
}

function validateAddress(address) {
  const value = address || {};
  const clean = {
    fullName: String(value.fullName || '').trim(),
    phone: String(value.phone || '').replace(/\D/g, '').slice(-10),
    line1: String(value.line1 || '').trim(),
    line2: String(value.line2 || '').trim(),
    city: String(value.city || '').trim(),
    state: String(value.state || '').trim(),
    pincode: String(value.pincode || '').trim(),
    type: value.type === 'Work' ? 'Work' : 'Home',
  };
  if (clean.fullName.length < 2) throw httpError(400, 'Please enter the full name for delivery.');
  if (!/^[6-9]\d{9}$/.test(clean.phone)) throw httpError(400, 'Please enter a valid 10-digit mobile number.');
  if (clean.line1.length < 5) throw httpError(400, 'Please enter a complete street address.');
  if (clean.city.length < 2) throw httpError(400, 'Please enter your city.');
  if (clean.state.length < 2) throw httpError(400, 'Please select your state.');
  if (!/^\d{6}$/.test(clean.pincode)) throw httpError(400, 'Please enter a valid 6-digit PIN code.');
  return clean;
}

function calculateTotals(db, rawItems, rawCoupon, rawDelivery) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) throw httpError(400, 'Your bag is empty.');
  const merged = new Map();
  for (const item of rawItems) {
    const productId = String(item.productId || '');
    const qty = Number(item.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) throw httpError(400, 'Each product quantity must be between 1 and 10.');
    merged.set(productId, (merged.get(productId) || 0) + qty);
  }

  const lineItems = [];
  let subtotal = 0;
  for (const [productId, qty] of merged.entries()) {
    const product = db.products.find((entry) => entry.id === productId);
    if (!product) throw httpError(400, 'One of the products in your bag is no longer available.');
    if (qty > 10) throw httpError(400, 'You can buy up to 10 units of a product.');
    if (product.stock < qty) {
      throw httpError(400, product.stock === 0 ? `${product.name} is out of stock.` : `Only ${product.stock} left of ${product.name}.`);
    }
    subtotal += product.price * qty;
    lineItems.push({ productId, name: product.name, image: product.image, category: product.category, price: product.price, qty });
  }

  let discount = 0;
  let couponCode = null;
  const requestedCoupon = String(rawCoupon || '').trim().toUpperCase();
  if (requestedCoupon) {
    const coupon = coupons[requestedCoupon];
    if (!coupon) throw httpError(400, 'That coupon code is not valid.');
    if (subtotal < coupon.minOrder) {
      const remaining = coupon.minOrder - subtotal;
      throw httpError(400, `Add ₹${remaining.toLocaleString('en-IN')} more to use ${coupon.code}.`);
    }
    discount = Math.min(Math.round((subtotal * coupon.percent) / 100), coupon.maxDiscount);
    couponCode = coupon.code;
  }

  const deliveryMethod = rawDelivery === 'express' ? 'express' : 'standard';
  const afterDiscount = subtotal - discount;
  const shipping =
    deliveryMethod === 'express' ? EXPRESS_SHIPPING : afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING;
  const total = Math.max(0, afterDiscount + shipping);

  return { items: lineItems, subtotal, discount, shipping, total, couponCode, deliveryMethod };
}

function decrementStock(db, order) {
  for (const item of order.items) {
    const product = db.products.find((entry) => entry.id === item.productId);
    if (product) product.stock = Math.max(0, product.stock - item.qty);
  }
}

function restockItems(db, order) {
  for (const item of order.items) {
    const product = db.products.find((entry) => entry.id === item.productId);
    if (product) product.stock += item.qty;
  }
}

function markOrderPaid(db, order, { paymentId, gateway, demoMethod }) {
  if (order.paymentStatus === 'paid') return order;
  if (order.paymentStatus === 'cancelled') throw httpError(409, 'This order was cancelled.');
  decrementStock(db, order);
  order.paymentStatus = 'paid';
  order.paymentMethod = gateway;
  if (paymentId) order.razorpayPaymentId = paymentId;
  if (demoMethod) order.demoMethod = demoMethod;
  order.status = 'Confirmed';
  order.updatedAt = new Date().toISOString();
  order.timeline.push({ status: 'Payment received', at: order.updatedAt });
  order.timeline.push({ status: 'Order confirmed', at: order.updatedAt });
  return order;
}

function adminOrderView(db, order) {
  const customer = db.users.find((user) => user.id === order.userId);
  return { ...order, customerName: customer?.name || order.address?.fullName || 'Guest', customerEmail: customer?.email || '' };
}

// ---------- Razorpay webhook (needs the raw request body) ----------
app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' }),
  asyncRoute(async (req, res) => {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
    if (!secret) throw httpError(400, 'Webhook secret is not configured.');
    const signature = String(req.headers['x-razorpay-signature'] || '');
    const expected = crypto.createHmac('sha256', secret).update(req.body).digest('hex');
    const valid =
      signature.length === expected.length && crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
    if (!valid) throw httpError(400, 'Invalid webhook signature.');

    const event = JSON.parse(req.body.toString('utf8'));
    if (event.event === 'payment.captured') {
      const payment = event.payload?.payment?.entity || {};
      const db = readDb();
      const order =
        db.orders.find((entry) => entry.razorpayOrderId === payment.order_id) ||
        db.orders.find((entry) => entry.id === payment.notes?.orderId);
      if (order && order.paymentStatus !== 'paid' && order.paymentStatus !== 'cancelled') {
        markOrderPaid(db, order, { paymentId: payment.id, gateway: 'razorpay' });
        writeDb(db);
      }
    }
    res.json({ received: true });
  }),
);

app.use(express.json({ limit: '1mb' }));

// ---------- Public storefront ----------
app.get('/api/health', (req, res) => {
  res.json({ ok: true, payments: isRazorpayConfigured() ? 'razorpay' : 'demo' });
});

app.get('/api/meta', (req, res) => {
  const configured = isRazorpayConfigured();
  res.json({
    categories,
    coupons: Object.values(coupons),
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    expressShipping: EXPRESS_SHIPPING,
    payments: { provider: configured ? 'razorpay' : 'demo', configured },
  });
});

app.get('/api/products', (req, res) => {
  res.json({ products: readDb().products });
});

app.post(
  '/api/newsletter',
  asyncRoute(async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!validEmail(email)) throw httpError(400, 'Please enter a valid email address.');
    const db = readDb();
    if (db.subscribers.some((entry) => entry.email === email)) {
      return res.json({ message: 'You are already on the list. See you in your inbox!' });
    }
    db.subscribers.push({ email, createdAt: new Date().toISOString() });
    writeDb(db);
    res.status(201).json({ message: 'You are in! Your first letter arrives soon.' });
  }),
);

app.post('/api/coupons/validate', (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const subtotal = Number(req.body?.subtotal) || 0;
  const coupon = coupons[code];
  if (!coupon) throw httpError(400, 'That coupon code is not valid.');
  if (subtotal < coupon.minOrder) {
    const remaining = coupon.minOrder - subtotal;
    throw httpError(400, `Add ₹${remaining.toLocaleString('en-IN')} more to unlock ${coupon.code}.`);
  }
  res.json({ code: coupon.code, discount: Math.min(Math.round((subtotal * coupon.percent) / 100), coupon.maxDiscount), label: coupon.label });
});

// ---------- Authentication ----------
app.post(
  '/api/auth/register',
  asyncRoute(async (req, res) => {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const phone = String(req.body?.phone || '').replace(/\D/g, '').slice(-10);
    const password = String(req.body?.password || '');
    if (name.length < 2) throw httpError(400, 'Please enter your full name.');
    if (!validEmail(email)) throw httpError(400, 'Please enter a valid email address.');
    if (phone && !/^[6-9]\d{9}$/.test(phone)) throw httpError(400, 'Please enter a valid 10-digit mobile number.');
    if (password.length < 6) throw httpError(400, 'Password must be at least 6 characters long.');

    const db = readDb();
    if (db.users.some((user) => user.email === email)) {
      throw httpError(409, 'An account with this email already exists. Please log in.');
    }
    const user = {
      id: `u_${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      phone,
      passwordHash: await bcrypt.hash(password, 10),
      role: 'customer',
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    writeDb(db);
    res.status(201).json({ token: makeToken(user), user: publicUser(user) });
  }),
);

app.post(
  '/api/auth/login',
  asyncRoute(async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const db = readDb();
    const user = db.users.find((entry) => entry.email === email);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw httpError(401, 'Incorrect email or password. Please try again.');
    }
    res.json({ token: makeToken(user), user: publicUser(user) });
  }),
);

app.get('/api/auth/me', authRequired, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

app.put(
  '/api/auth/profile',
  authRequired,
  asyncRoute(async (req, res) => {
    const name = String(req.body?.name || '').trim();
    const phone = String(req.body?.phone || '').replace(/\D/g, '').slice(-10);
    if (name.length < 2) throw httpError(400, 'Please enter your full name.');
    if (phone && !/^[6-9]\d{9}$/.test(phone)) throw httpError(400, 'Please enter a valid 10-digit mobile number.');
    req.user.name = name;
    req.user.phone = phone;
    writeDb(req.db);
    res.json({ user: publicUser(req.user) });
  }),
);

// ---------- Orders & payments ----------
app.post(
  '/api/checkout',
  authRequired,
  asyncRoute(async (req, res) => {
    const { amount: _ignoredAmount, ...body } = req.body || {};
    const totals = calculateTotals(req.db, body.items, body.couponCode, body.deliveryMethod);
    const address = validateAddress(body.address);
    const paymentChoice = body.paymentMethod === 'cod' ? 'cod' : 'online';
    const now = new Date().toISOString();
    const order = {
      id: `ord_${crypto.randomUUID().slice(0, 10)}`,
      orderNumber: makeOrderNumber(req.db),
      userId: req.user.id,
      items: totals.items,
      subtotal: totals.subtotal,
      discount: totals.discount,
      shipping: totals.shipping,
      total: totals.total,
      couponCode: totals.couponCode,
      deliveryMethod: totals.deliveryMethod,
      address,
      paymentMethod: paymentChoice === 'cod' ? 'cod' : isRazorpayConfigured() ? 'razorpay' : 'demo',
      paymentStatus: 'pending',
      status: 'Pending',
      razorpayOrderId: null,
      razorpayPaymentId: null,
      createdAt: now,
      updatedAt: now,
      timeline: [{ status: 'Order initiated', at: now }],
    };

    if (paymentChoice === 'cod') {
      order.status = 'Confirmed';
      order.paymentStatus = 'cod';
      order.timeline.push({ status: 'Order placed — cash on delivery', at: now });
      order.timeline.push({ status: 'Order confirmed', at: now });
      decrementStock(req.db, order);
      req.db.orders.push(order);
      writeDb(req.db);
      return res.status(201).json({ mode: 'cod', orderId: order.id, orderNumber: order.orderNumber, total: order.total });
    }

    if (!isRazorpayConfigured()) {
      req.db.orders.push(order);
      writeDb(req.db);
      return res.status(201).json({
        mode: 'demo',
        orderId: order.id,
        orderNumber: order.orderNumber,
        total: order.total,
        paymentMethod: 'demo',
      });
    }

    const { keyId, keySecret } = razorpayKeys();
    let gatewayOrder;
    try {
      const response = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round(order.total * 100),
          currency: 'INR',
          receipt: order.orderNumber,
          notes: { orderId: order.id, customerEmail: req.user.email },
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        console.error('Razorpay order error:', payload);
        throw new Error(payload?.error?.description || 'Razorpay order creation failed');
      }
      gatewayOrder = payload;
    } catch (error) {
      console.error('Razorpay order creation failed:', error.message);
      throw httpError(502, 'Could not start the payment gateway. Please try again in a moment.');
    }

    order.razorpayOrderId = gatewayOrder.id;
    req.db.orders.push(order);
    writeDb(req.db);
    res.status(201).json({
      mode: 'razorpay',
      orderId: order.id,
      orderNumber: order.orderNumber,
      razorpayOrderId: gatewayOrder.id,
      keyId,
      amount: Math.round(order.total * 100),
      currency: 'INR',
      total: order.total,
      prefill: { name: req.user.name, email: req.user.email, contact: address.phone },
    });
  }),
);

app.post(
  '/api/payments/verify',
  authRequired,
  asyncRoute(async (req, res) => {
    if (!isRazorpayConfigured()) throw httpError(400, 'Razorpay is not configured.');
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    const order = req.db.orders.find((entry) => entry.id === orderId && entry.userId === req.user.id);
    if (!order) throw httpError(404, 'Order not found.');
    if (order.paymentStatus === 'paid') return res.json({ order });
    if (!order.razorpayOrderId || order.razorpayOrderId !== razorpay_order_id) {
      throw httpError(400, 'Payment does not match this order.');
    }
    const { keySecret } = razorpayKeys();
    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');
    const received = String(razorpay_signature || '');
    if (received.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(received), Buffer.from(expected))) {
      throw httpError(400, 'Payment verification failed. If money was deducted, it will be refunded automatically.');
    }
    markOrderPaid(req.db, order, { paymentId: razorpay_payment_id, gateway: 'razorpay' });
    writeDb(req.db);
    res.json({ order });
  }),
);

app.post(
  '/api/payments/demo',
  authRequired,
  asyncRoute(async (req, res) => {
    if (isRazorpayConfigured()) throw httpError(400, 'Demo payments are disabled when Razorpay is configured.');
    const { orderId, method } = req.body || {};
    if (!['upi', 'card', 'netbanking'].includes(method)) throw httpError(400, 'Please choose a payment method.');
    const order = req.db.orders.find((entry) => entry.id === orderId && entry.userId === req.user.id);
    if (!order) throw httpError(404, 'Order not found.');
    if (order.paymentStatus === 'paid') return res.json({ order });
    if (order.paymentMethod !== 'demo' || order.paymentStatus !== 'pending') {
      throw httpError(409, 'This order cannot be paid in demo mode.');
    }
    markOrderPaid(req.db, order, { gateway: 'demo', demoMethod: method });
    order.razorpayPaymentId = `pay_demo_${crypto.randomBytes(6).toString('hex')}`;
    writeDb(req.db);
    res.json({ order });
  }),
);

app.get(
  '/api/orders',
  authRequired,
  (req, res) => {
    const orders = req.db.orders.filter((order) => order.userId === req.user.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ orders });
  },
);

app.get(
  '/api/orders/:id',
  authRequired,
  (req, res) => {
    const order = req.db.orders.find((entry) => entry.id === req.params.id);
    if (!order) throw httpError(404, 'Order not found.');
    if (order.userId !== req.user.id && req.user.role !== 'admin') throw httpError(403, 'You cannot view this order.');
    res.json({ order: adminOrderView(req.db, order) });
  },
);

// ---------- Admin ----------
app.get('/api/admin/stats', adminRequired, (req, res) => {
  const db = req.db;
  const activeOrders = db.orders.filter((order) => order.status !== 'Cancelled');
  const paidOrders = activeOrders.filter((order) => ['paid', 'cod'].includes(order.paymentStatus));
  const revenue = paidOrders.reduce((sum, order) => sum + order.total, 0);
  const productSales = new Map();
  for (const order of paidOrders) {
    for (const item of order.items) {
      const current = productSales.get(item.productId) || { productId: item.productId, name: item.name, qty: 0, revenue: 0 };
      current.qty += item.qty;
      current.revenue += item.price * item.qty;
      productSales.set(item.productId, current);
    }
  }
  const recentOrders = [...db.orders]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 6)
    .map((order) => adminOrderView(db, order));
  res.json({
    revenue,
    totalOrders: db.orders.length,
    paidOrders: paidOrders.length,
    products: db.products.length,
    customers: db.users.filter((user) => user.role === 'customer').length,
    subscribers: db.subscribers.length,
    lowStock: db.products.filter((product) => product.stock <= 10).sort((a, b) => a.stock - b.stock),
    topProducts: [...productSales.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
    recentOrders,
  });
});

app.get('/api/admin/orders', adminRequired, (req, res) => {
  const orders = [...req.db.orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map((order) => adminOrderView(req.db, order));
  res.json({ orders });
});

app.patch(
  '/api/admin/orders/:id/status',
  adminRequired,
  asyncRoute(async (req, res) => {
    const status = String(req.body?.status || '');
    if (!ORDER_STATUSES.includes(status)) throw httpError(400, 'Invalid order status.');
    const order = req.db.orders.find((entry) => entry.id === req.params.id);
    if (!order) throw httpError(404, 'Order not found.');
    if (order.status === status) return res.json({ order: adminOrderView(req.db, order) });

    const now = new Date().toISOString();
    if (status === 'Cancelled' && order.status !== 'Cancelled') {
      const stockWasTaken = ['paid', 'cod'].includes(order.paymentStatus);
      if (stockWasTaken) {
        restockItems(req.db, order);
        order.paymentStatus = order.paymentStatus === 'paid' ? 'refund_pending' : 'cancelled';
      } else {
        order.paymentStatus = 'cancelled';
      }
    }
    order.status = status;
    order.updatedAt = now;
    order.timeline.push({ status: status === 'Cancelled' ? 'Order cancelled' : `Order ${status.toLowerCase()}`, at: now });
    writeDb(req.db);
    res.json({ order: adminOrderView(req.db, order) });
  }),
);

function validateProduct(body) {
  const name = String(body?.name || '').trim();
  const category = String(body?.category || '').trim();
  const price = Number(body?.price);
  const mrp = Number(body?.mrp);
  const stock = Number(body?.stock);
  const image = String(body?.image || '').trim();
  const description = String(body?.description || '').trim();
  const badge = String(body?.badge || '').trim();
  const highlights = Array.isArray(body?.highlights)
    ? body.highlights.map((entry) => String(entry).trim()).filter(Boolean)
    : [];
  if (name.length < 3) throw httpError(400, 'Product name must be at least 3 characters.');
  if (!categories.some((entry) => entry.name === category)) throw httpError(400, 'Please choose a valid category.');
  if (!Number.isFinite(price) || price <= 0) throw httpError(400, 'Price must be greater than zero.');
  if (!Number.isFinite(mrp) || mrp < price) throw httpError(400, 'MRP must be equal to or greater than the selling price.');
  if (!Number.isInteger(stock) || stock < 0) throw httpError(400, 'Stock must be a whole number of zero or more.');
  if (!image || !(image.startsWith('/') || image.startsWith('http://') || image.startsWith('https://'))) {
    throw httpError(400, 'Please provide a product image path or URL.');
  }
  if (description.length < 10) throw httpError(400, 'Description must be at least 10 characters.');
  return {
    name,
    category,
    price: Math.round(price),
    mrp: Math.round(mrp),
    stock,
    image,
    description,
    badge,
    highlights: highlights.slice(0, 8),
    featured: Boolean(body?.featured),
  };
}

app.post(
  '/api/admin/products',
  adminRequired,
  asyncRoute(async (req, res) => {
    const product = validateProduct(req.body);
    const created = {
      id: `p_${Date.now().toString(36)}`,
      ...product,
      rating: 4.5,
      reviews: 0,
      createdAt: new Date().toISOString(),
    };
    req.db.products.unshift(created);
    writeDb(req.db);
    res.status(201).json({ product: created });
  }),
);

app.put(
  '/api/admin/products/:id',
  adminRequired,
  asyncRoute(async (req, res) => {
    const product = req.db.products.find((entry) => entry.id === req.params.id);
    if (!product) throw httpError(404, 'Product not found.');
    Object.assign(product, validateProduct(req.body));
    writeDb(req.db);
    res.json({ product });
  }),
);

app.delete(
  '/api/admin/products/:id',
  adminRequired,
  asyncRoute(async (req, res) => {
    const index = req.db.products.findIndex((entry) => entry.id === req.params.id);
    if (index === -1) throw httpError(404, 'Product not found.');
    const [removed] = req.db.products.splice(index, 1);
    writeDb(req.db);
    res.json({ removed: removed.id });
  }),
);

// ---------- Static frontend ----------
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on our side. Please try again.' : error.message });
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Lumora API running on http://127.0.0.1:${PORT}`);
  console.log(`Payments mode: ${isRazorpayConfigured() ? 'Razorpay' : 'Demo (add Razorpay keys in .env for real checkout)'}`);
});
