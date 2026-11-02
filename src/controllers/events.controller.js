import * as eventsService from '../services/events.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getEvents = asyncHandler(async (req, res) => {
  const result = await eventsService.listEvents(req.query, req.user);
  res.status(200).json({ status: 'success', ...result });
});

export const getEventById = asyncHandler(async (req, res) => {
  const event = await eventsService.getEventById(req.params.id, req.user);
  res.status(200).json({ status: 'success', payload: event });
});

export const createEvent = asyncHandler(async (req, res) => {
  const event = await eventsService.createEvent(req.body ?? {}, req.user);
  res.status(201).json({ status: 'success', payload: event });
});

export const updateEvent = asyncHandler(async (req, res) => {
  const event = await eventsService.updateEvent(req.params.id, req.body ?? {}, req.user);
  res.status(200).json({ status: 'success', payload: event });
});

export const changeEventStatus = asyncHandler(async (req, res) => {
  const event = await eventsService.changeEventStatus(req.params.id, req.body ?? {}, req.user);
  res.status(200).json({ status: 'success', payload: event });
});
