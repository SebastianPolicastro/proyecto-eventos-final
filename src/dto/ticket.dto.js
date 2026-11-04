import { isPopulated, toId } from './helpers.js';

class BaseTicketDTO {
  constructor(ticket) {
    this.id = ticket._id;
    this.reservationCode = ticket.reservationCode;
    this.status = ticket.status;
    this.quantity = ticket.quantity;
    this.createdAt = ticket.createdAt;
    this.cancelledAt = ticket.cancelledAt ?? null;
  }
}

export class TicketDTO extends BaseTicketDTO {
  constructor(ticket) {
    super(ticket);
    this.user = toId(ticket.user);
    this.event = toId(ticket.event);
  }
}

export class MyTicketDTO extends BaseTicketDTO {
  constructor(ticket) {
    super(ticket);
    const { event } = ticket;
    this.event = isPopulated(event)
      ? { id: event._id, title: event.title, date: event.date, location: event.location }
      : event;
  }
}

export class AttendeeTicketDTO extends BaseTicketDTO {
  constructor(ticket) {
    super(ticket);
    const { user } = ticket;
    this.user = isPopulated(user)
      ? { id: user._id, first_name: user.first_name, last_name: user.last_name, email: user.email }
      : user;
  }
}
