import { Op, WhereOptions } from 'sequelize';
import { config } from '../config/env';
import { Note } from '../models/Note';

export interface NoteFilters {
  userId: number;
  search?: string;
  pinned?: boolean;
  sortBy: 'updatedAt' | 'createdAt' | 'title';
  order: 'asc' | 'desc';
  limit: number;
  offset: number;
}

export interface NoteWriteInput {
  title: string;
  content: string;
  pinned: boolean;
}

export interface PagedNotes {
  rows: Note[];
  count: number;
}

/** Escape LIKE wildcards so user input is matched literally. */
const escapeLike = (value: string): string => value.replace(/[\\%_]/g, (ch) => `\\${ch}`);

/** Data access layer for notes. Every query is scoped to a user. */
export const noteRepository = {
  async findAll(filters: NoteFilters): Promise<PagedNotes> {
    const where: WhereOptions<Note> = { userId: filters.userId };
    const conditions: WhereOptions<Note>[] = [where];

    if (filters.pinned !== undefined) {
      conditions.push({ pinned: filters.pinned });
    }
    if (filters.search) {
      // Postgres LIKE is case-sensitive; MySQL's default collation is not.
      const like = config.db.dialect === 'postgres' ? Op.iLike : Op.like;
      const pattern = `%${escapeLike(filters.search)}%`;
      conditions.push({
        [Op.or]: [{ title: { [like]: pattern } }, { content: { [like]: pattern } }],
      });
    }

    return Note.findAndCountAll({
      where: { [Op.and]: conditions },
      // Pinned notes always come first, then the requested sort.
      order: [
        ['pinned', 'DESC'],
        [filters.sortBy, filters.order.toUpperCase()],
        ['id', 'DESC'],
      ],
      limit: filters.limit,
      offset: filters.offset,
    });
  },

  async findAllForExport(userId: number): Promise<Note[]> {
    return Note.findAll({ where: { userId }, order: [['createdAt', 'ASC']] });
  },

  async findByIdForUser(id: number, userId: number): Promise<Note | null> {
    return Note.findOne({ where: { id, userId } });
  },

  async create(userId: number, input: NoteWriteInput): Promise<Note> {
    return Note.create({ ...input, userId });
  },

  async bulkCreate(userId: number, inputs: NoteWriteInput[]): Promise<Note[]> {
    return Note.bulkCreate(inputs.map((input) => ({ ...input, userId })));
  },

  async update(note: Note, changes: Partial<NoteWriteInput>): Promise<Note> {
    return note.update(changes);
  },

  async delete(note: Note): Promise<void> {
    await note.destroy();
  },
};
