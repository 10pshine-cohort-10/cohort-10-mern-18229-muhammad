import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { authApi } from '../api/authApi';
import { buildAuth, renderWithProviders, testUser } from '../test-utils';
import { ProfilePage } from './ProfilePage';

jest.mock('../api/authApi');
const mockedAuthApi = jest.mocked(authApi);

describe('ProfilePage', () => {
  beforeEach(() => jest.resetAllMocks());

  it('shows the user details', () => {
    renderWithProviders(<ProfilePage />, { route: '/profile', path: '/profile' });
    expect(screen.getByRole('heading', { name: 'Jane Doe' })).toBeInTheDocument();
    expect(screen.getAllByText('jane@example.com')).toHaveLength(2);
    expect(screen.getByText('Member since')).toBeInTheDocument();
  });

  it('updates the name', async () => {
    const updated = { ...testUser, name: 'Jane Smith' };
    mockedAuthApi.updateProfile.mockResolvedValue(updated);
    const auth = buildAuth();
    renderWithProviders(<ProfilePage />, { auth, route: '/profile', path: '/profile' });

    const save = screen.getByRole('button', { name: 'Save changes' });
    expect(save).toBeDisabled();

    await userEvent.clear(screen.getByLabelText('Name'));
    await userEvent.type(screen.getByLabelText('Name'), 'Jane Smith');
    await userEvent.click(save);

    expect(mockedAuthApi.updateProfile).toHaveBeenCalledWith('Jane Smith');
    expect(auth.updateUser).toHaveBeenCalledWith(updated);
    expect(await screen.findByText('Profile updated')).toBeInTheDocument();
  });

  it('validates the name and shows API errors', async () => {
    mockedAuthApi.updateProfile.mockRejectedValue(new Error('Server error'));
    renderWithProviders(<ProfilePage />, { route: '/profile', path: '/profile' });
    const input = screen.getByLabelText('Name');

    await userEvent.clear(input);
    await userEvent.type(input, 'J');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Name must be at least 2 characters');

    await userEvent.type(input, 'ane B');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Server error');
  });

  it('logs the user out', async () => {
    const auth = buildAuth();
    renderWithProviders(<ProfilePage />, { auth, route: '/profile', path: '/profile' });

    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect(auth.logout).toHaveBeenCalled();
    expect(await screen.findByTestId('location')).toHaveTextContent('login');
  });

  it('renders nothing without a user', () => {
    const { container } = renderWithProviders(<ProfilePage />, {
      auth: buildAuth({ user: null }),
      route: '/profile',
      path: '/profile',
    });
    expect(container).toBeEmptyDOMElement();
  });
});
