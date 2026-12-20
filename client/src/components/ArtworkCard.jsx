import { Link } from 'react-router-dom';
import { formatPrice } from '../lib/api.js';

export function ArtworkCard({ artwork }) {
  const image = artwork.images?.[0];

  return (
    <article className="artwork-card">
      <Link to={`/artworks/${artwork.slug}`} className="artwork-image">
        {image?.url ? (
          <img
            src={image.url}
            alt={image.altText || artwork.title}
            loading="lazy"
            onError={(event) => {
              event.currentTarget.style.display = 'none';
            }}
          />
        ) : null}
        <span className="artwork-placeholder" aria-hidden="true">
          {artwork.title.charAt(0)}
        </span>
      </Link>
      <div className="artwork-card-copy">
        <div>
          <p className="eyebrow">{artwork.category}</p>
          <Link to={`/artworks/${artwork.slug}`}>
            <h3>{artwork.title}</h3>
          </Link>
          <p className="artist-name">{artwork.artist?.name || 'Independent artist'}</p>
        </div>
        <strong>{formatPrice(artwork.pricePaise)}</strong>
      </div>
    </article>
  );
}
