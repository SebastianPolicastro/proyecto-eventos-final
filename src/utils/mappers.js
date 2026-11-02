export const toPublicUser = (user) => ({
  id: user._id,
  first_name: user.first_name,
  last_name: user.last_name,
  email: user.email,
  role: user.role
});

export const toPublicEvent = (event) => ({
  id: event._id,
  title: event.title,
  description: event.description,
  category: event.category,
  date: event.date,
  location: event.location,
  capacity: event.capacity,
  price: event.price,
  status: event.status,
  organizer: event.organizer
});

const isPopulated = (value) =>
  value !== null && typeof value === 'object' && !('toHexString' in value);

const toEventSummary = (event) =>
  isPopulated(event)
    ? { id: event._id, title: event.title, date: event.date, location: event.location }
    : event;

const toAttendeeSummary = (user) =>
  isPopulated(user)
    ? { id: user._id, first_name: user.first_name, last_name: user.last_name, email: user.email }
    : user;

const ticketBase = (ticket) => ({
  id: ticket._id,
  reservationCode: ticket.reservationCode,
  status: ticket.status,
  quantity: ticket.quantity,
  createdAt: ticket.createdAt,
  cancelledAt: ticket.cancelledAt ?? null
});

export const toPublicTicket = (ticket) => ({
  ...ticketBase(ticket),
  user: ticket.user,
  event: ticket.event
});

export const toMyTicket = (ticket) => ({
  ...ticketBase(ticket),
  event: toEventSummary(ticket.event)
});

export const toAttendeeTicket = (ticket) => ({
  ...ticketBase(ticket),
  user: toAttendeeSummary(ticket.user)
});
