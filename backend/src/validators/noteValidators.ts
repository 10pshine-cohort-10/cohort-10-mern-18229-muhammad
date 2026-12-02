import { z } from 'zod';

const title = z.string().trim().min(1, 'Title is required').max(200, 'Title is too long');
const content = z.string().max(1_000_000, 'Note content is too large');

export const createNoteSchema = z.object({
  title,
  content: content.default(''),
  pinned: z.boolean().default(false),
});

export const updateNoteSchema = z
  .object({
    title: title.optional(),
    content: content.optional(),
    pinned: z.boolean().optional(),
  })
  .refine((v) => Object.values(v).some((field) => field !== undefined), {
    message: 'At least one field must be provided',
  });

export const listNotesQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  pinned: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  sortBy: z.enum(['updatedAt', 'createdAt', 'title']).default('updatedAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const importNotesSchema = z.object({
  notes: z
    .array(
      z.object({
        title,
        content: content.default(''),
        pinned: z.boolean().default(false),
      }),
    )
    .min(1, 'No notes to import')
    .max(500, 'You can import at most 500 notes at once'),
});

export const noteIdSchema = z.coerce.number().int().positive();

export type CreateNoteInput = z.infer<typeof createNoteSchema>;
export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;
export type ListNotesQuery = z.infer<typeof listNotesQuerySchema>;
export type ImportNotesInput = z.infer<typeof importNotesSchema>;
