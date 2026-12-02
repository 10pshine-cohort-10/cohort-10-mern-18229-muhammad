import { NextFunction, Request, Response } from 'express';
import { requireUser } from '../middleware/authenticate';
import { parseOrThrow } from '../middleware/validate';
import { noteService } from '../services/noteService';
import { AppError } from '../utils/AppError';
import {
  CreateNoteInput,
  ImportNotesInput,
  listNotesQuerySchema,
  noteIdSchema,
  UpdateNoteInput,
} from '../validators/noteValidators';

const parseNoteId = (req: Request): number => {
  const result = noteIdSchema.safeParse(req.params.id);
  if (!result.success) {
    throw AppError.notFound('Note not found');
  }
  return result.data;
};

export const noteController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = parseOrThrow(listNotesQuerySchema, req.query);
      const result = await noteService.list(requireUser(req).userId, query);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const note = await noteService.getById(requireUser(req).userId, parseNoteId(req));
      res.status(200).json({ success: true, data: note });
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const note = await noteService.create(requireUser(req).userId, req.body as CreateNoteInput);
      res.status(201).json({ success: true, data: note });
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const note = await noteService.update(
        requireUser(req).userId,
        parseNoteId(req),
        req.body as UpdateNoteInput,
      );
      res.status(200).json({ success: true, data: note });
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await noteService.remove(requireUser(req).userId, parseNoteId(req));
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },

  async exportAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await noteService.exportAll(requireUser(req).userId);
      const date = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Disposition', `attachment; filename="notes-export-${date}.json"`);
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  },

  async importMany(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await noteService.importMany(
        requireUser(req).userId,
        req.body as ImportNotesInput,
      );
      res.status(201).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
};
