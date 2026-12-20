import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArtworkCard } from '../components/ArtworkCard.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/States.jsx';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getRoleHomeContent } from '../lib/roleContent.js';

export function HomePage() {
  const { user, loading: authLoading } = useAuth();
  const [artworks, setArtworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    apiRequest('/artworks?sort=featured&limit=4')
      .then((response) => setArtworks(response.data.items))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const roleContent = getRoleHomeContent(user);

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">{roleContent.eyebrow}</p>
          <h1>{roleContent.title}</h1>
          <p>{roleContent.description}</p>
          <div className="hero-actions">
            {authLoading ? (
              <span className="auth-loading">Checking your account…</span>
            ) : (
              roleContent.actions.map((action) =>
                action.disabled || !action.to ? (
                  <span
                    className="text-link disabled-action"
                    aria-disabled="true"
                    title="This feature is not available yet"
                    key={action.label}
                  >
                    {action.label}
                  </span>
                ) : (
                  <Link
                    className={action.primary ? 'primary-button' : 'text-link'}
                    to={action.to}
                    key={action.label}
                  >
                    {action.label}
                  </Link>
                ),
              )
            )}
          </div>
          {roleContent.status ? (
            <p className={`home-status status-${user.verificationStatus}`}>
              Verification: {roleContent.status}
            </p>
          ) : null}
        </div>
        <div className="hero-art" aria-label="Featured contemporary artwork">
          {artworks[0]?.images?.[0]?.url ? (
            <img
              src={artworks[0].images[0].url}
              alt={artworks[0].images[0].altText || artworks[0].title}
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
          ) : null}
          <span className="hero-monogram">A</span>
          <div className="hero-caption">
            <span>{artworks[0]?.title || 'The current collection'}</span>
            <small>{artworks[0]?.artist?.name || 'Independent artists'}</small>
          </div>
        </div>
      </section>

      {!authLoading && user ? (
        <section className="role-home-panel">
          <p className="eyebrow">{roleContent.eyebrow}</p>
          <h2>{roleContent.title}</h2>
          <p>{roleContent.description}</p>
          {roleContent.status ? (
            <span className={`status-pill status-${user.verificationStatus}`}>
              {roleContent.status}
            </span>
          ) : null}
        </section>
      ) : null}

      <section className="section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Curated now</p>
            <h2>Works to live with</h2>
          </div>
          <Link className="text-link" to="/artworks">
            View all works →
          </Link>
        </div>
        {loading ? (
          <LoadingState label="Curating the collection" />
        ) : error ? (
          <ErrorState message={error} retry={load} />
        ) : artworks.length === 0 ? (
          <EmptyState title="The collection is resting" message="New works will appear here soon." />
        ) : (
          <div className="artwork-grid featured-grid">
            {artworks.map((artwork) => (
              <ArtworkCard artwork={artwork} key={artwork._id} />
            ))}
          </div>
        )}
      </section>

      <section className="manifesto">
        <p className="eyebrow">Our point of view</p>
        <h2>We believe an artwork should feel as distinctive as the place it calls home.</h2>
        <div className="manifesto-columns">
          <p>Every listing comes directly from the artist, with clear details and original work.</p>
          <p>Thoughtful curation makes discovery feel personal, not endless.</p>
        </div>
      </section>
    </>
  );
}
