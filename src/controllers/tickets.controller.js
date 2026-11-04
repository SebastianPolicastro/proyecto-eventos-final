import * as ticketsService from '../services/tickets.service.js';
import { TicketDTO, MyTicketDTO, AttendeeTicketDTO } from '../dto/ticket.dto.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketsService.createTicket(req.params.eid, req.body ?? {}, req.user);
  res.status(201).json({ status: 'success', payload: new TicketDTO(ticket) });
});

export const getMyTickets = asyncHandler(async (req, res) => {
  const tickets = await ticketsService.getMyTickets(req.user);
  res.status(200).json({ status: 'success', payload: tickets.map((ticket) => new MyTicketDTO(ticket)) });
});

export const getEventTickets = asyncHandler(async (req, res) => {
  const tickets = await ticketsService.getEventTickets(req.params.eid, req.user);
  res
    .status(200)
    .json({ status: 'success', payload: tickets.map((ticket) => new AttendeeTicketDTO(ticket)) });
});

export const cancelTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketsService.cancelTicket(req.params.tid, req.user);
  res.status(200).json({ status: 'success', payload: new TicketDTO(ticket) });
});
