import { useEffect, useState } from 'react';
import type { FormEvent, ReactElement } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getErrorMessage } from '../api/client';
import { notesApi } from '../api/notesApi';
import { Alert } from '../components/Alert';
import { RichTextEditor } from '../components/RichTextEditor';
import { Spinner } from '../components/Spinner';
import type { NoteInput } from '../types';

const EMPTY_NOTE: NoteInput = { title: '', content: '', pinned: false };

export function NoteEditorPage(): ReactElement {
  const { id } = useParams<{ id: string }>();
  const noteId = id ? Number(id) : null;
  const isEditing = noteId !== null;
  const navigate = useNavigate();

  const [note, setNote] = useState<NoteInput>(EMPTY_NOTE);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (noteId === null) {
      return undefined;
    }
    let cancelled = false;
    const load = async (): Promise<void> => {
      try {
        if (!Number.isInteger(noteId) || noteId <= 0) {
          throw new Error('Note not found');
        }
        const existing = await notesApi.get(noteId);
        if (!cancelled) {
          setNote({ title: existing.title, content: existing.content, pinned: existing.pinned });
        }
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load the note'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [noteId]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!note.title.trim()) {
      setError('Title is required');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload: NoteInput = { ...note, title: note.title.trim() };
      if (isEditing) {
        await notesApi.update(noteId, payload);
      } else {
        await notesApi.create(payload);
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the note'));
      setSaving(false);
    }
  };

  if (loading) {
    return <Spinner label="Loading note…" />;
  }

  return (
    <section className="editor-page">
      <h1>{isEditing ? 'Edit note' : 'New note'}</h1>
      <Alert message={error} onDismiss={() => setError(null)} />
      <form onSubmit={(e) => void handleSubmit(e)} className="note-form">
        <input
          className="title-input"
          type="text"
          placeholder="Title"
          aria-label="Title"
          maxLength={200}
          value={note.title}
          onChange={(e) => setNote((prev) => ({ ...prev, title: e.target.value }))}
          autoFocus={!isEditing}
        />
        <RichTextEditor
          value={note.content}
          onChange={(content) => setNote((prev) => ({ ...prev, content }))}
          disabled={saving}
        />
        <label className="checkbox">
          <input
            type="checkbox"
            checked={note.pinned}
            onChange={(e) => setNote((prev) => ({ ...prev, pinned: e.target.checked }))}
          />
          Pin this note to the top
        </label>
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/')} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save note'}
          </button>
        </div>
      </form>
    </section>
  );
}
