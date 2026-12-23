import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Gift, Lock, RotateCcw, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';

export default function Register() {
  const { user, authReady, register, notify } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const redirect = new URLSearchParams(location.search).get('redirect') || '';

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (authReady && user) {
    const target = redirect && redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : '/account';
    return <Navigate to={target} replace />;
  }

  const update = (key) => (event) => setForm((previous) => ({ ...previous, [key]: event.target.value }));

  const validate = () => {
    const name = form.name.trim();
    const email = form.email.trim();
    const phone = form.phone.replace(/\D/g, '');
    if (name.length < 2) return 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return 'Please enter a valid email address.';
    if (phone && !/^[6-9]\d{9}$/.test(phone.slice(-10))) return 'Enter a valid 10-digit mobile number.';
    if (form.password.length < 6) return 'Password must be at least 6 characters long.';
    if (form.password !== form.confirm) return 'The two passwords do not match.';
    return '';
  };

  const submit = async (event) => {
    event.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    setBusy(true);
    try {
      const created = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.replace(/\D/g, ''),
        password: form.password,
      });
      notify(`Welcome to Lumora, ${created.name.split(' ')[0]}!`);
      const target = redirect && redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : '/account';
      navigate(target, { replace: true });
    } catch (registerError) {
      setError(registerError.message);
    } finally {
      setBusy(false);
    }
  };

  const loginLink = redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : '/login';

  return (
    <section className="section auth-page">
      <div className="container auth-layout">
        <div className="auth-aside auth-aside-alt">
          <span className="eyebrow light">Join the club</span>
          <h2>
            A little more
            <br />
            lovely, every day.
          </h2>
          <p>Create your free Lumora account in under a minute and enjoy a smoother shopping experience.</p>
          <ul className="auth-points">
            <li>
              <Gift size={18} aria-hidden="true" /> Use WELCOME10 for 10% off your first order
            </li>
            <li>
              <RotateCcw size={18} aria-hidden="true" /> 7-day easy returns on every order
            </li>
            <li>
              <ShieldCheck size={18} aria-hidden="true" /> Safe, secure checkout with UPI or cards
            </li>
          </ul>
          <span className="auth-aside-mark" aria-hidden="true">
            lumora.
          </span>
        </div>

        <div className="auth-card card">
          <h1>Create your account</h1>
          <p className="auth-sub">
            Already have an account? <Link to={loginLink}>Sign in</Link>
          </p>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form className="form-stack" onSubmit={submit} noValidate>
            <div className="field">
              <label htmlFor="reg-name">Full name</label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                placeholder="e.g. Riya Sharma"
                value={form.name}
                onChange={update('name')}
                disabled={busy}
              />
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="reg-email">Email address</label>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={update('email')}
                  disabled={busy}
                />
              </div>
              <div className="field">
                <label htmlFor="reg-phone">
                  Mobile number <span className="optional">(optional)</span>
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder="10-digit mobile number"
                  value={form.phone}
                  onChange={update('phone')}
                  disabled={busy}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="reg-password">Password</label>
              <div className="input-icon-wrap">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
                  value={form.password}
                  onChange={update('password')}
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
            <div className="field">
              <label htmlFor="reg-confirm">Confirm password</label>
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Type your password again"
                value={form.confirm}
                onChange={update('confirm')}
                disabled={busy}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
              {busy ? (
                <>
                  <span className="spinner" /> Creating account…
                </>
              ) : (
                <>
                  Create account <ArrowRight size={17} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <p className="auth-secure">
            <Lock size={14} aria-hidden="true" /> By joining, you agree to our friendly terms and privacy policy.
          </p>
        </div>
      </div>
    </section>
  );
}
