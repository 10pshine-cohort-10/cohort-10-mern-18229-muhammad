import { Router } from 'express';
import { noteController } from '../controllers/noteController';
import { authenticate } from '../middleware/authenticate';
import { validateBody } from '../middleware/validate';
import {
  createNoteSchema,
  importNotesSchema,
  updateNoteSchema,
} from '../validators/noteValidators';

const router = Router();

router.use(authenticate);

// Static paths must be registered before `/:id`.
router.get('/export', noteController.exportAll);
router.post('/import', validateBody(importNotesSchema), noteController.importMany);

router.get('/', noteController.list);
router.post('/', validateBody(createNoteSchema), noteController.create);
router.get('/:id', noteController.getById);
router.put('/:id', validateBody(updateNoteSchema), noteController.update);
router.delete('/:id', noteController.remove);

export default router;
