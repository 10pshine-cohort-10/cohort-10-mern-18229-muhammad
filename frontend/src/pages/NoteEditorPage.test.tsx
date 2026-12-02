import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { notesApi } from '../api/notesApi';
import { buildNote, renderWithProviders } from '../test-utils';
import { NoteEditorPage } from './NoteEditorPage';

jest.mock('../api/notesApi');
// TipTap needs real browser layout APIs; a textarea stands in for it here.
jest.mock('../components/RichTextEditor', () => ({
  RichTextEditor: ({ value, onChange }: { value: string; onChange: (html: string) => void }): ReactElement => (
    <textarea aria-label="Note content" defaultValue={value} onChange={(e) => onChange(e.target.value)} />
  ),
}));

const mockedNotesApi = jest.mocked(notesApi);

describe('NoteEditorPage', () => {
  beforeEach(() => jest.resetAllMocks());

  it('creates a new note and returns to the dashboard', async () => {
    mockedNotesApi.create.mockResolvedValue(buildNote());
    renderWithProviders(<NoteEditorPage />, { route: '/notes/new', path: '/notes/new' });

    expect(screen.getByRole('heading', { name: 'New note' })).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Title'), '  My note  ');
    await userEvent.type(screen.getByLabelText('Note content'), '<p>Body</p>');
    await userEvent.click(screen.getByLabelText('Pin this note to the top'));
    await userEvent.click(screen.getByRole('button', { name: 'Save note' }));

    expect(mockedNotesApi.create).toHaveBeenCalledWith({ title: 'My note', content: '<p>Body</p>', pinned: true });
    expect(await screen.findByTestId('location')).toHaveTextContent('home');
  });

  it('requires a title', async () => {
    renderWithProviders(<NoteEditorPage />, { route: '/notes/new', path: '/notes/new' });

    await userEvent.click(screen.getByRole('button', { name: 'Save note' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Title is required');
    expect(mockedNotesApi.create).not.toHaveBeenCalled();
  });

  it('loads and updates an existing note', async () => {
    mockedNotesApi.get.mockResolvedValue(buildNote({ id: 5, title: 'Old title' }));
    mockedNotesApi.update.mockResolvedValue(buildNote());
    renderWithProviders(<NoteEditorPage />, { route: '/notes/5', path: '/notes/:id' });

    const title = await screen.findByDisplayValue('Old title');
    expect(screen.getByRole('heading', { name: 'Edit note' })).toBeInTheDocument();
    expect(mockedNotesApi.get).toHaveBeenCalledWith(5);

    await userEvent.clear(title);
    await userEvent.type(title, 'New title');
    await userEvent.click(screen.getByRole('button', { name: 'Save note' }));

    expect(mockedNotesApi.update).toHaveBeenCalledWith(5, {
      title: 'New title',
      content: '<p>Milk and <strong>eggs</strong></p>',
      pinned: false,
    });
  });

  it('shows an error when the note cannot be loaded', async () => {
    mockedNotesApi.get.mockRejectedValue(new Error('Note not found'));
    renderWithProviders(<NoteEditorPage />, { route: '/notes/99', path: '/notes/:id' });
    expect(await screen.findByRole('alert')).toHaveTextContent('Note not found');
  });

  it('rejects an invalid id without calling the API', async () => {
    renderWithProviders(<NoteEditorPage />, { route: '/notes/abc', path: '/notes/:id' });
    expect(await screen.findByRole('alert')).toHaveTextContent('Note not found');
    expect(mockedNotesApi.get).not.toHaveBeenCalled();
  });

  it('shows save errors and stays on the page', async () => {
    mockedNotesApi.create.mockRejectedValue(new Error('Save failed'));
    renderWithProviders(<NoteEditorPage />, { route: '/notes/new', path: '/notes/new' });

    await userEvent.type(screen.getByLabelText('Title'), 'X');
    await userEvent.click(screen.getByRole('button', { name: 'Save note' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Save failed');
    expect(screen.getByRole('button', { name: 'Save note' })).toBeEnabled();
  });

  it('cancel returns to the dashboard without saving', async () => {
    renderWithProviders(<NoteEditorPage />, { route: '/notes/new', path: '/notes/new' });
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByTestId('location')).toHaveTextContent('home');
    expect(mockedNotesApi.create).not.toHaveBeenCalled();
  });
});
