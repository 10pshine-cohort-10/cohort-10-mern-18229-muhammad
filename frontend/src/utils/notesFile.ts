import type { NoteInput, NotesExportFile } from '../types';

/** Triggers a browser download of the exported notes as a JSON file. */
export const downloadNotesFile = (data: NotesExportFile): void => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `notes-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const isNoteInput = (value: unknown): value is NoteInput => {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.title === 'string' && v.title.trim().length > 0;
};

/**
 * Parses an import file. Accepts the app's export format
 * (`{ notes: [...] }`) or a bare array of notes.
 */
export const parseNotesFile = (text: string): NoteInput[] => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('The file is not valid JSON');
  }
  const list: unknown = Array.isArray(parsed) ? parsed : (parsed as { notes?: unknown })?.notes;
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error('No notes found in the file');
  }
  const notes = list.filter(isNoteInput).map((n) => ({
    title: n.title.trim(),
    content: typeof n.content === 'string' ? n.content : '',
    pinned: n.pinned === true,
  }));
  if (notes.length === 0) {
    throw new Error('No valid notes found in the file (each note needs a title)');
  }
  return notes;
};
