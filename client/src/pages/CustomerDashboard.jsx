import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest, formatPrice } from '../lib/api.js';

export function CustomerDashboard() {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [paymentError, setPaymentError] = useState('');
  useEffect(() => {
    apiRequest('/mock-payments/mine?limit=12')
      .then((response) => setPayments(response.data.items))
      .catch((requestError) => setPaymentError(requestError.message));
  }, []);

  return (
    <section className="dashboard page-shell">
      <header className="dashboard-heading">
        <p className="eyebrow">Your collection space</p>
        <h1>Welcome, {user.name.split(' ')[0]}.</h1>
        <p>Discover original work and keep your account details close at hand.</p>
      </header>
      <div className="dashboard-grid">
        <article className="dashboard-card accent-card">
          <p className="eyebrow">Explore</p>
          <h2>Find a work that speaks to you.</h2>
          <p>Browse the live marketplace and filter by medium, category, and price.</p>
          <Link className="primary-button" to="/artworks">
            Browse artworks
          </Link>
        </article>
        <article className="dashboard-card">
          <p className="eyebrow">Account</p>
          <h2>{user.name}</h2>
          <dl className="account-details">
            <dt>Email</dt>
            <dd>{user.email}</dd>
            <dt>Account type</dt>
            <dd>Art collector</dd>
          </dl>
        </article>
      </div>
      <section className="studio-section">
        <div className="section-heading"><div><p className="eyebrow">Your purchases</p><h2>Purchase history</h2></div></div>
        {payments.length ? (
          <div className="studio-list">
            {payments.map((payment) => (
              <article className="studio-row" key={payment._id}>
                <div>
                  <p className="eyebrow">{payment.status}</p>
                  <h3>{payment.artwork?.title || payment.exhibition?.title || 'Mock purchase'}</h3>
                  <p>{formatPrice(payment.amountPaise)} · {payment.type}</p>
                </div>
              </article>
            ))}
          </div>
        ) : paymentError ? (
          <p className="form-error" role="alert">{paymentError}</p>
        ) : (
          <p className="state-message empty">No mock purchases yet.</p>
        )}
      </section>
    </section>
  );
}
