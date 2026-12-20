import { useEffect, useState } from 'react';
import { ArtworkForm } from '../components/ArtworkForm.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest, formatPrice } from '../lib/api.js';
import { VerificationStatusCard } from '../components/VerificationStatusCard.jsx';

export function ArtistDashboard() {
  const { user } = useAuth();
  const [artworks, setArtworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [exhibitions, setExhibitions] = useState([]);
  const [participations, setParticipations] = useState([]);
  const [selectedExhibition, setSelectedExhibition] = useState(null);
  const [selectedArtworks, setSelectedArtworks] = useState([]);
  const [applyError, setApplyError] = useState('');
  const [wallet, setWallet] = useState(null);
  const [walletTransactions, setWalletTransactions] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutError, setPayoutError] = useState('');
  const [payoutSuccess, setPayoutSuccess] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    Promise.all([
      apiRequest('/profile/me'),
      apiRequest('/exhibitions?limit=24'),
    ])
      .then(async ([profileResponse, exhibitionResponse]) => {
        setProfileData(profileResponse.data);
        setExhibitions(exhibitionResponse.data.items);
        if (profileResponse.data.profile.status === 'approved') {
          const artworkResponse = await apiRequest('/artworks/mine?limit=24');
          setArtworks(artworkResponse.data.items);
          const participationResponse = await apiRequest('/participations/mine');
          setParticipations(participationResponse.data.participations);
        } else {
          setArtworks([]);
          setParticipations([]);
        }
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  };

  const apply = async () => {
    setApplyError('');
    try {
      await apiRequest(`/exhibitions/${selectedExhibition._id}/apply`, {
        method: 'POST',
        body: JSON.stringify({ artworkIds: selectedArtworks }),
      });
      setSelectedExhibition(null);
      setSelectedArtworks([]);
      load();
    } catch (requestError) {
      setApplyError(requestError.message);
    }
  };

  useEffect(load, []);

  useEffect(() => {
    if (profileData?.profile.status !== 'approved') return;
    Promise.all([
      apiRequest('/wallet/me'),
      apiRequest('/wallet/transactions?limit=12'),
      apiRequest('/wallet/payouts/mine?limit=12'),
    ])
      .then(([walletResponse, transactionResponse, payoutResponse]) => {
        setWallet(walletResponse.data.wallet);
        setWalletTransactions(transactionResponse.data.items);
        setPayouts(payoutResponse.data.items);
      })
      .catch((requestError) => setPayoutError(requestError.message));
  }, [profileData?.profile.status]);

  const requestPayout = async () => {
    setPayoutError('');
    setPayoutSuccess('');
    try {
      await apiRequest('/wallet/payouts', {
        method: 'POST',
        body: JSON.stringify({
          amountPaise: Math.round(Number(payoutAmount) * 100),
        }),
      });
      setPayoutAmount('');
      setPayoutSuccess('Payout request submitted.');
      const [walletResponse, payoutResponse] = await Promise.all([
        apiRequest('/wallet/me'),
        apiRequest('/wallet/payouts/mine?limit=12'),
      ]);
      setWallet(walletResponse.data.wallet);
      setPayouts(payoutResponse.data.items);
    } catch (requestError) {
      setPayoutError(requestError.message);
    }
  };

  const save = async (body) => {
    if (editing) {
      await apiRequest(`/artworks/${editing._id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
    } else {
      await apiRequest('/artworks', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    }
    setEditing(null);
    setShowForm(false);
    load();
  };

  const startEdit = (artwork) => {
    setEditing(artwork);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section className="dashboard page-shell artist-dashboard">
      <header className="dashboard-heading">
        <p className="eyebrow">Artist studio</p>
        <h1>Your works, {user.name.split(' ')[0]}.</h1>
        <p>Manage drafts and publish original work to the live marketplace.</p>
        {!showForm && profileData?.profile.status === 'approved' ? (
          <button
            className="primary-button"
            type="button"
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
          >
            Add a new artwork
          </button>
        ) : null}
      </header>

      {profileData ? (
        <VerificationStatusCard
          profile={profileData.profile}
          user={profileData.user}
          role="artist"
        />
      ) : null}

      {profileData?.profile.status !== 'approved' ? (
        <section className="profile-summary">
          <p className="eyebrow">Submitted artist information</p>
          <h2>{profileData?.profile.displayName || user.name}</h2>
          <dl>
            {profileData?.profile.bio ? (
              <>
                <dt>Biography</dt>
                <dd>{profileData.profile.bio}</dd>
              </>
            ) : null}
            {profileData?.profile.location ? (
              <>
                <dt>Location</dt>
                <dd>{profileData.profile.location}</dd>
              </>
            ) : null}
            {profileData?.profile.portfolioUrl ? (
              <>
                <dt>Portfolio</dt>
                <dd>
                  <a href={profileData.profile.portfolioUrl} target="_blank" rel="noreferrer">
                    View submitted portfolio
                  </a>
                </dd>
              </>
            ) : null}
          </dl>
        </section>
      ) : null}

      {showForm && profileData?.profile.status === 'approved' ? (
        <ArtworkForm
          artwork={editing}
          onSave={save}
          onCancel={() => {
            setEditing(null);
            setShowForm(false);
          }}
        />
      ) : null}

      <section className="studio-section" id="artworks">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Your collection</p>
            <h2>Artwork management</h2>
          </div>
        </div>

        {profileData?.profile.status !== 'approved' ? (
          <EmptyState
            title="Artwork publishing is locked"
            message="Your verified artist profile is required before artwork management becomes available."
          />
        ) : loading ? (
          <LoadingState label="Loading your collection" />
        ) : error ? (
          <ErrorState message={error} retry={load} />
        ) : artworks.length === 0 ? (
          <EmptyState title="Your studio is ready" message="Add your first artwork to begin." />
        ) : (
          <div className="studio-list">
            {artworks.map((artwork) => (
              <article className="studio-row" key={artwork._id}>
                <div className="studio-thumb">
                  {artwork.images?.[0]?.url ? (
                    <img src={artwork.images[0].url} alt="" />
                  ) : (
                    <span>{artwork.title.charAt(0)}</span>
                  )}
                </div>
                <div>
                  <p className="eyebrow">{artwork.status}</p>
                  <h3>{artwork.title}</h3>
                  <p>{artwork.category} · {formatPrice(artwork.pricePaise)}</p>
                </div>
                <button className="text-button" type="button" onClick={() => startEdit(artwork)}>
                  Edit
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {profileData?.profile.status === 'approved' ? (
        <section className="studio-section" id="wallet">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Artist wallet</p>
              <h2>Available balance</h2>
            </div>
          </div>
          {wallet ? (
            <div className="stats-grid">
              <article><span>Available</span><strong>{formatPrice(wallet.availableBalancePaise)}</strong></article>
              <article><span>Reserved</span><strong>{formatPrice(wallet.reservedBalancePaise)}</strong></article>
              <article><span>Total earnings</span><strong>{formatPrice(wallet.totalEarningsPaise)}</strong></article>
              <article><span>Completed payouts</span><strong>{formatPrice(wallet.completedPayoutPaise)}</strong></article>
            </div>
          ) : null}
          <div className="artwork-form">
            <label>
              <span>Payout amount (₹)</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={payoutAmount}
                onChange={(event) => setPayoutAmount(event.target.value)}
              />
            </label>
            <button className="primary-button" onClick={requestPayout}>
              Request simulated payout
            </button>
            {payoutError ? <p className="form-error">{payoutError}</p> : null}
            {payoutSuccess ? <p className="upload-success">{payoutSuccess}</p> : null}
          </div>
          <h3>Recent sales</h3>
          {walletTransactions.length ? (
            <div className="studio-list">
              {walletTransactions.map((item) => (
                <article className="studio-row" key={item._id}>
                  <div>
                    <p className="eyebrow">{item.status}</p>
                    <h3>{item.artwork?.title}</h3>
                    <p>{formatPrice(item.artistPayoutPaise)}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState title="No sales" message="Successful artwork purchases appear here." />
          )}
          <h3>Payout history</h3>
          {payouts.length ? (
            <div className="studio-list">
              {payouts.map((item) => (
                <article className="studio-row" key={item._id}>
                  <div>
                    <p className="eyebrow">{item.status}</p>
                    <h3>{formatPrice(item.amountPaise)}</h3>
                    <p>{new Date(item.createdAt).toLocaleDateString()}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState title="No payout requests" message="Submit a payout request above." />
          )}
        </section>
      ) : null}

      {profileData?.profile.status === 'approved' ? (
        <section className="studio-section" id="exhibitions">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Discover</p>
              <h2>Open exhibitions</h2>
            </div>
          </div>
          {exhibitions.length ? (
            <div className="exhibition-grid">
              {exhibitions.map((item) => (
                <article className="exhibition-card" key={item._id}>
                  <h3>{item.title}</h3>
                  <p>{item.venue.city} · {item.exhibitionType}</p>
                  <p>Deadline: {new Date(item.applicationDeadline).toLocaleDateString()}</p>
                  <button
                    className="text-button"
                    onClick={() => {
                      setSelectedExhibition(item);
                      setSelectedArtworks([]);
                    }}
                  >
                    Apply
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState title="No open exhibitions" message="Check back soon." />
          )}
        </section>
      ) : null}

      {selectedExhibition ? (
        <section className="artwork-form">
          <h2>Apply to {selectedExhibition.title}</h2>
          {applyError ? <p className="form-error">{applyError}</p> : null}
          {artworks
            .filter((artwork) => artwork.status === 'available')
            .map((artwork) => (
              <label key={artwork._id}>
                <input
                  type="checkbox"
                  checked={selectedArtworks.includes(artwork._id)}
                  onChange={(event) =>
                    setSelectedArtworks(
                      event.target.checked
                        ? [...selectedArtworks, artwork._id]
                        : selectedArtworks.filter((id) => id !== artwork._id),
                    )
                  }
                />
                {artwork.title}
              </label>
            ))}
          <button
            className="primary-button"
            disabled={!selectedArtworks.length}
            onClick={apply}
          >
            Submit application
          </button>
        </section>
      ) : null}

      <section className="studio-section" id="applications">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Your applications</p>
            <h2>Application status</h2>
          </div>
        </div>
        {participations.length ? (
          <div className="studio-list">
            {participations.map((item) => (
              <article className="studio-row" key={item._id}>
                <div>
                  <p className="eyebrow">{item.status}</p>
                  <h3>{item.exhibition?.title}</h3>
                  <p>{item.artworks?.map((art) => art.title).join(', ')}</p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No applications"
            message="Apply to an exhibition to see your status here."
          />
        )}
      </section>
    </section>
  );
}
