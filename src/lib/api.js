import rawDb from '../../data/db.json';

const BASE = import.meta.env.BASE_URL || '/';

function normalizeImage(img) {
  if (!img) return `${BASE}images/products/backpack.jpg`;
  if (/^(https?:|data:|blob:)/i.test(img)) return img;
  return `${BASE}${String(img).replace(/^\/+/, '')}`;
}

function getFallbackData(path) {
  const cleanPath = path.split('?')[0];
  const products = (rawDb.products || []).map((item) => ({
    ...item,
    image: normalizeImage(item.image),
  }));

  if (cleanPath === '/products') {
    return { products, total: products.length };
  }

  if (cleanPath.startsWith('/products/')) {
    const idOrSlug = cleanPath.replace('/products/', '');
    const product =
      products.find((p) => String(p.id) === idOrSlug || p.slug === idOrSlug) || null;
    return { product };
  }

 if (cleanPath === '/meta') {
    const names = [...new Set(products.map((p) => p.category).filter(Boolean))];
    const categories = names.map((name) => ({
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      image:
        products.find((p) => p.category === name)?.image ||
        `${BASE}images/products/backpack.jpg`,
    }));

    return {
      ...(rawDb.meta || {}),
      categories,
      currencies: rawDb.meta?.currencies || ['INR', 'USD', 'GBP', 'AED'],
    };
  }

  return { products, meta: rawDb.meta || {} };
}

export async function api(path, options = {}) {
  const token = localStorage.getItem('lumora_token');
  const headers = { ...(options.headers || {}) };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const method = (options.method || 'GET').toUpperCase();

  try {
    const response = await fetch(`/api${path}`, {
      ...options,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      if (method === 'GET' && (path.startsWith('/products') || path.startsWith('/meta'))) {
        return getFallbackData(path);
      }
      const error = new Error(data?.error || 'Something went wrong. Please try again.');
      error.status = response.status;
      error.data = data;
      throw error;
    }
    return data;
  } catch (err) {
    if (method === 'GET' && (path.startsWith('/products') || path.startsWith('/meta'))) {
      return getFallbackData(path);
    }
    const networkError = new Error('Could not reach the store server. Please check that it is running.');
    networkError.status = 0;
    throw networkError;
  }
}
