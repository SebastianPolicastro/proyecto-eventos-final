import * as ticketsService from '../services/tickets.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketsService.createTicket(req.params.eid, req.body ?? {}, req.user);
  res.status(201).json({ status: 'success', payload: ticket });
});

export const getMyTickets = asyncHandler(async (req, res) => {
  const tickets = await ticketsService.getMyTickets(req.user);
  res.status(200).json({ status: 'success', payload: tickets });
});

export const getEventTickets = asyncHandler(async (req, res) => {
  const tickets = await ticketsService.getEventTickets(req.params.eid, req.user);
  res.status(200).json({ status: 'success', payload: tickets });
});

export const cancelTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketsService.cancelTicket(req.params.tid, req.user);
  res.status(200).json({ status: 'success', payload: ticket });
});
