export function inr(value) {
  return `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;
}

export function discountPercent(product) {
  if (!product?.mrp || product.mrp <= product.price) return 0;
  return Math.round(((product.mrp - product.price) / product.mrp) * 100);
}

export function formatDate(value, style = 'short') {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  if (style === 'long') {
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  if (style === 'day') {
    return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  }
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function deliveryDate(fromDate, addDays) {
  const date = fromDate ? new Date(fromDate) : new Date();
  date.setDate(date.getDate() + addDays);
  return formatDate(date, 'day');
}

export function shippingFor(afterDiscount, method, threshold = 999, expressCharge = 149, standardCharge = 79) {
  if (method === 'express') return expressCharge;
  return afterDiscount >= threshold ? 0 : standardCharge;
}

export function orderStatusClass(status = '') {
  return `status-${String(status).toLowerCase().replace(/[^a-z]+/g, '-')}`;
}

export function paymentLabel(order) {
  if (!order) return '';
  if (order.paymentMethod === 'cod') return 'Cash on Delivery';
  if (order.paymentStatus === 'paid') {
    return order.paymentMethod === 'demo' ? 'Paid online (Demo)' : 'Paid online';
  }
  if (order.paymentStatus === 'pending') return 'Payment pending';
  if (order.paymentStatus === 'refund_pending') return 'Refund pending';
  if (order.paymentStatus === 'cancelled') return 'Not charged';
  return 'Payment failed';
}

export function initials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}
