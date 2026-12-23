import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { discountPercent } from '../lib/format.js';
import ProductCard from '../components/ProductCard.jsx';

const PAGE_SIZE = 8;

const PRICE_RANGES = [
  { id: 'under-1000', label: 'Under ₹1,000', test: (price) => price < 1000 },
  { id: '1000-2500', label: '₹1,000 – ₹2,500', test: (price) => price >= 1000 && price <= 2500 },
  { id: '2500-5000', label: '₹2,500 – ₹5,000', test: (price) => price > 2500 && price <= 5000 },
  { id: 'above-5000', label: 'Above ₹5,000', test: (price) => price > 5000 },
];

const RATING_OPTIONS = [
  { id: '4', label: '4.0★ & above' },
  { id: '4.5', label: '4.5★ & above' },
];

const SORT_OPTIONS = [
  { id: 'featured', label: 'Featured' },
  { id: 'price-low', label: 'Price: low to high' },
  { id: 'price-high', label: 'Price: high to low' },
  { id: 'rating', label: 'Customer rating' },
  { id: 'discount', label: 'Biggest discount' },
  { id: 'newest', label: 'Newest first' },
];

function FilterControls({ category, price, rating, dealOnly, meta, products, onChange, onClear, activeCount }) {
  const categoryCount = (name) => products.filter((product) => product.category === name).length;

  return (
    <div className="filters-inner">
      <div className="filters-head">
        <h3>Filters</h3>
        {activeCount > 0 && (
          <button type="button" className="link-btn" onClick={onClear}>
            Clear all
          </button>
        )}
      </div>

      <div className="filter-group">
        <p className="filter-title">Category</p>
        <div className="filter-list">
          <button
            type="button"
            className={`filter-option ${category === 'All' ? 'active' : ''}`}
            aria-pressed={category === 'All'}
            onClick={() => onChange('category', 'All')}
          >
            <span>All products</span>
            <small>{products.length}</small>
          </button>
          {meta.categories.map((entry) => (
            <button
              key={entry.slug}
              type="button"
              className={`filter-option ${category === entry.name ? 'active' : ''}`}
              aria-pressed={category === entry.name}
              onClick={() => onChange('category', entry.name)}
            >
              <span>{entry.name}</span>
              <small>{categoryCount(entry.name)}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <p className="filter-title">Price</p>
        <div className="filter-list">
          <button
            type="button"
            className={`filter-option ${!price ? 'active' : ''}`}
            aria-pressed={!price}
            onClick={() => onChange('price', '')}
          >
            <span>Any price</span>
          </button>
          {PRICE_RANGES.map((range) => (
            <button
              key={range.id}
              type="button"
              className={`filter-option ${price === range.id ? 'active' : ''}`}
              aria-pressed={price === range.id}
              onClick={() => onChange('price', range.id)}
            >
              <span>{range.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <p className="filter-title">Customer rating</p>
        <div className="filter-list">
          <button
            type="button"
            className={`filter-option ${!rating ? 'active' : ''}`}
            aria-pressed={!rating}
            onClick={() => onChange('rating', '')}
          >
            <span>Any rating</span>
          </button>
          {RATING_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`filter-option ${rating === option.id ? 'active' : ''}`}
              aria-pressed={rating === option.id}
              onClick={() => onChange('rating', option.id)}
            >
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <p className="filter-title">Offers</p>
        <button
          type="button"
          className={`filter-option ${dealOnly ? 'active' : ''}`}
          aria-pressed={dealOnly}
          onClick={() => onChange('deal', dealOnly ? '' : '1')}
        >
          <span>30% off or more</span>
        </button>
      </div>
    </div>
  );
}

export default function Shop() {
  const { products, meta, loading, loadError, loadStore } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const gridTopRef = useRef(null);

  const category = searchParams.get('category') || 'All';
  const query = searchParams.get('q') || '';
  const price = searchParams.get('price') || '';
  const rating = searchParams.get('rating') || '';
  const dealOnly = searchParams.get('deal') === '1';
  const sort = searchParams.get('sort') || 'featured';
  const searchKey = searchParams.toString();

  useEffect(() => {
    setPage(1);
  }, [searchKey]);

  useEffect(() => {
    document.body.style.overflow = showFilters ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [showFilters]);

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === '' || value === null || value === undefined || value === 'All') next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const clearAll = () => setSearchParams(new URLSearchParams(), { replace: true });

  const activeFilters = [
    category !== 'All',
    Boolean(query),
    Boolean(price),
    Boolean(rating),
    dealOnly,
  ].filter(Boolean).length;

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase();
    const priceRange = PRICE_RANGES.find((range) => range.id === price);
    const minRating = Number(rating) || 0;

    const list = products.filter((product) => {
      if (category !== 'All' && product.category !== category) return false;
      if (priceRange && !priceRange.test(product.price)) return false;
      if (minRating && Number(product.rating) < minRating) return false;
      if (dealOnly && discountPercent(product) < 30) return false;
      if (text) {
        const haystack = `${product.name} ${product.category} ${product.description || ''} ${product.badge || ''}`.toLowerCase();
        if (!haystack.includes(text)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sort === 'price-low') sorted.sort((a, b) => a.price - b.price);
    else if (sort === 'price-high') sorted.sort((a, b) => b.price - a.price);
    else if (sort === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    else if (sort === 'discount') sorted.sort((a, b) => discountPercent(b) - discountPercent(a));
    else if (sort === 'newest') sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    else sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || b.rating - a.rating);
    return sorted;
  }, [products, category, query, price, rating, dealOnly, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const goToPage = (nextPage) => {
    setPage(nextPage);
    gridTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const chips = [];
  if (query) chips.push({ key: 'q', label: `Search: “${query}”` });
  if (category !== 'All') chips.push({ key: 'category', label: category });
  if (dealOnly) chips.push({ key: 'deal', label: '30% off or more' });
  if (price) {
    const range = PRICE_RANGES.find((entry) => entry.id === price);
    if (range) chips.push({ key: 'price', label: range.label });
  }
  if (rating) chips.push({ key: 'rating', label: `${rating}★ & above` });

  let heading = 'Shop all products';
  let subheading = 'Thoughtful picks for every part of your day.';
  if (query) {
    heading = `Search results for “${query}”`;
    subheading = 'Here is what we found in the Lumora collection.';
  } else if (category !== 'All') {
    heading = category;
    const found = meta.categories.find((entry) => entry.name === category);
    subheading = found ? `${found.tagline} — handpicked just for you.` : subheading;
  } else if (dealOnly) {
    heading = 'Offers & deals';
    subheading = 'Great picks with 30% off or more. Grab them while they last.';
  }

  const filterProps = {
    category,
    price,
    rating,
    dealOnly,
    meta,
    products,
    onChange: setParam,
    onClear: clearAll,
    activeCount: activeFilters,
  };

  return (
    <section className="section shop-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span>Shop</span>
        </nav>

        <div className="shop-head">
          <div>
            <span className="eyebrow">The collection</span>
            <h1>{heading}</h1>
            <p>{subheading}</p>
          </div>
        </div>

        <div className="category-chips" role="group" aria-label="Browse by category">
          <button
            type="button"
            className={`chip ${category === 'All' ? 'active' : ''}`}
            onClick={() => setParam('category', 'All')}
          >
            All
          </button>
          {meta.categories.map((entry) => (
            <button
              key={entry.slug}
              type="button"
              className={`chip ${category === entry.name ? 'active' : ''}`}
              onClick={() => setParam('category', entry.name)}
            >
              {entry.name}
            </button>
          ))}
        </div>

        <div className="shop-layout">
          <aside className="filters-card" aria-label="Product filters">
            <FilterControls {...filterProps} />
          </aside>

          <div className="shop-results">
            <div className="shop-toolbar" ref={gridTopRef}>
              <p className="result-count" aria-live="polite">
                {loading ? 'Loading products…' : `${filtered.length} product${filtered.length === 1 ? '' : 's'} found`}
              </p>
              <div className="toolbar-actions">
                <button type="button" className="btn btn-outline filter-toggle" onClick={() => setShowFilters(true)}>
                  <SlidersHorizontal size={16} aria-hidden="true" /> Filters
                  {activeFilters > 0 && <span className="filter-count">{activeFilters}</span>}
                </button>
                <label htmlFor="sort-select" className="sort-label">
                  Sort by
                </label>
                <select
                  id="sort-select"
                  className="sort-select"
                  value={sort}
                  onChange={(event) => setParam('sort', event.target.value === 'featured' ? '' : event.target.value)}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {chips.length > 0 && (
              <div className="active-chips" aria-label="Active filters">
                {chips.map((chip) => (
                  <button key={chip.key} type="button" className="active-chip" onClick={() => setParam(chip.key, '')}>
                    {chip.label} <X size={13} aria-hidden="true" />
                  </button>
                ))}
                <button type="button" className="link-btn" onClick={clearAll}>
                  Clear all
                </button>
              </div>
            )}

            {loadError ? (
              <div className="notice">
                <p>{loadError}</p>
                <button type="button" className="btn btn-primary" onClick={loadStore}>
                  Try again
                </button>
              </div>
            ) : loading ? (
              <div className="product-grid" aria-hidden="true">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div className="product-card skeleton-card" key={index}>
                    <div className="skeleton skeleton-media" />
                    <div className="product-info">
                      <div className="skeleton skeleton-line short" />
                      <div className="skeleton skeleton-line" />
                      <div className="skeleton skeleton-line tiny" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="empty-state card">
                <span className="empty-icon">🔎</span>
                <h2>No products match your filters</h2>
                <p>Try a different search word, remove a filter or browse the full collection.</p>
                <button type="button" className="btn btn-primary" onClick={clearAll}>
                  Clear all filters
                </button>
              </div>
            ) : (
              <>
                <div className="product-grid">
                  {pageItems.map((product) => (
                    <ProductCard product={product} key={product.id} />
                  ))}
                </div>

                {pageCount > 1 && (
                  <nav className="pagination" aria-label="Product pages">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={safePage === 1}
                      onClick={() => goToPage(safePage - 1)}
                    >
                      Previous
                    </button>
                    <div className="page-numbers">
                      {Array.from({ length: pageCount }).map((_, index) => (
                        <button
                          key={index + 1}
                          type="button"
                          className={`page-num ${safePage === index + 1 ? 'active' : ''}`}
                          aria-current={safePage === index + 1 ? 'page' : undefined}
                          onClick={() => goToPage(index + 1)}
                        >
                          {index + 1}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={safePage === pageCount}
                      onClick={() => goToPage(safePage + 1)}
                    >
                      Next
                    </button>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {showFilters && (
        <div className="drawer-layer filters-layer">
          <button
            type="button"
            className="drawer-backdrop"
            aria-label="Close filters"
            onClick={() => setShowFilters(false)}
          />
          <aside className="drawer filters-drawer" aria-label="Product filters">
            <div className="drawer-head">
              <h3>Filters</h3>
              <button type="button" className="icon-btn" aria-label="Close filters" onClick={() => setShowFilters(false)}>
                <X size={22} />
              </button>
            </div>
            <div className="filters-drawer-body">
              <FilterControls {...filterProps} />
            </div>
            <div className="filters-drawer-foot">
              <button type="button" className="btn btn-outline" onClick={clearAll}>
                Clear all
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setShowFilters(false)}>
                Show {filtered.length} result{filtered.length === 1 ? '' : 's'}
              </button>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
