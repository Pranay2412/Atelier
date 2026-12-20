export function LoadingState({ label = 'Loading' }) {
  return (
    <div className="state-message" role="status">
      <span className="loader" />
      <p>{label}…</p>
    </div>
  );
}

export function ErrorState({ message, retry }) {
  return (
    <div className="state-message error" role="alert">
      <p>{message}</p>
      {retry ? (
        <button className="text-button" type="button" onClick={retry}>
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({ title, message }) {
  return (
    <div className="state-message empty">
      <h2>{title}</h2>
      <p>{message}</p>
    </div>
  );
}
