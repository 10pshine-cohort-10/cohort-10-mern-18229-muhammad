import { useState } from 'react';
import type { ChangeEvent, FormEvent, ReactElement } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api/client';
import { Alert } from '../components/Alert';
import { useAuth } from '../hooks/useAuth';

interface SignupForm {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

/** Client-side checks mirroring the API rules, for instant feedback. */
export const validateSignup = (form: SignupForm): string | null => {
  if (form.name.trim().length < 2) return 'Name must be at least 2 characters';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return 'A valid email is required';
  if (form.password.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
    return 'Password must contain a letter and a number';
  }
  if (form.password !== form.confirmPassword) return 'Passwords do not match';
  return null;
};

export function SignupPage(): ReactElement {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<SignupForm>({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field: keyof SignupForm) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const validationError = validateSignup(form);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await signup({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Sign up failed'));
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand" aria-hidden="true">✎</div>
        <h1>Create your account</h1>
        <p className="muted">Start writing notes in seconds.</p>
        <Alert message={error} onDismiss={() => setError(null)} />
        <form onSubmit={(e) => void handleSubmit(e)} noValidate>
          <label className="field">
            <span>Name</span>
            <input type="text" autoComplete="name" value={form.name} onChange={update('name')} required />
          </label>
          <label className="field">
            <span>Email</span>
            <input type="email" autoComplete="email" value={form.email} onChange={update('email')} required />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={update('password')}
              required
            />
            <small className="muted">At least 8 characters, with a letter and a number.</small>
          </label>
          <label className="field">
            <span>Confirm password</span>
            <input
              type="password"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={update('confirmPassword')}
              required
            />
          </label>
          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Sign up'}
          </button>
        </form>
        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
