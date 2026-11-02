import { Router } from 'express';
import { createTicket, getEventTickets } from '../controllers/tickets.controller.js';
import { auth } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/authorize.middleware.js';
import { ROLES } from '../config/roles.js';

const router = Router({ mergeParams: true });

router.post('/', auth, createTicket);
router.get('/', auth, authorize(ROLES.ORGANIZER, ROLES.ADMIN), getEventTickets);

export default router;
