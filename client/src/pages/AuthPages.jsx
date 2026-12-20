import { useEffect, useRef, useState } from 'react';
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function AuthLayout({ eyebrow, title, children }) {
  return (
    <section className="auth-page">
      <div className="auth-panel">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {children}
      </div>
      <div className="auth-art">
        <span>A</span>
        <p>Collect thoughtfully. Create freely.</p>
      </div>
    </section>
  );
}

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);

  useEffect(() => {
    if (user && !submittedRef.current) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const submit = async (event) => {
    event.preventDefault();
    submittedRef.current = true;
    setError('');
    setSubmitting(true);
    try {
      const account = await login(form);
      const destination = location.state?.from?.pathname;
      navigate(
        destination ||
          (account.role === 'artist'
            ? '/artist/dashboard'
            : account.role === 'customer'
              ? '/dashboard'
              : account.role === 'event_lister'
                ? '/event-lister/dashboard'
                : account.role === 'admin'
                  ? '/admin'
                  : '/'),
        { replace: true },
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout eyebrow="Welcome back" title="Sign in to Atelier">
      <form className="auth-form" onSubmit={submit}>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <label>
          <span>Email address</span>
          <input
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
        </label>
        <label>
          <span>Password</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
        </label>
        <button className="primary-button" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="auth-switch">
        New to Atelier? <Link to="/register">Create an account</Link>
      </p>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const requestedRole = params.get('role');
  const initialRole =
    requestedRole === 'artist' || requestedRole === 'event_lister'
      ? requestedRole
      : 'customer';
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: initialRole,
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);

  useEffect(() => {
    if (user && !submittedRef.current) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const submit = async (event) => {
    event.preventDefault();
    submittedRef.current = true;
    setError('');
    setSubmitting(true);
    try {
      const account = await register(form);
      navigate(
        account.role === 'artist'
          ? '/artist/dashboard'
          : account.role === 'customer'
            ? '/dashboard'
            : account.role === 'event_lister'
              ? '/event-lister/dashboard'
              : '/',
        { replace: true },
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout eyebrow="Join the community" title="Create your Atelier account">
      <form className="auth-form" onSubmit={submit}>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <label>
          <span>Name</span>
          <input
            autoComplete="name"
            required
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
        </label>
        <label>
          <span>Email address</span>
          <input
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
        </label>
        <label>
          <span>Password</span>
          <input
            type="password"
            autoComplete="new-password"
            minLength="8"
            required
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          <small>8+ characters with uppercase, lowercase, and a number.</small>
        </label>
        <label>
          <span>I am joining as</span>
          <select
            value={form.role}
            onChange={(event) => setForm({ ...form, role: event.target.value })}
          >
            <option value="customer">Art collector</option>
            <option value="artist">Artist</option>
            <option value="event_lister">Event lister</option>
          </select>
        </label>
        <button className="primary-button" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
