import { Link } from 'react-router-dom';
import { ArrowRight, Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import ProductCard from '../components/ProductCard.jsx';

export default function Wishlist() {
  const { wishlist, products, loading } = useStore();
  const savedProducts = wishlist
    .map((id) => products.find((product) => product.id === id))
    .filter(Boolean);

  return (
    <section className="section">
      <div className="container">
        <div className="page-head">
          <span className="eyebrow">Saved for later</span>
          <h1>Your wishlist</h1>
          <p>Tap the heart on any product to keep it here for another day.</p>
        </div>

        {loading ? (
          <div className="page-loader inline">
            <span className="spinner dark" />
            <p>Loading your wishlist…</p>
          </div>
        ) : savedProducts.length === 0 ? (
          <div className="empty-state card">
            <span className="empty-icon">
              <Heart size={30} aria-hidden="true" />
            </span>
            <h2>Nothing saved yet</h2>
            <p>Found something you like? Tap the heart and it will wait for you here.</p>
            <Link to="/shop" className="btn btn-primary btn-lg">
              Browse products <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <>
            <p className="wishlist-count">
              {savedProducts.length} saved product{savedProducts.length === 1 ? '' : 's'}
            </p>
            <div className="product-grid">
              {savedProducts.map((product) => (
                <ProductCard product={product} key={product.id} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
