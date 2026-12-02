import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { notesApi } from '../api/notesApi';
import { useNotesSocket } from '../hooks/useNotesSocket';
import { buildNote, renderWithProviders } from '../test-utils';
import type { Note, NotesPage } from '../types';
import { downloadNotesFile } from '../utils/notesFile';
import { DashboardPage } from './DashboardPage';

jest.mock('../api/notesApi');
jest.mock('../hooks/useNotesSocket');
jest.mock('../utils/notesFile', () => ({
  ...jest.requireActual<typeof import('../utils/notesFile')>('../utils/notesFile'),
  downloadNotesFile: jest.fn(),
}));

const mockedNotesApi = jest.mocked(notesApi);

const page = (notes: Note[], overrides: Partial<NotesPage['pagination']> = {}): NotesPage => ({
  notes,
  pagination: { page: 1, limit: 12, total: notes.length, totalPages: 1, ...overrides },
});

describe('DashboardPage', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockedNotesApi.list.mockResolvedValue(
      page([buildNote(), buildNote({ id: 2, title: 'Work', pinned: true, content: '' })]),
    );
  });

  it('lists the user’s notes with previews', async () => {
    renderWithProviders(<DashboardPage />);

    expect(await screen.findByText('Shopping list')).toBeInTheDocument();
    expect(screen.getByText('Milk and eggs')).toBeInTheDocument();
    expect(screen.getByText('No content')).toBeInTheDocument();
    expect(screen.getByText(/Hi Jane, you have 2 notes/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+ New note' })).toHaveAttribute('href', '/notes/new');
    expect(mockedNotesApi.list).toHaveBeenCalledWith(
      expect.objectContaining({ search: '', pinned: 'all', sortBy: 'updatedAt', order: 'desc', page: 1 }),
    );
  });

  it('shows an empty state for new users', async () => {
    mockedNotesApi.list.mockResolvedValue(page([]));
    renderWithProviders(<DashboardPage />);
    expect(await screen.findByText('You don’t have any notes yet.'.replace('’', "'"))).toBeInTheDocument();
  });

  it('passes search, filter and sort to the API', async () => {
    renderWithProviders(<DashboardPage />);
    await screen.findByText('Shopping list');

    await userEvent.type(screen.getByLabelText('Search notes'), 'milk');
    await userEvent.selectOptions(screen.getByLabelText('Filter notes'), 'pinned');
    await userEvent.selectOptions(screen.getByLabelText('Sort notes'), 'title:asc');

    await waitFor(() =>
      expect(mockedNotesApi.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'milk', pinned: 'pinned', sortBy: 'title', order: 'asc' }),
      ),
    );
  });

  it('shows a filtered empty state', async () => {
    renderWithProviders(<DashboardPage />);
    await screen.findByText('Shopping list');
    mockedNotesApi.list.mockResolvedValue(page([]));

    await userEvent.type(screen.getByLabelText('Search notes'), 'zzz');

    expect(await screen.findByText('No notes match your search.')).toBeInTheDocument();
  });

  it('pins and deletes notes', async () => {
    mockedNotesApi.update.mockResolvedValue(buildNote({ pinned: true }));
    mockedNotesApi.remove.mockResolvedValue();
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(true);
    renderWithProviders(<DashboardPage />);
    await screen.findByText('Shopping list');

    await userEvent.click(screen.getByRole('button', { name: 'Pin Shopping list' }));
    expect(mockedNotesApi.update).toHaveBeenCalledWith(1, { pinned: true });

    await userEvent.click(screen.getByRole('button', { name: 'Delete Shopping list' }));
    expect(confirm).toHaveBeenCalled();
    expect(mockedNotesApi.remove).toHaveBeenCalledWith(1);
    expect(await screen.findByText('Note deleted')).toBeInTheDocument();
    confirm.mockRestore();
  });

  it('does not delete when the user cancels', async () => {
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
    renderWithProviders(<DashboardPage />);
    await screen.findByText('Shopping list');

    await userEvent.click(screen.getByRole('button', { name: 'Delete Shopping list' }));

    expect(mockedNotesApi.remove).not.toHaveBeenCalled();
    confirm.mockRestore();
  });

  it('shows an error when loading fails', async () => {
    mockedNotesApi.list.mockRejectedValue(new Error('Server down'));
    renderWithProviders(<DashboardPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Server down');
  });

  it('paginates', async () => {
    mockedNotesApi.list.mockResolvedValue(page([buildNote()], { total: 30, totalPages: 3 }));
    renderWithProviders(<DashboardPage />);
    await screen.findByText('Page 1 of 3');

    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    await waitFor(() => expect(mockedNotesApi.list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 })));
  });

  it('exports notes', async () => {
    const data = { version: 1, exportedAt: '', notes: [] };
    mockedNotesApi.exportAll.mockResolvedValue(data);
    renderWithProviders(<DashboardPage />);
    await screen.findByText('Shopping list');

    await userEvent.click(screen.getByRole('button', { name: 'Export' }));

    await waitFor(() => expect(downloadNotesFile).toHaveBeenCalledWith(data));
  });

  it('imports notes from a JSON file', async () => {
    mockedNotesApi.importMany.mockResolvedValue(2);
    renderWithProviders(<DashboardPage />);
    await screen.findByText('Shopping list');

    const file = new File([JSON.stringify({ notes: [{ title: 'A' }, { title: 'B' }] })], 'notes.json', {
      type: 'application/json',
    });
    Object.defineProperty(file, 'text', { value: () => Promise.resolve(JSON.stringify({ notes: [{ title: 'A' }, { title: 'B' }] })) });
    fireEvent.change(screen.getByTestId('import-input'), { target: { files: [file] } });

    expect(await screen.findByText('Imported 2 notes')).toBeInTheDocument();
    expect(mockedNotesApi.importMany).toHaveBeenCalledWith([
      { title: 'A', content: '', pinned: false },
      { title: 'B', content: '', pinned: false },
    ]);
  });

  it('shows an error for an invalid import file', async () => {
    renderWithProviders(<DashboardPage />);
    await screen.findByText('Shopping list');

    const file = new File(['oops'], 'bad.json');
    Object.defineProperty(file, 'text', { value: () => Promise.resolve('oops') });
    fireEvent.change(screen.getByTestId('import-input'), { target: { files: [file] } });

    expect(await screen.findByRole('alert')).toHaveTextContent('The file is not valid JSON');
    expect(mockedNotesApi.importMany).not.toHaveBeenCalled();
  });

  it('reloads when a real-time event arrives', async () => {
    renderWithProviders(<DashboardPage />);
    await screen.findByText('Shopping list');
    const calls = mockedNotesApi.list.mock.calls.length;

    const onChange = jest.mocked(useNotesSocket).mock.calls.at(-1)?.[1];
    expect(jest.mocked(useNotesSocket).mock.calls.at(-1)?.[0]).toBe('test-token');
    await act(async () => {
      onChange?.();
    });

    expect(mockedNotesApi.list.mock.calls.length).toBeGreaterThan(calls);
  });
});
