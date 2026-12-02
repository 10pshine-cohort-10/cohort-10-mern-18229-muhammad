import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { authApi } from '../api/authApi';
import { SESSION_EXPIRED_EVENT, tokenStorage } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { testUser } from '../test-utils';
import { AuthProvider } from './AuthContext';

jest.mock('../api/authApi');
const mockedAuthApi = jest.mocked(authApi);

function Probe(): ReactElement {
  const { user, initializing, login, signup, logout } = useAuth();
  return (
    <div>
      <span data-testid="state">{initializing ? 'loading' : user ? `user:${user.name}` : 'anonymous'}</span>
      <button type="button" onClick={() => void login({ email: 'a', password: 'b' })}>login</button>
      <button type="button" onClick={() => void signup({ name: 'n', email: 'a', password: 'b' })}>signup</button>
      <button type="button" onClick={() => void logout()}>logout</button>
    </div>
  );
}

const renderProvider = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );

describe('AuthProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.resetAllMocks();
  });

  it('starts anonymous without a stored token', () => {
    renderProvider();
    expect(screen.getByTestId('state')).toHaveTextContent('anonymous');
    expect(mockedAuthApi.me).not.toHaveBeenCalled();
  });

  it('restores the session from a stored token', async () => {
    tokenStorage.set('stored');
    mockedAuthApi.me.mockResolvedValue(testUser);
    renderProvider();
    expect(screen.getByTestId('state')).toHaveTextContent('loading');
    expect(await screen.findByText('user:Jane Doe')).toBeInTheDocument();
  });

  it('drops an invalid stored token', async () => {
    tokenStorage.set('bad');
    mockedAuthApi.me.mockRejectedValue(new Error('401'));
    renderProvider();
    expect(await screen.findByText('anonymous')).toBeInTheDocument();
    expect(tokenStorage.get()).toBeNull();
  });

  it('logs in, stores the token and logs out', async () => {
    mockedAuthApi.login.mockResolvedValue({ token: 'new-token', user: testUser });
    mockedAuthApi.logout.mockRejectedValue(new Error('network'));
    renderProvider();

    await userEvent.click(screen.getByText('login'));
    expect(await screen.findByText('user:Jane Doe')).toBeInTheDocument();
    expect(tokenStorage.get()).toBe('new-token');

    await userEvent.click(screen.getByText('logout'));
    // Local logout succeeds even if the API call fails.
    expect(await screen.findByText('anonymous')).toBeInTheDocument();
    expect(tokenStorage.get()).toBeNull();
  });

  it('signs up and starts a session', async () => {
    mockedAuthApi.signup.mockResolvedValue({ token: 'tok', user: testUser });
    renderProvider();
    await userEvent.click(screen.getByText('signup'));
    expect(await screen.findByText('user:Jane Doe')).toBeInTheDocument();
  });

  it('logs out when the session-expired event fires', async () => {
    mockedAuthApi.login.mockResolvedValue({ token: 'tok', user: testUser });
    renderProvider();
    await userEvent.click(screen.getByText('login'));
    await screen.findByText('user:Jane Doe');

    act(() => {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    });
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('anonymous'));
  });

  it('useAuth throws outside the provider', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Probe />)).toThrow('useAuth must be used inside <AuthProvider>');
    spy.mockRestore();
  });
});
