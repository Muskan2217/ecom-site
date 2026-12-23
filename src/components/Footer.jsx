import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mail, Phone, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { api } from '../lib/api.js';

export default function Footer() {
  const { meta, notify, user } = useStore();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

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
    <footer className="site-footer">
      <div className="container footer-top">
        <div className="footer-brand">
          <Link to="/" className="logo logo-light" aria-label="Lumora home">
            <span className="logo-mark" aria-hidden="true">
              l
            </span>
            <span className="logo-word">
              lumora<span className="logo-dot">.</span>
            </span>
          </Link>
          <p>
            Thoughtful picks for a beautiful everyday. We bring together electronics, fashion, home and
            self-care essentials that are good to use and kind to your budget.
          </p>
          <ul className="footer-contact">
            <li>
              <Mail size={15} aria-hidden="true" /> <a href="mailto:care@lumora.in">care@lumora.in</a>
            </li>
            <li>
              <Phone size={15} aria-hidden="true" /> <a href="tel:+919876543210">+91 98765 43210</a>
            </li>
            <li>
              <ShieldCheck size={15} aria-hidden="true" /> Secure payments with Razorpay
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Shop</h4>
          <ul>
            {meta.categories.map((category) => (
              <li key={category.slug}>
                <Link to={`/shop?category=${encodeURIComponent(category.name)}`}>{category.name}</Link>
              </li>
            ))}
            <li>
              <Link to="/shop?deal=1">Offers &amp; deals</Link>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Your account</h4>
          <ul>
            <li>
              <Link to={user ? '/account' : '/login'}>{user ? 'My profile' : 'Sign in'}</Link>
            </li>
            <li>
              <Link to={user ? '/account?tab=orders' : '/login?redirect=%2Faccount%3Ftab%3Dorders'}>My orders</Link>
            </li>
            <li>
              <Link to="/wishlist">Wishlist</Link>
            </li>
            <li>
              <Link to="/cart">Shopping bag</Link>
            </li>
            {!user && (
              <li>
                <Link to="/register">Create account</Link>
              </li>
            )}
            {user?.role === 'admin' && (
              <li>
                <Link to="/admin">Admin dashboard</Link>
              </li>
            )}
          </ul>
        </div>

        <div className="footer-col footer-news">
          <h4>Good things, in your inbox</h4>
          <p>Join for new arrivals, simple care tips and members-only offers. No spam, ever.</p>
          <form onSubmit={subscribe}>
            <label htmlFor="footer-email" className="sr-only">
              Email address
            </label>
            <div className="newsletter-row">
              <input
                id="footer-email"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <button type="submit" className="btn btn-accent" disabled={busy} aria-label="Subscribe to newsletter">
                {busy ? <span className="spinner" /> : <ArrowRight size={18} />}
              </button>
            </div>
          </form>
          {message && <p className="newsletter-done">{message}</p>}
        </div>
      </div>

      <div className="container footer-bottom">
        <p>© {new Date().getFullYear()} Lumora Retail Pvt. Ltd. All rights reserved.</p>
        <div className="pay-badges" aria-label="Accepted payment methods">
          <span>UPI</span>
          <span>Razorpay</span>
          <span>Visa</span>
          <span>Mastercard</span>
          <span>RuPay</span>
          <span>COD</span>
        </div>
      </div>
    </footer>
  );
}
