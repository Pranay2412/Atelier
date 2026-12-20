import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../components/States.jsx';
import { apiRequest, formatDate } from '../lib/api.js';

export function ExhibitionsPage() {
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const load = () => {
    setLoading(true);
    apiRequest('/exhibitions?limit=24')
      .then((r) => setResult(r.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);
  if (loading) return <LoadingState label="Loading exhibitions" />;
  if (error) return <ErrorState message={error} retry={load} />;
  if (!result?.items.length) return <EmptyState title="No public exhibitions" message="New exhibitions will appear here." />;
  return (
    <section className="page-shell">
      <header className="page-intro"><p className="eyebrow">Exhibition calendar</p><h1>Meet art <em>in place.</em></h1></header>
      <div className="exhibition-grid">
        {result.items.map((item) => (
          <article className="exhibition-card" key={item._id}>
            <Link to={`/exhibitions/${item._id}`}>
              {item.coverImageUrl ? <img src={item.coverImageUrl} alt="" /> : <div className="exhibition-placeholder">{item.title.charAt(0)}</div>}
              <p className="eyebrow">{item.exhibitionType} · {item.venue.city}</p>
              <h2>{item.title}</h2>
              <p>{formatDate(item.startAt)} — {formatDate(item.endAt)}</p>
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
