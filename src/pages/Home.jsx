import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Headphones, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { api } from '../lib/api.js';
import ProductCard from '../components/ProductCard.jsx';

const PERKS = [
  { icon: Truck, title: 'Free delivery above ₹999', text: 'Fast, tracked shipping across India.' },
  { icon: ShieldCheck, title: 'Secure payments', text: 'UPI, cards, net banking and COD.' },
  { icon: RotateCcw, title: '7-day easy returns', text: 'Changed your mind? No worries.' },
  { icon: Headphones, title: 'Here to help', text: 'Real people, every day, 9 am – 9 pm.' },
];

const TESTIMONIALS = [
  {
    quote: 'The headphones arrived in two days and the sound is lovely. Packaging was so neat that I kept the box!',
    name: 'Ananya Iyer',
    city: 'Pune',
  },
  {
    quote: 'I ordered a lamp and a mug for my new flat. Both look better than the photos. Checkout with UPI took seconds.',
    name: 'Rohan Kapoor',
    city: 'New Delhi',
  },
  {
    quote: 'Finally a store that has everyday things that feel special. The handbag is now my daily go-to.',
    name: 'Meera Nair',
    city: 'Kochi',
  },
];

function SkeletonGrid({ count = 4 }) {
  return (
    <div className="product-grid" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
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
  );
}

export default function Home() {
  const { products, loading, loadError, loadStore, meta, notify } = useStore();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const featured = products.filter((product) => product.featured).slice(0, 8);
  const newArrivals = [...products]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 4);

  const categoryCount = (name) => products.filter((product) => product.category === name).length;
  const avgRating = products.length
    ? (products.reduce((sum, product) => sum + Number(product.rating || 0), 0) / products.length).toFixed(1)
    : null;

  const subscribe = async (event) => {
    event.preventDefault();
    setMessage('');
    setBusy(true);
    try {
      const data = await api('/newsletter', { method: 'POST', body: { email } });
      setMessage(data.message);
      setEmail('');
      notify(data.message);
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">Curated for everyday joy</span>
            <h1>
              Everyday things, <em>beautifully</em> chosen.
            </h1>
            <p className="hero-lead">
              From calming sound to small home comforts, discover thoughtful picks that make ordinary days feel a
              little more special — all at prices that feel fair.
            </p>
            <div className="hero-cta">
              <Link to="/shop" className="btn btn-primary btn-lg">
                Shop the collection <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link to="/shop?deal=1" className="btn btn-ghost btn-lg">
                Explore offers
              </Link>
            </div>
            <div className="hero-trust">
              <div>
                <strong>{loading ? '…' : products.length}</strong>
                <span>curated products</span>
              </div>
              <div>
                <strong>{meta.categories.length || 6}</strong>
                <span>categories to explore</span>
              </div>
              <div>
                <strong>{avgRating ? `${avgRating}★` : '★'}</strong>
                <span>average rating</span>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-image-wrap">
              <img
                className="hero-img"
                src={`${import.meta.env.BASE_URL}images/hero.png`}
                alt="A collection of Lumora lifestyle products, including headphones, a lamp and home accents, on a warm cream background"
              />
            </div>
            <div className="hero-float hero-float-top">
              <span className="float-icon">
                <Truck size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>Free delivery</strong>
                <small>On orders over ₹999</small>
              </div>
            </div>
            <div className="hero-float hero-float-bottom">
              <span className="float-stars" aria-hidden="true">
                ★★★★★
              </span>
              <div>
                <strong>{avgRating ? `${avgRating} / 5` : 'Top rated'}</strong>
                <small>Based on customer ratings</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="perks" aria-label="Why shop with Lumora">
        <div className="container perks-grid">
          {PERKS.map(({ icon: Icon, title, text }) => (
            <div className="perk" key={title}>
              <span className="perk-icon">
                <Icon size={21} aria-hidden="true" />
              </span>
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Find your thing</span>
              <h2>Shop by category</h2>
            </div>
            <Link to="/shop" className="text-link">
              View all products <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className="category-grid">
            {meta.categories.map((category) => (
              <Link
                to={`/shop?category=${encodeURIComponent(category.name)}`}
                className="category-card"
                key={category.slug}
              >
                <img src={category.image} alt="" loading="lazy" />
                <div className="category-overlay">
                  <span className="category-count">
                    {loading ? '…' : `${categoryCount(category.name)} products`}
                  </span>
                  <h3>{category.name}</h3>
                  <p>
                    {category.tagline} <ArrowRight size={14} aria-hidden="true" />
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-tint">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Customer favourites</span>
              <h2>Bestsellers we love</h2>
            </div>
            <Link to="/shop" className="text-link">
              Shop all <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {loadError ? (
            <div className="notice">
              <p>{loadError}</p>
              <button type="button" className="btn btn-primary" onClick={loadStore}>
                Try again
              </button>
            </div>
          ) : loading ? (
            <SkeletonGrid count={4} />
          ) : (
            <div className="product-grid">
              {featured.map((product) => (
                <ProductCard product={product} key={product.id} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section section-tight">
        <div className="container promo-grid">
          <Link
            to="/shop?category=Home%20%26%20Living"
            className="promo-card"
            style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/products/lamp.jpg)` }}
          >
            <div className="promo-content">
              <span className="eyebrow light">Home &amp; Living</span>
              <h3>
                Small touches,
                <br />
                warmer rooms.
              </h3>
              <span className="promo-link">
                Shop home <ArrowRight size={16} aria-hidden="true" />
              </span>
            </div>
          </Link>
          <Link
            to="/shop?category=Beauty"
            className="promo-card"
            sstyle={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/products/serum.jpg)` }}
          >
            <div className="promo-content">
              <span className="eyebrow light">Beauty</span>
              <h3>
                A little glow,
                <br />
                every single day.
              </h3>
              <span className="promo-link">
                Shop beauty <ArrowRight size={16} aria-hidden="true" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Just landed</span>
              <h2>Fresh arrivals</h2>
            </div>
            <Link to="/shop?sort=newest" className="text-link">
              See what&apos;s new <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {loading ? (
            <SkeletonGrid count={4} />
          ) : (
            <div className="product-grid">
              {newArrivals.map((product) => (
                <ProductCard product={product} key={product.id} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section section-tint">
        <div className="container">
          <div className="section-head center">
            <div>
              <span className="eyebrow">Kind words</span>
              <h2>What our shoppers say</h2>
            </div>
          </div>
          <div className="testimonial-grid">
            {TESTIMONIALS.map((item) => (
              <figure className="testimonial-card" key={item.name}>
                <span className="testimonial-stars" aria-label="5 out of 5 stars">
                  ★★★★★
                </span>
                <blockquote>“{item.quote}”</blockquote>
                <figcaption>
                  <span className="avatar">{item.name.charAt(0)}</span>
                  <div>
                    <strong>{item.name}</strong>
                    <small>{item.city}</small>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <div className="newsletter-band">
            <div>
              <span className="eyebrow light">The Lumora letter</span>
              <h2>10% off your first order</h2>
              <p>
                Join our newsletter for new arrivals, simple care tips and members-only offers. Use code{' '}
                <strong>WELCOME10</strong> on orders above ₹999.
              </p>
            </div>
            <div className="newsletter-action">
              <form className="newsletter-form" onSubmit={subscribe}>
                <label htmlFor="home-newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="home-newsletter-email"
                  type="email"
                  required
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                <button type="submit" className="btn btn-accent btn-lg" disabled={busy}>
                  {busy ? <span className="spinner" /> : 'Subscribe'}
                </button>
              </form>
              {message && <p className="newsletter-done light">{message}</p>}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
