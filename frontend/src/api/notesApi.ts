import type { Note, NoteInput, NotesExportFile, NotesPage, NotesQuery } from '../types';
import { apiClient } from './client';

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

const toParams = (query: NotesQuery): Record<string, string | number> => {
  const params: Record<string, string | number> = {};
  if (query.search) params.search = query.search;
  if (query.pinned && query.pinned !== 'all') params.pinned = String(query.pinned === 'pinned');
  if (query.sortBy) params.sortBy = query.sortBy;
  if (query.order) params.order = query.order;
  if (query.page) params.page = query.page;
  if (query.limit) params.limit = query.limit;
  return params;
};

export const notesApi = {
  async list(query: NotesQuery = {}): Promise<NotesPage> {
    const res = await apiClient.get<ApiResponse<NotesPage>>('/notes', { params: toParams(query) });
    return res.data.data;
  },

  async get(id: number): Promise<Note> {
    const res = await apiClient.get<ApiResponse<Note>>(`/notes/${id}`);
    return res.data.data;
  },

  async create(input: NoteInput): Promise<Note> {
    const res = await apiClient.post<ApiResponse<Note>>('/notes', input);
    return res.data.data;
  },

  async update(id: number, input: Partial<NoteInput>): Promise<Note> {
    const res = await apiClient.put<ApiResponse<Note>>(`/notes/${id}`, input);
    return res.data.data;
  },

  async remove(id: number): Promise<void> {
    await apiClient.delete(`/notes/${id}`);
  },

  async exportAll(): Promise<NotesExportFile> {
    const res = await apiClient.get<NotesExportFile>('/notes/export');
    return res.data;
  },

  async importMany(notes: NoteInput[]): Promise<number> {
    const res = await apiClient.post<ApiResponse<{ imported: number }>>('/notes/import', { notes });
    return res.data.data.imported;
  },
};
