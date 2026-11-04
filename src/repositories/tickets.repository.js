import { ticketDAO } from '../dao/tickets.dao.js';
import { ACTIVE_TICKET_STATUSES, TICKET_STATUS } from '../config/statuses.js';

export class TicketRepository {
  constructor(dao) {
    this.dao = dao;
  }

  findById(id) {
    return this.dao.findById(id);
  }

  findActiveByUserAndEvent(userId, eventId) {
    return this.dao.findOne({
      user: userId,
      event: eventId,
      status: { $in: ACTIVE_TICKET_STATUSES }
    });
  }

  countReservedSeats(eventId) {
    return this.dao.sumQuantity({ event: eventId, status: { $in: ACTIVE_TICKET_STATUSES } });
  }

  findByUser(userId) {
    return this.dao.find(
      { user: userId },
      {
        populate: { path: 'event', select: 'title date location' },
        sort: { createdAt: -1 }
      }
    );
  }

  findByEvent(eventId) {
    return this.dao.find(
      { event: eventId },
      {
        populate: { path: 'user', select: 'first_name last_name email' },
        sort: { createdAt: -1 }
      }
    );
  }

  createTicket(ticketData) {
    return this.dao.create(ticketData);
  }

  cancelTicket(id) {
    return this.dao.update(id, { status: TICKET_STATUS.CANCELLED, cancelledAt: new Date() });
  }
}

export const ticketRepository = new TicketRepository(ticketDAO);
