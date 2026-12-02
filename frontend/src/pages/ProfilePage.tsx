import { useState } from 'react';
import type { FormEvent, ReactElement } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/authApi';
import { getErrorMessage } from '../api/client';
import { Alert } from '../components/Alert';
import { useAuth } from '../hooks/useAuth';
import { formatDate } from '../utils/format';

export function ProfilePage(): ReactElement | null {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!user) {
    return null;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters');
      return;
    }
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      updateUser(await authApi.updateProfile(name.trim()));
      setSuccess('Profile updated');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update your profile'));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async (): Promise<void> => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <section className="profile-page">
      <h1>Your profile</h1>
      <div className="card profile-card">
        <div className="profile-header">
          <span className="avatar avatar-lg" aria-hidden="true">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <div>
            <h2>{user.name}</h2>
            <p className="muted">{user.email}</p>
          </div>
        </div>
        <dl className="profile-details">
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Member since</dt>
            <dd>{formatDate(user.createdAt)}</dd>
          </div>
        </dl>
      </div>

      <div className="card">
        <h2>Edit details</h2>
        <Alert message={error} onDismiss={() => setError(null)} />
        <Alert message={success} variant="success" onDismiss={() => setSuccess(null)} />
        <form onSubmit={(e) => void handleSubmit(e)} className="inline-form">
          <label className="field">
            <span>Name</span>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
          </label>
          <button type="submit" className="btn btn-primary" disabled={saving || name.trim() === user.name}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </form>
      </div>

      <button type="button" className="btn btn-danger" onClick={() => void handleLogout()}>
        Log out
      </button>
    </section>
  );
}
