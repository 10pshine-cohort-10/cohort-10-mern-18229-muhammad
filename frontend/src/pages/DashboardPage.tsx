import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../api/client';
import { notesApi } from '../api/notesApi';
import { Alert } from '../components/Alert';
import { NoteCard } from '../components/NoteCard';
import { Spinner } from '../components/Spinner';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { useNotesSocket } from '../hooks/useNotesSocket';
import type { Note, Pagination, PinnedFilter, SortBy, SortOrder } from '../types';
import { downloadNotesFile, parseNotesFile } from '../utils/notesFile';

const PAGE_SIZE = 12;

type SortOption = `${SortBy}:${SortOrder}`;

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'updatedAt:desc', label: 'Recently updated' },
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'createdAt:asc', label: 'Oldest first' },
  { value: 'title:asc', label: 'Title A–Z' },
  { value: 'title:desc', label: 'Title Z–A' },
];

export function DashboardPage(): ReactElement {
  const { user, token } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [pinned, setPinned] = useState<PinnedFilter>('all');
  const [sort, setSort] = useState<SortOption>('updatedAt:desc');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadNotes = useCallback(async (): Promise<void> => {
    const [sortBy, order] = sort.split(':') as [SortBy, SortOrder];
    try {
      const result = await notesApi.list({
        search: debouncedSearch.trim(),
        pinned,
        sortBy,
        order,
        page,
        limit: PAGE_SIZE,
      });
      setNotes(result.notes);
      setPagination(result.pagination);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load your notes'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, pinned, sort, page]);

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);

  // Reset to the first page whenever the filters change.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, pinned, sort]);

  // Live updates from other tabs/devices.
  useNotesSocket(token, () => void loadNotes());

  const handleTogglePin = async (note: Note): Promise<void> => {
    try {
      await notesApi.update(note.id, { pinned: !note.pinned });
      await loadNotes();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update the note'));
    }
  };

  const handleDelete = async (note: Note): Promise<void> => {
    if (!window.confirm(`Delete "${note.title}"? This cannot be undone.`)) {
      return;
    }
    try {
      await notesApi.remove(note.id);
      setSuccess('Note deleted');
      // Step back a page if we just deleted the last note on this page.
      if (notes.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await loadNotes();
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not delete the note'));
    }
  };

  const handleExport = async (): Promise<void> => {
    try {
      downloadNotesFile(await notesApi.exportAll());
    } catch (err) {
      setError(getErrorMessage(err, 'Export failed'));
    }
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    try {
      const imported = await notesApi.importMany(parseNotesFile(await file.text()));
      setSuccess(`Imported ${imported} note${imported === 1 ? '' : 's'}`);
      await loadNotes();
    } catch (err) {
      setError(getErrorMessage(err, 'Import failed'));
    }
  };

  const hasFilters = debouncedSearch.trim() !== '' || pinned !== 'all';

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>My Notes</h1>
          <p className="muted">
            Hi {user?.name.split(' ')[0]}, you have {pagination?.total ?? 0} note
            {pagination?.total === 1 ? '' : 's'}
            {hasFilters ? ' matching your filters' : ''}.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}>
            Import
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => void handleExport()}>
            Export
          </button>
          <Link to="/notes/new" className="btn btn-primary">
            + New note
          </Link>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            hidden
            data-testid="import-input"
            onChange={(e) => void handleImport(e)}
          />
        </div>
      </div>

      <div className="filters">
        <input
          type="search"
          className="search-input"
          placeholder="Search notes…"
          aria-label="Search notes"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select aria-label="Filter notes" value={pinned} onChange={(e) => setPinned(e.target.value as PinnedFilter)}>
          <option value="all">All notes</option>
          <option value="pinned">Pinned</option>
          <option value="unpinned">Not pinned</option>
        </select>
        <select aria-label="Sort notes" value={sort} onChange={(e) => setSort(e.target.value as SortOption)}>
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <Alert message={error} onDismiss={() => setError(null)} />
      <Alert message={success} variant="success" onDismiss={() => setSuccess(null)} />

      {loading && <Spinner label="Loading notes…" />}

      {!loading && notes.length === 0 && (
        <div className="empty-state">
          {hasFilters ? (
            <p>No notes match your search.</p>
          ) : (
            <>
              <p>You don&apos;t have any notes yet.</p>
              <Link to="/notes/new" className="btn btn-primary">
                Create your first note
              </Link>
            </>
          )}
        </div>
      )}

      {!loading && notes.length > 0 && (
        <div className="notes-grid">
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onTogglePin={(n) => void handleTogglePin(n)}
              onDelete={(n) => void handleDelete(n)}
            />
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <nav className="pager" aria-label="Pagination">
          <button type="button" className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </section>
  );
}
