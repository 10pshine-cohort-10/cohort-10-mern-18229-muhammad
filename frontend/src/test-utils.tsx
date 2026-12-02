import { render } from '@testing-library/react';
import type { RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';
import type { AuthContextValue } from './context/AuthContext';
import type { Note, User } from './types';

export const testUser: User = {
  id: 1,
  name: 'Jane Doe',
  email: 'jane@example.com',
  createdAt: '2026-01-15T10:00:00.000Z',
  updatedAt: '2026-01-15T10:00:00.000Z',
};

export const buildNote = (overrides: Partial<Note> = {}): Note => ({
  id: 1,
  title: 'Shopping list',
  content: '<p>Milk and <strong>eggs</strong></p>',
  pinned: false,
  createdAt: '2026-02-01T09:00:00.000Z',
  updatedAt: '2026-02-02T09:00:00.000Z',
  ...overrides,
});

export const buildAuth = (overrides: Partial<AuthContextValue> = {}): AuthContextValue => ({
  user: testUser,
  token: 'test-token',
  initializing: false,
  login: jest.fn().mockResolvedValue(undefined),
  signup: jest.fn().mockResolvedValue(undefined),
  logout: jest.fn().mockResolvedValue(undefined),
  updateUser: jest.fn(),
  ...overrides,
});

interface RenderOptions {
  auth?: AuthContextValue;
  /** Initial URL. */
  route?: string;
  /** Route pattern the element is mounted at (for useParams). */
  path?: string;
}

/**
 * Renders a page inside a router with a fake auth context. Every other path
 * renders a marker so tests can assert on navigation.
 */
export const renderWithProviders = (
  ui: ReactElement,
  { auth = buildAuth(), route = '/', path = '/' }: RenderOptions = {},
): RenderResult & { auth: AuthContextValue } => {
  const result = render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          <Route path={path} element={ui} />
          <Route path="*" element={<div data-testid="location">navigated</div>} />
          <Route path="/" element={<div data-testid="location">home</div>} />
          <Route path="/login" element={<div data-testid="location">login</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
  return { ...result, auth };
};
