import { Router } from 'express';
import {
  getEvents,
  createEvent,
  updateEvent,
  cancelEvent
} from '../controllers/events.controller.js';
import { auth } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/authorize.middleware.js';
import { ROLES } from '../config/roles.js';

const router = Router();

router.get('/', getEvents);
router.post('/', auth, authorize(ROLES.ORGANIZER, ROLES.ADMIN), createEvent);
router.put('/:id', auth, authorize(ROLES.ORGANIZER, ROLES.ADMIN), updateEvent);
router.patch('/:id/cancel', auth, authorize(ROLES.ORGANIZER, ROLES.ADMIN), cancelEvent);

export default router;
