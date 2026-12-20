import { formatDate } from '../lib/api.js';

export function VerificationStatusCard({ profile, user, role }) {
  const status = profile.status;
  const approved = status === 'approved';
  const rejected = status === 'rejected';
  const pending = status === 'pending';

  return (
    <section
      id={role === 'artist' ? 'verification' : undefined}
      className={`verification-card verification-${status}`}
    >
      <div className="verification-heading">
        <div>
          <p className="eyebrow">Verification status</p>
          <h2>
            {approved
              ? 'Application approved'
              : rejected
                ? 'Application requires attention'
                : 'Application under review'}
          </h2>
        </div>
        <span className="status-pill">{status}</span>
      </div>

      <div className="verification-progress" aria-label={`Verification status: ${status}`}>
        <span className="complete">Submitted</span>
        <span className={pending || approved || rejected ? 'complete' : ''}>Reviewed</span>
        <span className={approved ? 'complete' : rejected ? 'rejected' : ''}>
          {approved ? 'Approved' : rejected ? 'Not approved' : 'Decision'}
        </span>
      </div>

      {pending ? (
        <p className="verification-message">
          Your application is awaiting administrator review. Restricted
          {role === 'artist' ? ' artist publishing ' : ' event creation '}
          features remain unavailable until approval.
        </p>
      ) : approved ? (
        <p className="verification-message">
          Your profile has been approved. You can now use verified
          {role === 'artist' ? ' artist ' : ' event lister '}
          functionality.
        </p>
      ) : (
        <div className="rejection-message">
          <strong>Reason for rejection</strong>
          <p>{profile.rejectionReason || 'No rejection reason was provided.'}</p>
          <p>
            The current application cannot be resubmitted through this interface.
            Contact the marketplace administrator for next steps.
          </p>
        </div>
      )}

      <dl className="verification-details">
        <dt>Applicant</dt>
        <dd>{user.name}</dd>
        <dt>Submitted</dt>
        <dd>{profile.createdAt ? formatDate(profile.createdAt) : 'Not available'}</dd>
        {profile.reviewedAt ? (
          <>
            <dt>Reviewed</dt>
            <dd>{formatDate(profile.reviewedAt)}</dd>
          </>
        ) : null}
        {profile.reviewedBy?.name ? (
          <>
            <dt>Reviewed by</dt>
            <dd>{profile.reviewedBy.name}</dd>
          </>
        ) : null}
        {approved && profile.approvedAt ? (
          <>
            <dt>Approved on</dt>
            <dd>{formatDate(profile.approvedAt)}</dd>
          </>
        ) : null}
      </dl>
    </section>
  );
}
