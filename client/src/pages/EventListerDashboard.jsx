import { useEffect, useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../components/States.jsx';
import { VerificationStatusCard } from '../components/VerificationStatusCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../lib/api.js';
import { ExhibitionForm } from '../components/ExhibitionForm.jsx';
import { ConfirmationModal } from '../components/ConfirmationModal.jsx';
import { RejectionModal } from '../components/RejectionModal.jsx';

export function EventListerDashboard() {
  const { user } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exhibitions, setExhibitions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [applications, setApplications] = useState([]);
  const [confirmation, setConfirmation] = useState(null);
  const [rejectionTarget, setRejectionTarget] = useState(null);

  const load = () => {
    setLoading(true);
    setError('');
    apiRequest('/profile/me')
      .then(async (profileResponse) => {
        setProfileData(profileResponse.data);
        if (profileResponse.data.profile.status === 'approved') {
          const exhibitionResponse = await apiRequest('/exhibitions/mine?limit=24');
          setExhibitions(exhibitionResponse.data.items);
          const applicationResults = await Promise.all(
            exhibitionResponse.data.items.map((item) =>
              apiRequest(`/exhibitions/${item._id}/participations`),
            ),
          );
          setApplications(
            applicationResults.flatMap((response) =>
              response.data.participations.map((item) => ({
                ...item,
                exhibitionTitle:
                  exhibitionResponse.data.items.find(
                    (exhibition) =>
                      String(exhibition._id) ===
                      String(item.exhibition?._id || item.exhibition),
                  )?.title,
              })),
            ),
          );
        } else {
          setExhibitions([]);
          setApplications([]);
        }
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  if (loading) return <LoadingState label="Loading your event lister profile" />;
  if (error) return <ErrorState message={error} retry={load} />;
  if (!profileData) return null;

  const profile = profileData.profile;
  const save = async (body) => {
    await apiRequest(editing ? `/exhibitions/${editing._id}` : '/exhibitions', {
      method: editing ? 'PATCH' : 'POST',
      body: JSON.stringify(body),
    });
    setShowForm(false);
    setEditing(null);
    load();
  };

  const review = async (application, status, rejectionReason) => {
    try {
      await apiRequest(
        `/exhibitions/${application.exhibition}/participations/${application._id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status,
            rejectionReason,
          }),
        },
      );
      load();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const requestReview = (application, status) => {
    if (status === 'rejected') {
      setRejectionTarget(application);
      return;
    }
    setConfirmation({ application, status });
  };

  return (
    <section className="dashboard page-shell event-lister-dashboard">
      <header className="dashboard-heading">
        <p className="eyebrow">Event lister studio</p>
        <h1>{profile.organizationName || user.name}</h1>
        <p>
          Review your organization information and verification progress.
          Exhibition creation becomes available after approval.
        </p>
      </header>

      <VerificationStatusCard
        profile={profile}
        user={profileData.user}
        role="event_lister"
      />

      <section className="profile-summary">
        <p className="eyebrow">Submitted organization details</p>
        <h2>{profile.organizationName}</h2>
        <dl>
          {profile.description ? (
            <>
              <dt>About</dt>
              <dd>{profile.description}</dd>
            </>
          ) : null}
          {profile.location ? (
            <>
              <dt>Location</dt>
              <dd>{profile.location}</dd>
            </>
          ) : null}
          {profile.contactEmail ? (
            <>
              <dt>Contact email</dt>
              <dd>{profile.contactEmail}</dd>
            </>
          ) : null}
          {profile.phone ? (
            <>
              <dt>Phone</dt>
              <dd>{profile.phone}</dd>
            </>
          ) : null}
          {profile.website ? (
            <>
              <dt>Website</dt>
              <dd>
                <a href={profile.website} target="_blank" rel="noreferrer">
                  View submitted website
                </a>
              </dd>
            </>
          ) : null}
          {profile.logoUrl ? (
            <>
              <dt>Logo</dt>
              <dd>
                <a href={profile.logoUrl} target="_blank" rel="noreferrer">
                  View submitted logo
                </a>
              </dd>
            </>
          ) : null}
        </dl>
      </section>

      {profile.status === 'approved' ? (
        <section className="studio-section" id="exhibitions">
          <div className="section-heading"><div><p className="eyebrow">Exhibitions</p><h2>Manage exhibitions</h2></div><button className="primary-button" onClick={() => { setEditing(null); setShowForm(true); }}>Create exhibition</button></div>
          {showForm ? <ExhibitionForm exhibition={editing} onSave={save} onCancel={() => setShowForm(false)} /> : null}
          {exhibitions.length ? <div className="studio-list">{exhibitions.map((item) => <article className="studio-row" key={item._id}><div><p className="eyebrow">{item.status}</p><h3>{item.title}</h3><p>{item.venue.city} · {item.exhibitionType}</p></div><button className="text-button" onClick={() => { setEditing(item); setShowForm(true); }}>Edit</button></article>)}</div> : <EmptyState title="No exhibitions yet" message="Create your first exhibition." />}
        </section>
      ) : (
        <section className="feature-lock"><p className="eyebrow">Verification required</p><h2>Exhibition creation</h2><p>Exhibition tools become available after your organization is approved.</p></section>
      )}

      {profile.status === 'approved' ? (
        <section className="studio-section" id="applications">
          <div className="section-heading"><div><p className="eyebrow">Applications</p><h2>Review artist applications</h2></div><span className="count-badge">{applications.filter((item) => item.status === 'pending').length} pending · {applications.length} total</span></div>
          {applications.length ? <div className="studio-list">{applications.map((item) => <article className="studio-row" key={item._id}><div><p className="eyebrow">{item.status}</p><h3>{item.artist?.name}</h3><p>{item.exhibitionTitle} · {item.artworks?.map((art) => art.title).join(', ')}</p>{item.artist?.email ? <p>{item.artist.email}</p> : null}{item.artistProfile?.portfolioUrl ? <a href={item.artistProfile.portfolioUrl} target="_blank" rel="noreferrer">View portfolio</a> : null}<div className="application-thumbs">{item.artworks?.map((art) => art.images?.[0]?.url ? <img src={art.images[0].url} alt={art.title} key={art._id} /> : null)}</div></div>{item.status === 'pending' ? <div><button className="text-button" onClick={() => requestReview(item, 'approved')}>Accept</button><button className="reject-button" onClick={() => requestReview(item, 'rejected')}>Reject</button></div> : null}</article>)}</div> : <EmptyState title="No applications" message="Applications for your exhibitions will appear here." />}
        </section>
      ) : null}

      <ConfirmationModal
        open={Boolean(confirmation)}
        title="Accept application?"
        description="This will mark the artist application as accepted."
        confirmLabel="Accept application"
        onCancel={() => setConfirmation(null)}
        onConfirm={async () => {
          await review(
            confirmation.application,
            confirmation.status,
          );
          setConfirmation(null);
        }}
      />
      <RejectionModal
        open={Boolean(rejectionTarget)}
        onCancel={() => setRejectionTarget(null)}
        onConfirm={async (reason) => {
          await review(rejectionTarget, 'rejected', reason);
          setRejectionTarget(null);
        }}
      />
    </section>
  );
}
