import { Router } from 'express';
import {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  changeEventStatus
} from '../controllers/events.controller.js';
import { auth, optionalAuth } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/authorize.middleware.js';
import { ROLES } from '../config/roles.js';

const router = Router();

router.get('/', optionalAuth, getEvents);
router.get('/:id', optionalAuth, getEventById);
router.post('/', auth, authorize(ROLES.ORGANIZER, ROLES.ADMIN), createEvent);
router.put('/:id', auth, authorize(ROLES.ORGANIZER, ROLES.ADMIN), updateEvent);
router.patch('/:id/status', auth, authorize(ROLES.ORGANIZER, ROLES.ADMIN), changeEventStatus);

export default router;
