import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArtworkCard } from '../components/ArtworkCard.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/States.jsx';
import { apiRequest } from '../lib/api.js';

export function MarketplacePage() {
  const [params, setParams] = useSearchParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const query = useMemo(
    () => ({
      page: params.get('page') || '1',
      q: params.get('q') || '',
      category: params.get('category') || '',
      minPrice: params.get('minPrice') || '',
      maxPrice: params.get('maxPrice') || '',
      sort: params.get('sort') || 'newest',
    }),
    [params],
  );

  const load = () => {
    setLoading(true);
    setError('');
    const search = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value) {
        const apiValue =
          key === 'minPrice' || key === 'maxPrice'
            ? String(Math.round(Number(value) * 100))
            : value;
        search.set(key, apiValue);
      }
    });

    apiRequest(`/artworks?${search.toString()}`)
      .then((response) => setResult(response.data))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, [params]);

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };

  const changePage = (page) => update('page', String(page));

  return (
    <section className="marketplace page-shell">
      <header className="page-intro">
        <p className="eyebrow">The marketplace</p>
        <h1>Find your next <em>conversation piece.</em></h1>
        <p>Original works from independent artists, selected for expressive craft.</p>
      </header>

      <div className="filters">
        <label className="search-field">
          <span>Search</span>
          <input
            type="search"
            value={query.q}
            placeholder="Title, artist, medium..."
            onChange={(event) => update('q', event.target.value)}
          />
        </label>
        <label>
          <span>Category</span>
          <select
            value={query.category}
            onChange={(event) => update('category', event.target.value)}
          >
            <option value="">All Categories</option>
            {(result?.categories || []).map((category) => (
              <option value={category} key={category}>
                {category}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Min ₹</span>
          <input
            type="number"
            min="0"
            value={query.minPrice}
            placeholder="0"
            onChange={(event) => update('minPrice', event.target.value)}
          />
        </label>
        <label>
          <span>Max ₹</span>
          <input
            type="number"
            min="0"
            value={query.maxPrice}
            placeholder="No maximum"
            onChange={(event) => update('maxPrice', event.target.value)}
          />
        </label>
        <label>
          <span>Sort</span>
          <select value={query.sort} onChange={(event) => update('sort', event.target.value)}>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="featured">Featured</option>
          </select>
        </label>
      </div>

      {loading ? (
        <LoadingState label="Finding original works" />
      ) : error ? (
        <ErrorState message={error} retry={load} />
      ) : result.items.length === 0 ? (
        <EmptyState title="No works found" message="Try a broader search or clear a filter." />
      ) : (
        <>
          <div className="results-meta">
            <p>{result.pagination.total} original works</p>
          </div>
          <div className="artwork-grid">
            {result.items.map((artwork) => (
              <ArtworkCard artwork={artwork} key={artwork._id} />
            ))}
          </div>
          {result.pagination.pages > 1 ? (
            <div className="pagination">
              <button
                type="button"
                disabled={result.pagination.page <= 1}
                onClick={() =>
                  changePage(Number(result.pagination.page) - 1)
                }
              >
                Previous
              </button>
              <span>
                Page {result.pagination.page} of {result.pagination.pages}
              </span>
              <button
                type="button"
                disabled={result.pagination.page >= result.pagination.pages}
                onClick={() =>
                  changePage(Number(result.pagination.page) + 1)
                }
              >
                Next
              </button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
