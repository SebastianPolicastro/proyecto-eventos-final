import { ticketRepository } from '../repositories/tickets.repository.js';
import { eventRepository } from '../repositories/events.repository.js';
import { sendEnrollmentConfirmation } from './mail.service.js';
import { EVENT_STATUS, TICKET_STATUS } from '../config/statuses.js';
import { ROLES } from '../config/roles.js';
import { AppError } from '../utils/AppError.js';
import { isValidId } from '../utils/isValidId.js';
import { generateReservationCode } from '../utils/reservationCode.js';
import { logger } from '../utils/logger.js';

const DEFAULT_QUANTITY = 1;

const isAdmin = (user) => user.role === ROLES.ADMIN;
const isEventOrganizer = (event, user) => String(event.organizer) === user.id;

const findEvent = async (eventId) => {
  if (!isValidId(eventId)) {
    throw new AppError('Evento no encontrado', 404);
  }

  const event = await eventRepository.findById(eventId);
  if (!event) {
    throw new AppError('Evento no encontrado', 404);
  }

  return event;
};

const findTicket = async (ticketId) => {
  if (!isValidId(ticketId)) {
    throw new AppError('Ticket no encontrado', 404);
  }

  const ticket = await ticketRepository.findById(ticketId);
  if (!ticket) {
    throw new AppError('Ticket no encontrado', 404);
  }

  return ticket;
};

const readQuantity = (value) => {
  if (value === undefined) return DEFAULT_QUANTITY;

  if (!Number.isInteger(value) || value <= 0) {
    throw new AppError('La cantidad debe ser un número entero mayor a 0', 400);
  }

  return value;
};

const assertEventOpenForEnrollment = (event, user) => {
  if (event.status === EVENT_STATUS.DRAFT) {
    if (!isAdmin(user) && !isEventOrganizer(event, user)) {
      throw new AppError('Evento no encontrado', 404);
    }
    throw new AppError('El evento todavía no está publicado', 409);
  }

  if (event.status === EVENT_STATUS.CANCELLED) {
    throw new AppError('El evento está cancelado', 409);
  }

  if (event.status === EVENT_STATUS.FINISHED || new Date(event.date) <= new Date()) {
    throw new AppError('El evento ya finalizó', 409);
  }
};

const assertSeatsAvailable = async (event, quantity) => {
  const reserved = await ticketRepository.countReservedSeats(event._id);
  const available = Math.max(event.capacity - reserved, 0);

  if (available === 0) {
    throw new AppError('No hay cupos disponibles para este evento', 409);
  }

  if (quantity > available) {
    throw new AppError(
      `No hay cupos suficientes: pediste ${quantity} y quedan ${available} disponibles`,
      409
    );
  }
};

const notifyEnrollment = async (user, event, ticket) => {
  try {
    await sendEnrollmentConfirmation({ to: user.email, event, ticket });
  } catch (error) {
    logger.error('No se pudo enviar el email de confirmación:', error.message);
  }
};

export const createTicket = async (eventId, body, user) => {
  const event = await findEvent(eventId);
  const quantity = readQuantity(body.quantity);

  assertEventOpenForEnrollment(event, user);

  const activeTicket = await ticketRepository.findActiveByUserAndEvent(user.id, event._id);
  if (activeTicket) {
    throw new AppError('Ya tenés una inscripción activa para este evento', 409);
  }

  await assertSeatsAvailable(event, quantity);

  const ticket = await ticketRepository.createTicket({
    user: user.id,
    event: event._id,
    quantity,
    status: TICKET_STATUS.CONFIRMED,
    reservationCode: generateReservationCode()
  });

  await notifyEnrollment(user, event, ticket);

  return ticket;
};

export const getMyTickets = (user) => ticketRepository.findByUser(user.id);

export const getEventTickets = async (eventId, user) => {
  const event = await findEvent(eventId);

  if (!isAdmin(user) && !isEventOrganizer(event, user)) {
    throw new AppError('No tenés permisos para ver las inscripciones de este evento', 403);
  }

  return ticketRepository.findByEvent(event._id);
};

export const cancelTicket = async (ticketId, user) => {
  const ticket = await findTicket(ticketId);

  if (!isAdmin(user) && String(ticket.user) !== user.id) {
    throw new AppError('No tenés permisos para cancelar este ticket', 403);
  }

  if (ticket.status === TICKET_STATUS.CANCELLED) {
    throw new AppError('El ticket ya está cancelado', 409);
  }

  return ticketRepository.cancelTicket(ticketId);
};
