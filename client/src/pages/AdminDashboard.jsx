import { useEffect, useMemo, useState } from 'react';
import { ErrorState, LoadingState } from '../components/States.jsx';
import { apiRequest, formatDate } from '../lib/api.js';
import { RejectionModal } from '../components/RejectionModal.jsx';
import { ConfirmationModal } from '../components/ConfirmationModal.jsx';

function ApplicationList({
  role,
  applications,
  search,
  statusFilter,
  selectedId,
  onSelect,
}) {
  const filtered = applications.filter((application) => {
    const matchesRole = application.role === role;
    const matchesStatus =
      statusFilter === 'all' || application.status === statusFilter;
    const haystack = [
      application.user?.name,
      application.user?.email,
      application.displayName,
      application.organizationName,
      application.location,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return matchesRole && matchesStatus && haystack.includes(search.toLowerCase());
  });

  const title = role === 'artist' ? 'Artist applications' : 'Event lister applications';

  return (
    <section className="admin-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">{role === 'artist' ? 'Creator review' : 'Organization review'}</p>
          <h2>{title}</h2>
        </div>
        <span className="count-badge">{filtered.length}</span>
      </div>
      {filtered.length === 0 ? (
        <div className="admin-empty">No applications match this view.</div>
      ) : (
        <div className="application-list">
          {filtered.map((application) => (
            <button
              type="button"
              key={application._id}
              className={
                selectedId === application._id
                  ? 'application-row selected'
                  : 'application-row'
              }
              onClick={() => onSelect(application)}
            >
              <span>
                <strong>
                  {application.displayName ||
                    application.organizationName ||
                    application.user?.name ||
                    'Applicant'}
                </strong>
                <small>{application.user?.email}</small>
              </span>
              <span className={`status-pill status-${application.status}`}>
                {application.status}
              </span>
              <small>{formatDate(application.createdAt)}</small>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function ApplicationDetail({ application, onReview, busy, notice }) {
  const [reason, setReason] = useState('');
  const [action, setAction] = useState(null);
  const [confirmStatus, setConfirmStatus] = useState(null);

  useEffect(() => {
    setReason('');
    setAction(null);
    setConfirmStatus(null);
  }, [application?._id]);

  if (!application) {
    return (
      <aside className="application-detail empty-detail">
        <p>Select an application to review its submitted information.</p>
      </aside>
    );
  }

  const isArtist = application.role === 'artist';
  const isPending = application.status === 'pending';

  const submit = async (status) => {
    setConfirmStatus(status);
  };

  const confirmReview = async () => {
    const status = confirmStatus;
    setAction(status);
    try {
      await onReview(
        application.role,
        application._id,
        status,
        status === 'rejected' ? reason : undefined,
      );
    } finally {
      setAction(null);
      setConfirmStatus(null);
    }
  };

  return (
    <aside className="application-detail">
      <div className="detail-heading">
        <p className="eyebrow">{isArtist ? 'Artist profile' : 'Event lister profile'}</p>
        <h2>
          {application.displayName ||
            application.organizationName ||
            application.user?.name}
        </h2>
        <span className={`status-pill status-${application.status}`}>
          {application.status}
        </span>
      </div>

      {notice ? <p className="admin-notice">{notice}</p> : null}

      <dl className="detail-facts">
        <dt>Applicant</dt>
        <dd>{application.user?.name}</dd>
        <dt>Email</dt>
        <dd>{application.user?.email}</dd>
        <dt>Submitted</dt>
        <dd>{formatDate(application.createdAt)}</dd>
        {application.reviewedAt ? (
          <>
            <dt>Reviewed</dt>
            <dd>{formatDate(application.reviewedAt)}</dd>
          </>
        ) : null}
        {application.reviewedBy?.name ? (
          <>
            <dt>Reviewed by</dt>
            <dd>{application.reviewedBy.name}</dd>
          </>
        ) : null}
      </dl>

      <div className="submitted-information">
        <p className="eyebrow">Submitted information</p>
        {isArtist ? (
          <>
            {application.bio ? <p>{application.bio}</p> : null}
            {application.location ? <p><strong>Location:</strong> {application.location}</p> : null}
            {application.portfolioUrl ? (
              <a href={application.portfolioUrl} target="_blank" rel="noreferrer">
                View portfolio
              </a>
            ) : null}
            {application.profileImageUrl ? (
              <a href={application.profileImageUrl} target="_blank" rel="noreferrer">
                View profile image
              </a>
            ) : null}
          </>
        ) : (
          <>
            {application.description ? <p>{application.description}</p> : null}
            {application.location ? <p><strong>Location:</strong> {application.location}</p> : null}
            {application.contactEmail ? <p><strong>Email:</strong> {application.contactEmail}</p> : null}
            {application.phone ? <p><strong>Phone:</strong> {application.phone}</p> : null}
            {application.website ? (
              <a href={application.website} target="_blank" rel="noreferrer">
                View website
              </a>
            ) : null}
            {application.logoUrl ? (
              <a href={application.logoUrl} target="_blank" rel="noreferrer">
                View organization logo
              </a>
            ) : null}
          </>
        )}
      </div>

      {application.rejectionReason ? (
        <div className="rejection-detail">
          <strong>Rejection reason</strong>
          <p>{application.rejectionReason}</p>
        </div>
      ) : null}

      {isPending ? (
        <div className="review-actions">
          <button
            className="primary-button"
            type="button"
            disabled={busy}
            onClick={() => submit('approved')}
          >
            {action === 'approved' ? 'Approving…' : 'Approve application'}
          </button>
          <label>
            <span>Rejection reason (required)</span>
            <textarea
              rows="4"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Explain what needs to be corrected."
            />
          </label>
          <button
            className="reject-button"
            type="button"
            disabled={busy || reason.trim().length === 0}
            onClick={() => submit('rejected')}
          >
            {action === 'rejected' ? 'Rejecting…' : 'Reject application'}
          </button>
        </div>
      ) : (
        <p className="review-complete">This application has already been reviewed.</p>
      )}

      <ConfirmationModal
        open={Boolean(confirmStatus)}
        title={
          confirmStatus === 'approved'
            ? 'Approve application?'
            : 'Reject application?'
        }
        description={
          confirmStatus === 'approved'
            ? 'This will approve the applicant profile.'
            : 'This will reject the applicant profile.'
        }
        confirmLabel={
          confirmStatus === 'approved'
            ? 'Approve application'
            : 'Reject application'
        }
        danger={confirmStatus === 'rejected'}
        onCancel={() => setConfirmStatus(null)}
        onConfirm={confirmReview}
      />
    </aside>
  );
}

export function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [applications, setApplications] = useState([]);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [busy, setBusy] = useState(false);
  const [transactionStats, setTransactionStats] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [payoutRejectionTarget, setPayoutRejectionTarget] = useState(null);
  const [payoutConfirmation, setPayoutConfirmation] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [statsResponse, pendingArtist, pendingLister, approvedArtist, approvedLister, rejectedArtist, rejectedLister, transactionStatsResponse, transactionResponse, payoutResponse] =
        await Promise.all([
          apiRequest('/admin/verifications/stats'),
          apiRequest('/admin/verifications/pending?role=artist&status=pending'),
          apiRequest('/admin/verifications/pending?role=event_lister&status=pending'),
          apiRequest('/admin/verifications/pending?role=artist&status=approved'),
          apiRequest('/admin/verifications/pending?role=event_lister&status=approved'),
          apiRequest('/admin/verifications/pending?role=artist&status=rejected'),
          apiRequest('/admin/verifications/pending?role=event_lister&status=rejected'),
          apiRequest('/admin/transactions/stats'),
          apiRequest('/admin/transactions?limit=12'),
          apiRequest('/admin/payouts?limit=12'),
        ]);
      setStats(statsResponse.data.stats);
      setApplications([
        ...pendingArtist.data.applications,
        ...pendingLister.data.applications,
        ...approvedArtist.data.applications,
        ...approvedLister.data.applications,
        ...rejectedArtist.data.applications,
        ...rejectedLister.data.applications,
      ]);
      setTransactionStats(transactionStatsResponse.data.stats);
      setTransactions(transactionResponse.data.items);
      setPayouts(payoutResponse.data.items);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const selectApplication = async (application) => {
    setSelected(application);
    setDetail(null);
    setDetailLoading(true);
    setNotice('');
    try {
      const response = await apiRequest(
        `/admin/verifications/${application.role}/${application._id}`,
      );
      setDetail(response.data.application);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const review = async (role, profileId, status, rejectionReason) => {
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/admin/verifications/${role}/${profileId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, rejectionReason }),
      });
      setNotice(
        status === 'approved'
          ? 'Application approved successfully.'
          : 'Application rejected successfully.',
      );
      await load();
      const response = await apiRequest(
        `/admin/verifications/${role}/${profileId}`,
      );
      setDetail(response.data.application);
    } catch (requestError) {
      setError(requestError.message);
      setNotice('');
    } finally {
      setBusy(false);
    }
  };

  const reviewPayout = async (payout, status) => {
    if (status === 'rejected') {
      setPayoutRejectionTarget(payout);
      return;
    }
    setPayoutConfirmation({ payout, status });
  };

  const submitPayoutReview = async (
    payout,
    status,
    rejectionReason,
  ) => {
    try {
      await apiRequest(`/admin/payouts/${payout._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, rejectionReason }),
      });
      setNotice(`Payout ${status} successfully.`);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const statCards = useMemo(
    () => [
      ['Registered users', stats?.totalUsers],
      ['Artists', stats?.totalArtists],
      ['Event listers', stats?.totalEventListers],
      ['Pending artists', stats?.pendingArtistApplications],
      ['Pending listers', stats?.pendingEventListerApplications],
      ['Approved', stats?.approvedApplications],
      ['Rejected', stats?.rejectedApplications],
    ],
    [stats],
  );

  if (loading) return <LoadingState label="Loading administrator overview" />;

  return (
    <section className="admin-dashboard page-shell">
      <header className="admin-heading">
        <div>
          <p className="eyebrow">Administrator workspace</p>
          <h1>Verification review</h1>
          <p>Review applicant information and make consistent verification decisions.</p>
        </div>
        <button className="text-button" type="button" onClick={load}>
          Refresh data
        </button>
      </header>

      {error ? <ErrorState message={error} retry={load} /> : null}

      <div className="stats-grid">
        {statCards.map(([label, value]) => (
          <article key={label}>
            <span>{label}</span>
            <strong>{value ?? 0}</strong>
          </article>
        ))}
      </div>

      <section className="admin-section">
        <div className="section-heading"><div><p className="eyebrow">Mock payments</p><h2>Transaction overview</h2></div></div>
        {transactionStats ? <div className="stats-grid"><article><span>Total</span><strong>{transactionStats.total}</strong></article><article><span>Completed</span><strong>{transactionStats.completed}</strong></article><article><span>Failed</span><strong>{transactionStats.failed}</strong></article><article><span>Artwork</span><strong>{transactionStats.artwork}</strong></article><article><span>Passes</span><strong>{transactionStats.passes}</strong></article></div> : null}
        {transactions.length ? <div className="application-list">{transactions.map((item) => <article className="application-row" key={item._id}><span><strong>{item.artwork?.title || item.exhibition?.title || 'Mock payment'}</strong><small>{item.buyer?.email}</small></span><span className={`status-pill status-${item.status}`}>{item.status}</span><small>{item.type} · {item.amountPaise / 100} INR</small></article>)}</div> : <div className="admin-empty">No transactions.</div>}
      </section>

      <section className="admin-section">
        <div className="section-heading"><div><p className="eyebrow">Payout management</p><h2>Simulated payout requests</h2></div></div>
        {payouts.length ? <div className="application-list">{payouts.map((item) => <article className="application-row" key={item._id}><span><strong>{item.artist?.name}</strong><small>{item.artist?.email}</small></span><span className={`status-pill status-${item.status}`}>{item.status}</span><small>{item.amountPaise / 100} INR</small>{item.status === 'pending' ? <button className="text-button" onClick={() => reviewPayout(item, 'processing')}>Process</button> : null}{item.status === 'processing' ? <><button className="text-button" onClick={() => reviewPayout(item, 'completed')}>Complete</button><button className="reject-button" onClick={() => reviewPayout(item, 'rejected')}>Reject</button></> : null}</article>)}</div> : <div className="admin-empty">No payout requests.</div>}
      </section>

      <div className="admin-tools">
        <label>
          <span>Search applicants</span>
          <input
            type="search"
            value={search}
            placeholder="Name, email, location..."
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label>
          <span>Application status</span>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </label>
      </div>

      <div className="admin-content">
        <div>
          <ApplicationList
            role="artist"
            applications={applications}
            search={search}
            statusFilter={statusFilter}
            selectedId={selected?._id}
            onSelect={selectApplication}
          />
          <ApplicationList
            role="event_lister"
            applications={applications}
            search={search}
            statusFilter={statusFilter}
            selectedId={selected?._id}
            onSelect={selectApplication}
          />
        </div>

        <RejectionModal
          open={Boolean(payoutRejectionTarget)}
          title="Reject payout"
          description="Provide a clear reason for rejecting this payout."
          confirmLabel="Reject payout"
          onCancel={() => setPayoutRejectionTarget(null)}
          onConfirm={async (reason) => {
            await submitPayoutReview(
              payoutRejectionTarget,
              'rejected',
              reason,
            );
            setPayoutRejectionTarget(null);
          }}
        />

        <ConfirmationModal
          open={Boolean(payoutConfirmation)}
          title={`Confirm payout ${payoutConfirmation?.status}?`}
          description="This updates the simulated payout status."
          confirmLabel={`Set ${payoutConfirmation?.status}`}
          onCancel={() => setPayoutConfirmation(null)}
          onConfirm={async () => {
            await submitPayoutReview(
              payoutConfirmation.payout,
              payoutConfirmation.status,
            );
            setPayoutConfirmation(null);
          }}
        />
        {detailLoading ? (
          <LoadingState label="Loading application" />
        ) : (
          <ApplicationDetail
            application={detail}
            onReview={review}
            busy={busy}
            notice={notice}
          />
        )}
      </div>
    </section>
  );
}
