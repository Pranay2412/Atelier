import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorState, LoadingState } from '../components/States.jsx';
import { apiRequest, formatDate } from '../lib/api.js';

export function ExhibitionDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [exhibition, setExhibition] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [outcome, setOutcome] = useState('success');
  const [checkoutError, setCheckoutError] = useState('');
  const [checkoutResult, setCheckoutResult] = useState(null);
  useEffect(() => {
    apiRequest(`/exhibitions/${id}`)
      .then((r) => setExhibition(r.data.exhibition))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);
  if (loading) return <LoadingState label="Opening exhibition" />;
  if (error) return <ErrorState message={error} />;
  const remainingCapacity =
    exhibition.capacity === undefined
      ? null
      : Math.max(0, exhibition.capacity - (exhibition.passesSold || 0));
  const checkout = async () => {
    setCheckoutError('');
    try {
      const response = await apiRequest(
        `/mock-payments/exhibitions/${id}/checkout`,
        {
          method: 'POST',
          body: JSON.stringify({ quantity, simulateOutcome: outcome }),
        },
      );
      setCheckoutResult(response.data.transaction);
    } catch (requestError) {
      setCheckoutError(requestError.message);
    }
  };
  return (
    <section className="detail page-shell">
      <div className="detail-image">{exhibition.coverImageUrl ? <img src={exhibition.coverImageUrl} alt="" /> : <span className="detail-placeholder">{exhibition.title.charAt(0)}</span>}</div>
      <div className="detail-copy"><p className="eyebrow">{exhibition.exhibitionType}</p><h1>{exhibition.title}</h1><p>{exhibition.description}</p><dl className="artwork-specs"><dt>Venue</dt><dd>{exhibition.venue.name}, {exhibition.venue.city}</dd><dt>Dates</dt><dd>{formatDate(exhibition.startAt)} — {formatDate(exhibition.endAt)}</dd><dt>Application deadline</dt><dd>{formatDate(exhibition.applicationDeadline)}</dd><dt>Pass price</dt><dd>{exhibition.ticketPricePaise / 100} INR</dd><dt>Availability</dt><dd>{remainingCapacity === null ? 'Not capacity limited' : `${remainingCapacity} remaining`}</dd></dl>
      {user?.role === 'customer' && remainingCapacity !== null && remainingCapacity > 0 ? <div className="checkout-panel"><p className="eyebrow">Demo pass checkout</p><label><span>Quantity</span><input type="number" min="1" max={remainingCapacity} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} /></label><label><span>Simulated outcome</span><select value={outcome} onChange={(e) => setOutcome(e.target.value)}><option value="success">Success</option><option value="fail">Failure</option></select></label><button className="primary-button" onClick={checkout}>Confirm demo purchase</button>{checkoutError ? <p className="form-error">{checkoutError}</p> : null}{checkoutResult ? <p className="upload-success">Mock payment {checkoutResult.status}.</p> : null}<small>This demonstration does not charge real money.</small></div> : user?.role === 'customer' ? <p>No passes remain for this exhibition.</p> : <p>Sign in as a customer to purchase demo passes.</p>}
      </div>
    </section>
  );
}
