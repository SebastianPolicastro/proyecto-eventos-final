import * as ticketsDao from '../dao/tickets.dao.js';

export const createTicket = (ticketData) => ticketsDao.create(ticketData);

export const getById = (id) => ticketsDao.findById(id);

export const getActiveByUserAndEvent = (userId, eventId) =>
  ticketsDao.findActiveByUserAndEvent(userId, eventId);

export const countReservedSeats = (eventId) => ticketsDao.sumActiveQuantity(eventId);

export const getByUser = (userId) => ticketsDao.findByUser(userId);

export const getByEvent = (eventId) => ticketsDao.findByEvent(eventId);

export const updateTicket = (id, ticketData) => ticketsDao.updateById(id, ticketData);
