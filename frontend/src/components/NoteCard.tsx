import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import type { Note } from '../types';
import { formatDate, htmlToText, truncate } from '../utils/format';

interface NoteCardProps {
  note: Note;
  onTogglePin: (note: Note) => void;
  onDelete: (note: Note) => void;
}

export function NoteCard({ note, onTogglePin, onDelete }: NoteCardProps): ReactElement {
  const preview = truncate(htmlToText(note.content), 160);

  return (
    <article className={`note-card${note.pinned ? ' is-pinned' : ''}`}>
      <div className="note-card-head">
        <h3 className="note-card-title">
          <Link to={`/notes/${note.id}`}>{note.title}</Link>
        </h3>
        <button
          type="button"
          className={`icon-btn pin-btn${note.pinned ? ' is-active' : ''}`}
          onClick={() => onTogglePin(note)}
          aria-label={note.pinned ? `Unpin ${note.title}` : `Pin ${note.title}`}
          aria-pressed={note.pinned}
          title={note.pinned ? 'Unpin' : 'Pin'}
        >
          📌
        </button>
      </div>
      <p className="note-card-preview">{preview || <em className="muted">No content</em>}</p>
      <div className="note-card-foot">
        <span className="muted small">Updated {formatDate(note.updatedAt)}</span>
        <div className="note-card-actions">
          <Link to={`/notes/${note.id}`} className="btn btn-small btn-secondary">
            Edit
          </Link>
          <button
            type="button"
            className="btn btn-small btn-danger-outline"
            onClick={() => onDelete(note)}
            aria-label={`Delete ${note.title}`}
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}
