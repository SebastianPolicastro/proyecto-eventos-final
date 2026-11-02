import mongoose from 'mongoose';
import * as ticketsRepository from '../repositories/tickets.repository.js';
import * as eventsRepository from '../repositories/events.repository.js';
import { sendEnrollmentConfirmation } from './mail.service.js';
import { EVENT_STATUS } from '../models/Event.js';
import { TICKET_STATUS } from '../models/Ticket.js';
import { ROLES } from '../config/roles.js';
import { AppError } from '../utils/AppError.js';
import { generateReservationCode } from '../utils/reservationCode.js';
import { toPublicTicket, toMyTicket, toAttendeeTicket } from '../utils/mappers.js';

const DEFAULT_QUANTITY = 1;

const isAdmin = (user) => user.role === ROLES.ADMIN;
const isEventOrganizer = (event, user) => String(event.organizer) === user.id;

const findEvent = async (eventId) => {
  if (!mongoose.isValidObjectId(eventId)) {
    throw new AppError('Evento no encontrado', 404);
  }

  const event = await eventsRepository.getById(eventId);
  if (!event) {
    throw new AppError('Evento no encontrado', 404);
  }

  return event;
};

const findTicket = async (ticketId) => {
  if (!mongoose.isValidObjectId(ticketId)) {
    throw new AppError('Ticket no encontrado', 404);
  }

  const ticket = await ticketsRepository.getById(ticketId);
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
  const reserved = await ticketsRepository.countReservedSeats(event._id);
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
    console.error('No se pudo enviar el email de confirmación:', error.message);
  }
};

export const createTicket = async (eventId, body, user) => {
  const event = await findEvent(eventId);
  const quantity = readQuantity(body.quantity);

  assertEventOpenForEnrollment(event, user);

  const activeTicket = await ticketsRepository.getActiveByUserAndEvent(user.id, event._id);
  if (activeTicket) {
    throw new AppError('Ya tenés una inscripción activa para este evento', 409);
  }

  await assertSeatsAvailable(event, quantity);

  const ticket = await ticketsRepository.createTicket({
    user: user.id,
    event: event._id,
    quantity,
    status: TICKET_STATUS.CONFIRMED,
    reservationCode: generateReservationCode()
  });

  await notifyEnrollment(user, event, ticket);

  return toPublicTicket(ticket);
};

export const getMyTickets = async (user) => {
  const tickets = await ticketsRepository.getByUser(user.id);
  return tickets.map(toMyTicket);
};

export const getEventTickets = async (eventId, user) => {
  const event = await findEvent(eventId);

  if (!isAdmin(user) && !isEventOrganizer(event, user)) {
    throw new AppError('No tenés permisos para ver las inscripciones de este evento', 403);
  }

  const tickets = await ticketsRepository.getByEvent(event._id);
  return tickets.map(toAttendeeTicket);
};

export const cancelTicket = async (ticketId, user) => {
  const ticket = await findTicket(ticketId);

  if (!isAdmin(user) && String(ticket.user) !== user.id) {
    throw new AppError('No tenés permisos para cancelar este ticket', 403);
  }

  if (ticket.status === TICKET_STATUS.CANCELLED) {
    throw new AppError('El ticket ya está cancelado', 409);
  }

  const cancelledTicket = await ticketsRepository.updateTicket(ticketId, {
    status: TICKET_STATUS.CANCELLED,
    cancelledAt: new Date()
  });

  return toPublicTicket(cancelledTicket);
};
