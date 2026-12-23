import { Link } from 'react-router-dom';
import { Heart, Plus, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { discountPercent, inr } from '../lib/format.js';

export default function ProductCard({ product }) {
  const { addToCart, toggleWishlist, wishlist } = useStore();
  const saved = wishlist.includes(product.id);
  const discount = discountPercent(product);
  const outOfStock = product.stock <= 0;

  return (
    <article className="product-card">
      <div className="product-media">
        <Link to={`/product/${product.id}`} aria-label={`View ${product.name}`} className="product-media-link">
          <img src={product.image} alt={product.name} loading="lazy" />
        </Link>

        <div className="product-flags">
          {product.badge && <span className="badge badge-dark">{product.badge}</span>}
          {discount > 0 && <span className="badge badge-sale">-{discount}%</span>}
        </div>

        <button
          type="button"
          className={`wish-btn ${saved ? 'active' : ''}`}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={saved}
          onClick={() => toggleWishlist(product.id)}
        >
          <Heart size={17} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>

        {outOfStock ? (
          <span className="sold-out">Sold out</span>
        ) : (
          <button type="button" className="quick-add" onClick={() => addToCart(product.id)}>
            <Plus size={16} aria-hidden="true" /> Quick add
          </button>
        )}
      </div>

      <div className="product-info">
        <span className="product-cat">{product.category}</span>
        <h3 className="product-title">
          <Link to={`/product/${product.id}`}>{product.name}</Link>
        </h3>
        <div className="rating-row">
          <span className="rating-pill">
            <Star size={12} fill="currentColor" aria-hidden="true" />
            {Number(product.rating).toFixed(1)}
          </span>
          <span className="rating-count">({product.reviews})</span>
        </div>
        <div className="price-row">
          <span className="price">{inr(product.price)}</span>
          {discount > 0 && (
            <>
              <span className="mrp">{inr(product.mrp)}</span>
              <span className="off">{discount}% off</span>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
