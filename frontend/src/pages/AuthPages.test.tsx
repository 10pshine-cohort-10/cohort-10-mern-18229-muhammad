import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders } from 'axios';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { buildAuth, renderWithProviders } from '../test-utils';
import { LoginPage } from './LoginPage';
import { SignupPage, validateSignup } from './SignupPage';

const apiError = (message: string): AxiosError => {
  const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
  return new AxiosError('fail', 'ERR', config, undefined, {
    status: 401,
    data: { message },
    statusText: '',
    headers: {},
    config,
  } as AxiosResponse);
};

describe('LoginPage', () => {
  it('logs in and redirects to the dashboard', async () => {
    const auth = buildAuth({ user: null });
    renderWithProviders(<LoginPage />, { auth, route: '/login', path: '/login' });

    const submit = screen.getByRole('button', { name: 'Log in' });
    expect(submit).toBeDisabled();

    await userEvent.type(screen.getByLabelText('Email'), ' jane@example.com ');
    await userEvent.type(screen.getByLabelText('Password'), 'Secret123');
    await userEvent.click(submit);

    expect(auth.login).toHaveBeenCalledWith({ email: 'jane@example.com', password: 'Secret123' });
    expect(await screen.findByTestId('location')).toHaveTextContent('home');
  });

  it('shows the API error on failure', async () => {
    const auth = buildAuth({ user: null, login: jest.fn().mockRejectedValue(apiError('Invalid email or password')) });
    renderWithProviders(<LoginPage />, { auth, route: '/login', path: '/login' });

    await userEvent.type(screen.getByLabelText('Email'), 'jane@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('validateSignup', () => {
  const valid = { name: 'Jane', email: 'jane@example.com', password: 'Secret123', confirmPassword: 'Secret123' };

  it.each([
    [{ name: 'J' }, 'Name must be at least 2 characters'],
    [{ email: 'nope' }, 'A valid email is required'],
    [{ password: 'Ab1', confirmPassword: 'Ab1' }, 'Password must be at least 8 characters'],
    [{ password: 'abcdefgh', confirmPassword: 'abcdefgh' }, 'Password must contain a letter and a number'],
    [{ confirmPassword: 'Different1' }, 'Passwords do not match'],
  ])('rejects %o', (override, message) => {
    expect(validateSignup({ ...valid, ...override })).toBe(message);
  });

  it('accepts a valid form', () => {
    expect(validateSignup(valid)).toBeNull();
  });
});

describe('SignupPage', () => {
  const fill = async (password = 'Secret123', confirm = 'Secret123'): Promise<void> => {
    await userEvent.type(screen.getByLabelText('Name'), 'Jane Doe');
    await userEvent.type(screen.getByLabelText('Email'), 'jane@example.com');
    // The password label also contains the strength hint.
    await userEvent.type(screen.getByLabelText(/^Password/), password);
    await userEvent.type(screen.getByLabelText('Confirm password'), confirm);
    await userEvent.click(screen.getByRole('button', { name: 'Sign up' }));
  };

  it('signs up and redirects', async () => {
    const auth = buildAuth({ user: null });
    renderWithProviders(<SignupPage />, { auth, route: '/signup', path: '/signup' });

    await fill();

    expect(auth.signup).toHaveBeenCalledWith({ name: 'Jane Doe', email: 'jane@example.com', password: 'Secret123' });
    expect(await screen.findByTestId('location')).toHaveTextContent('home');
  });

  it('shows client-side validation errors without calling the API', async () => {
    const auth = buildAuth({ user: null });
    renderWithProviders(<SignupPage />, { auth, route: '/signup', path: '/signup' });

    await fill('Secret123', 'Mismatch1');

    expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match');
    expect(auth.signup).not.toHaveBeenCalled();
  });

  it('shows server errors', async () => {
    const auth = buildAuth({ user: null, signup: jest.fn().mockRejectedValue(apiError('Email already exists')) });
    renderWithProviders(<SignupPage />, { auth, route: '/signup', path: '/signup' });

    await fill();

    expect(await screen.findByRole('alert')).toHaveTextContent('Email already exists');
  });
});
