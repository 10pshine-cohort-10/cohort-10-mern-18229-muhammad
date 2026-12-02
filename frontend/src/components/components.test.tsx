import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { buildAuth, buildNote, renderWithProviders } from '../test-utils';
import { Alert } from './Alert';
import { ErrorBoundary } from './ErrorBoundary';
import { Layout } from './Layout';
import { NoteCard } from './NoteCard';
import { ProtectedRoute, PublicOnlyRoute } from './RouteGuards';

describe('NoteCard', () => {
  it('renders the note and fires callbacks', async () => {
    const note = buildNote({ pinned: true });
    const onTogglePin = jest.fn();
    const onDelete = jest.fn();
    renderWithProviders(<NoteCard note={note} onTogglePin={onTogglePin} onDelete={onDelete} />);

    expect(screen.getByRole('link', { name: 'Shopping list' })).toHaveAttribute('href', '/notes/1');
    expect(screen.getByRole('button', { name: 'Unpin Shopping list' })).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(screen.getByRole('button', { name: 'Unpin Shopping list' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete Shopping list' }));

    expect(onTogglePin).toHaveBeenCalledWith(note);
    expect(onDelete).toHaveBeenCalledWith(note);
  });
});

describe('Alert', () => {
  it('renders nothing without a message', () => {
    const { container } = render(<Alert message={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders success alerts as status', () => {
    render(<Alert message="Saved" variant="success" />);
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('ErrorBoundary', () => {
  function Boom(): ReactElement {
    throw new Error('render failure');
  }

  it('shows a fallback when a child throws', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument();
    spy.mockRestore();
  });
});

describe('Route guards', () => {
  const renderGuarded = (auth = buildAuth(), route = '/private') =>
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={[route]}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/private" element={<p>private content</p>} />
            </Route>
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<p>login form</p>} />
            </Route>
            <Route path="/" element={<p>dashboard</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

  it('shows protected content to logged-in users', () => {
    renderGuarded();
    expect(screen.getByText('private content')).toBeInTheDocument();
  });

  it('redirects anonymous users to login', () => {
    renderGuarded(buildAuth({ user: null }));
    expect(screen.getByText('login form')).toBeInTheDocument();
  });

  it('shows a spinner while the session is being checked', () => {
    renderGuarded(buildAuth({ user: null, initializing: true }));
    expect(screen.getByRole('status')).toHaveTextContent('Checking your session');
  });

  it('sends logged-in users away from the login page', () => {
    renderGuarded(buildAuth(), '/login');
    expect(screen.getByText('dashboard')).toBeInTheDocument();
  });

  it('shows a spinner on public pages while checking the session', () => {
    renderGuarded(buildAuth({ user: null, initializing: true }), '/login');
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});

describe('Layout', () => {
  it('shows navigation and logs out', async () => {
    const auth = buildAuth();
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={['/']}>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<p>page body</p>} />
            </Route>
            <Route path="/login" element={<p>login screen</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(screen.getByText('page body')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute('href', '/profile');
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect(auth.logout).toHaveBeenCalled();
    expect(await screen.findByText('login screen')).toBeInTheDocument();
  });
});
