import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, ShieldCheck, ShoppingBag, Sparkles, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';

function safeRedirect(redirect, role) {
  if (redirect && redirect.startsWith('/') && !redirect.startsWith('//')) return redirect;
  return role === 'admin' ? '/admin' : '/account';
}

export default function Login() {
  const { user, authReady, login, notify } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const redirect = new URLSearchParams(location.search).get('redirect') || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (authReady && user) {
    return <Navigate to={safeRedirect(redirect, user.role)} replace />;
  }

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      const loggedIn = await login(email.trim(), password);
      notify(`Welcome back, ${loggedIn.name.split(' ')[0]}!`);
      navigate(safeRedirect(redirect, loggedIn.role), { replace: true });
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = (kind) => {
    setError('');
    if (kind === 'admin') {
      setEmail('admin@lumora.in');
      setPassword('Admin@123');
    } else {
      setEmail('demo@lumora.in');
      setPassword('Demo@123');
    }
  };

  const registerLink = redirect ? `/register?redirect=${encodeURIComponent(redirect)}` : '/register';

  return (
    <section className="section auth-page">
      <div className="container auth-layout">
        <div className="auth-aside">
          <span className="eyebrow light">Welcome back</span>
          <h2>
            Good to see you
            <br />
            at Lumora.
          </h2>
          <p>Sign in to see your orders, check out faster and keep your wishlist close.</p>
          <ul className="auth-points">
            <li>
              <ShoppingBag size={18} aria-hidden="true" /> Track every order in one place
            </li>
            <li>
              <Truck size={18} aria-hidden="true" /> Save your delivery details for next time
            </li>
            <li>
              <ShieldCheck size={18} aria-hidden="true" /> Secure payments, every time
            </li>
          </ul>
          <span className="auth-aside-mark" aria-hidden="true">
            lumora.
          </span>
        </div>

        <div className="auth-card card">
          <h1>Sign in</h1>
          <p className="auth-sub">New to Lumora? {<Link to={registerLink}>Create an account</Link>}</p>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form className="form-stack" onSubmit={submit} noValidate>
            <div className="field">
              <label htmlFor="login-email">Email address</label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={busy}
              />
            </div>
            <div className="field">
              <label htmlFor="login-password">Password</label>
              <div className="input-icon-wrap">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={busy}
                />
                <button
                  type="button"
                  className="input-icon-btn"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
              {busy ? (
                <>
                  <span className="spinner" /> Signing in…
                </>
              ) : (
                <>
                  Sign in <ArrowRight size={17} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <div className="demo-box">
            <p>
              <Sparkles size={15} aria-hidden="true" /> <strong>Try the demo accounts</strong>
            </p>
            <div className="demo-buttons">
              <button type="button" className="demo-fill" onClick={() => fillDemo('customer')} disabled={busy}>
                Customer demo
                <small>demo@lumora.in · Demo@123</small>
              </button>
              <button type="button" className="demo-fill" onClick={() => fillDemo('admin')} disabled={busy}>
                Admin demo
                <small>admin@lumora.in · Admin@123</small>
              </button>
            </div>
          </div>

          <p className="auth-secure">
            <Lock size={14} aria-hidden="true" /> Your details stay private and are never shared.
          </p>
        </div>
      </div>
    </section>
  );
}
