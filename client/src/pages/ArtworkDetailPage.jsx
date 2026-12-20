import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ErrorState, LoadingState } from '../components/States.jsx';
import { apiRequest, formatPrice } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export function ArtworkDetailPage() {
  const { identifier } = useParams();
  const { user } = useAuth();
  const [artwork, setArtwork] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [outcome, setOutcome] = useState('success');
  const [checkoutError, setCheckoutError] = useState('');
  const [checkoutResult, setCheckoutResult] = useState(null);

  const load = () => {
    setLoading(true);
    setError('');
    apiRequest(`/artworks/${identifier}`)
      .then((response) => setArtwork(response.data.artwork))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, [identifier]);

  if (loading) return <LoadingState label="Opening artwork" />;
  if (error) return <ErrorState message={error} retry={load} />;
  if (!artwork) return null;

  const checkout = async () => {
    setCheckoutError('');
    try {
      const response = await apiRequest(
        `/mock-payments/checkout/${artwork._id}`,
        {
          method: 'POST',
          body: JSON.stringify({ simulateOutcome: outcome }),
        },
      );
      setCheckoutResult(response.data.transaction);
      setArtwork({ ...artwork, status: response.data.transaction.status === 'completed' ? 'sold' : artwork.status });
    } catch (requestError) {
      setCheckoutError(requestError.message);
    }
  };

  const image = artwork.images?.[0];

  return (
    <section className="detail page-shell">
      <div className="detail-image">
        {image?.url ? (
          <img
            src={image.url}
            alt={image.altText || artwork.title}
            onError={(event) => {
              event.currentTarget.style.display = 'none';
            }}
          />
        ) : null}
        <span className="detail-placeholder">{artwork.title.charAt(0)}</span>
      </div>
      <div className="detail-copy">
        <p className="eyebrow">{artwork.category}</p>
        <h1>{artwork.title}</h1>
        <p className="detail-artist">By {artwork.artist?.name || 'Independent artist'}</p>
        <strong className="detail-price">{formatPrice(artwork.pricePaise)}</strong>
        <p className="detail-description">{artwork.description || 'Original artwork.'}</p>
        <dl className="artwork-specs">
          {artwork.medium ? (
            <>
              <dt>Medium</dt>
              <dd>{artwork.medium}</dd>
            </>
          ) : null}
          {artwork.dimensions?.width ? (
            <>
              <dt>Dimensions</dt>
              <dd>
                {artwork.dimensions.width} × {artwork.dimensions.height}
                {artwork.dimensions.depth ? ` × ${artwork.dimensions.depth}` : ''}{' '}
                {artwork.dimensions.unit}
              </dd>
            </>
          ) : null}
          <dt>Availability</dt>
          <dd>{artwork.quantity > 1 ? `${artwork.quantity} available` : 'Original work'}</dd>
        </dl>
        <Link className="primary-button" to="/artworks">
          Continue exploring
        </Link>
        {user?.role === 'customer' ? (
          <div className="checkout-panel">
            <p className="eyebrow">Demo artwork checkout</p>
            <label>
              <span>Simulated outcome</span>
              <select value={outcome} onChange={(event) => setOutcome(event.target.value)}>
                <option value="success">Success</option>
                <option value="fail">Failure</option>
              </select>
            </label>
            <button className="primary-button" onClick={checkout}>
              Confirm demo purchase
            </button>
            {checkoutError ? <p className="form-error">{checkoutError}</p> : null}
            {checkoutResult ? <p className="upload-success">Mock payment {checkoutResult.status}.</p> : null}
            <small>This demonstration does not charge real money.</small>
          </div>
        ) : user ? (
          <p>Only customers can purchase artworks.</p>
        ) : (
          <Link className="text-link" to="/login">Sign in as a customer to purchase</Link>
        )}
      </div>
    </section>
  );
}
