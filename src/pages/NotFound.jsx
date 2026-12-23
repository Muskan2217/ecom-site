import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function NotFound() {
  return (
    <section className="section">
      <div className="container narrow">
        <div className="empty-state card not-found">
          <span className="not-found-code" aria-hidden="true">
            404
          </span>
          <h1>This page took a little detour</h1>
          <p>The page you were looking for is not here. Let&apos;s get you back to something lovely.</p>
          <div className="not-found-actions">
            <Link to="/" className="btn btn-primary btn-lg">
              Back to home
            </Link>
            <Link to="/shop" className="btn btn-outline btn-lg">
              Browse products <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
