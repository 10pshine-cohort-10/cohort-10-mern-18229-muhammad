import { NoteDto, toNoteDto } from '../models/Note';
import { noteRepository, NoteWriteInput } from '../repositories/noteRepository';
import { emitToUser } from '../socket';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';
import { sanitizeNoteHtml } from '../utils/sanitize';
import {
  CreateNoteInput,
  ImportNotesInput,
  ListNotesQuery,
  UpdateNoteInput,
} from '../validators/noteValidators';

export interface PaginatedNotes {
  notes: NoteDto[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface NotesExport {
  version: 1;
  exportedAt: string;
  notes: Pick<NoteDto, 'title' | 'content' | 'pinned' | 'createdAt' | 'updatedAt'>[];
}

const clean = <T extends Partial<NoteWriteInput>>(input: T): T =>
  input.content === undefined ? input : { ...input, content: sanitizeNoteHtml(input.content) };

const getOwnedNote = async (userId: number, noteId: number) => {
  const note = await noteRepository.findByIdForUser(noteId, userId);
  if (!note) {
    // 404 (not 403) so we don't reveal that another user's note exists.
    throw AppError.notFound('Note not found');
  }
  return note;
};

export const noteService = {
  async list(userId: number, query: ListNotesQuery): Promise<PaginatedNotes> {
    const { rows, count } = await noteRepository.findAll({
      userId,
      search: query.search || undefined,
      pinned: query.pinned,
      sortBy: query.sortBy,
      order: query.order,
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
    });
    return {
      notes: rows.map(toNoteDto),
      pagination: {
        page: query.page,
        limit: query.limit,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / query.limit)),
      },
    };
  },

  async getById(userId: number, noteId: number): Promise<NoteDto> {
    return toNoteDto(await getOwnedNote(userId, noteId));
  },

  async create(userId: number, input: CreateNoteInput): Promise<NoteDto> {
    const note = toNoteDto(await noteRepository.create(userId, clean(input)));
    logger.info({ userId, noteId: note.id }, 'Note created');
    emitToUser(userId, 'note:created', note);
    return note;
  },

  async update(userId: number, noteId: number, input: UpdateNoteInput): Promise<NoteDto> {
    const existing = await getOwnedNote(userId, noteId);
    const note = toNoteDto(await noteRepository.update(existing, clean(input)));
    logger.info({ userId, noteId }, 'Note updated');
    emitToUser(userId, 'note:updated', note);
    return note;
  },

  async remove(userId: number, noteId: number): Promise<void> {
    const existing = await getOwnedNote(userId, noteId);
    await noteRepository.delete(existing);
    logger.info({ userId, noteId }, 'Note deleted');
    emitToUser(userId, 'note:deleted', { id: noteId });
  },

  async exportAll(userId: number): Promise<NotesExport> {
    const notes = await noteRepository.findAllForExport(userId);
    logger.info({ userId, count: notes.length }, 'Notes exported');
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      notes: notes.map((n) => ({
        title: n.title,
        content: n.content,
        pinned: n.pinned,
        createdAt: n.createdAt,
        updatedAt: n.updatedAt,
      })),
    };
  },

  async importMany(userId: number, input: ImportNotesInput): Promise<{ imported: number }> {
    const created = await noteRepository.bulkCreate(userId, input.notes.map(clean));
    logger.info({ userId, count: created.length }, 'Notes imported');
    emitToUser(userId, 'notes:imported', { count: created.length });
    return { imported: created.length };
  },
};
