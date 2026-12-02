export interface User {
  id: number;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  id: number;
  title: string;
  /** Rich text content as sanitized HTML. */
  content: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface NotesPage {
  notes: Note[];
  pagination: Pagination;
}

export type SortBy = 'updatedAt' | 'createdAt' | 'title';
export type SortOrder = 'asc' | 'desc';
export type PinnedFilter = 'all' | 'pinned' | 'unpinned';

export interface NotesQuery {
  search?: string;
  pinned?: PinnedFilter;
  sortBy?: SortBy;
  order?: SortOrder;
  page?: number;
  limit?: number;
}

export interface NoteInput {
  title: string;
  content: string;
  pinned: boolean;
}

export interface AuthResult {
  token: string;
  user: User;
}

export interface NotesExportFile {
  version: number;
  exportedAt: string;
  notes: NoteInput[];
}
