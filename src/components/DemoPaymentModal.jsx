import { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, Landmark, Lock, ShieldCheck, Smartphone, X } from 'lucide-react';
import { api } from '../lib/api.js';
import { inr } from '../lib/format.js';

const METHODS = [
  { id: 'upi', label: 'UPI', icon: Smartphone },
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'netbanking', label: 'Net Banking', icon: Landmark },
];

const BANKS = ['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra Bank', 'Punjab National Bank'];

export default function DemoPaymentModal({ order, onClose, onSuccess }) {
  const [method, setMethod] = useState('upi');
  const [upiId, setUpiId] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [bank, setBank] = useState('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape' && !processing) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, processing]);

  const switchMethod = (id) => {
    setMethod(id);
    setError('');
  };

  const validate = () => {
    if (method === 'upi') {
      if (!/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim())) {
        return 'Enter a valid UPI ID, for example demo@upi.';
      }
    }
    if (method === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (!cardName.trim() || cardName.trim().length < 2) return 'Enter the name on the card.';
      if (digits.length !== 16) return 'Enter a 16-digit card number.';
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry.trim())) return 'Enter expiry as MM/YY.';
      if (!/^\d{3}$/.test(cvv.trim())) return 'Enter the 3-digit CVV.';
    }
    if (method === 'netbanking' && !bank) {
      return 'Choose your bank to continue.';
    }
    return '';
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    setProcessing(true);
    try {
      // Small pause so the demo feels like a real gateway round trip.
      await new Promise((resolve) => setTimeout(resolve, 1200));
      const data = await api('/payments/demo', {
        method: 'POST',
        body: { orderId: order.orderId, method },
      });
      onSuccess(data.order);
    } catch (submitError) {
      setError(submitError.message);
      setProcessing(false);
    }
  };

  const formatCardNumber = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiry = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  };

  return (
    <div className="modal-layer" role="presentation">
      <button type="button" className="modal-backdrop" aria-label="Close payment window" onClick={() => !processing && onClose()} />
      <div className="pay-modal" role="dialog" aria-modal="true" aria-labelledby="pay-title">
        <div className="pay-head">
          <div>
            <span className="eyebrow">Demo payment gateway</span>
            <h2 id="pay-title">Complete your payment</h2>
          </div>
          <button type="button" className="icon-btn" aria-label="Close payment window" onClick={onClose} disabled={processing}>
            <X size={20} />
          </button>
        </div>

        <div className="pay-summary">
          <div>
            <small>Order {order.orderNumber}</small>
            <strong>{inr(order.total)}</strong>
          </div>
          <span className="pay-secure">
            <Lock size={13} aria-hidden="true" /> Test mode
          </span>
        </div>

        <div className="pay-methods" role="tablist" aria-label="Payment method">
          {METHODS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={method === id}
              className={`pay-method ${method === id ? 'active' : ''}`}
              onClick={() => switchMethod(id)}
              disabled={processing}
            >
              <Icon size={19} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        <form className="pay-form" onSubmit={handleSubmit} noValidate>
          {method === 'upi' && (
            <div className="field">
              <label htmlFor="demo-upi">UPI ID</label>
              <input
                id="demo-upi"
                type="text"
                value={upiId}
                onChange={(event) => setUpiId(event.target.value)}
                placeholder="yourname@upi"
                autoComplete="off"
                autoFocus
                disabled={processing}
              />
              <p className="field-hint">Use any test ID such as demo@upi. No real request is sent to a bank.</p>
            </div>
          )}

          {method === 'card' && (
            <>
              <div className="field">
                <label htmlFor="demo-card-name">Name on card</label>
                <input
                  id="demo-card-name"
                  type="text"
                  value={cardName}
                  onChange={(event) => setCardName(event.target.value)}
                  placeholder="RIYA SHARMA"
                  autoComplete="off"
                  disabled={processing}
                />
              </div>
              <div className="field">
                <label htmlFor="demo-card-number">Card number</label>
                <input
                  id="demo-card-number"
                  type="text"
                  inputMode="numeric"
                  value={cardNumber}
                  onChange={(event) => setCardNumber(formatCardNumber(event.target.value))}
                  placeholder="4111 1111 1111 1111"
                  autoComplete="off"
                  disabled={processing}
                />
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="demo-expiry">Expiry</label>
                  <input
                    id="demo-expiry"
                    type="text"
                    inputMode="numeric"
                    value={expiry}
                    onChange={(event) => setExpiry(formatExpiry(event.target.value))}
                    placeholder="MM/YY"
                    autoComplete="off"
                    disabled={processing}
                  />
                </div>
                <div className="field">
                  <label htmlFor="demo-cvv">CVV</label>
                  <input
                    id="demo-cvv"
                    type="password"
                    inputMode="numeric"
                    value={cvv}
                    onChange={(event) => setCvv(event.target.value.replace(/\D/g, '').slice(0, 3))}
                    placeholder="123"
                    autoComplete="off"
                    disabled={processing}
                  />
                </div>
              </div>
              <p className="field-hint">Use any 16-digit test number. No real card is charged.</p>
            </>
          )}

          {method === 'netbanking' && (
            <div className="field">
              <label htmlFor="demo-bank">Select your bank</label>
              <select id="demo-bank" value={bank} onChange={(event) => setBank(event.target.value)} disabled={processing}>
                <option value="">Choose a bank</option>
                {BANKS.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <p className="field-hint">You will be returned to the store after the test payment.</p>
            </div>
          )}

          {error && (
            <p className="pay-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={processing}>
            {processing ? (
              <>
                <span className="spinner" /> Processing payment…
              </>
            ) : (
              <>
                <Lock size={16} aria-hidden="true" /> Pay {inr(order.total)}
              </>
            )}
          </button>
        </form>

        <p className="pay-note">
          <ShieldCheck size={15} aria-hidden="true" />
          <span>
            <strong>Demo gateway:</strong> no real money is charged. Add Razorpay keys on the server to switch on live
            checkout.
          </span>
        </p>
        <p className="pay-demo-tip">
          <CheckCircle2 size={14} aria-hidden="true" /> This order will be marked as paid after the test payment.
        </p>
      </div>
    </div>
  );
}
