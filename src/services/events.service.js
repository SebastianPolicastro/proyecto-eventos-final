import mongoose from 'mongoose';
import * as eventsRepository from '../repositories/events.repository.js';
import { EVENT_STATUS } from '../models/Event.js';
import { ROLES } from '../config/roles.js';
import { AppError } from '../utils/AppError.js';
import { toPublicEvent } from '../utils/mappers.js';

const EDITABLE_FIELDS = ['title', 'description', 'date', 'location', 'capacity'];

const isEmpty = (value) => typeof value !== 'string' || value.trim() === '';

const pickEventFields = (body) => {
  const fields = {};

  EDITABLE_FIELDS.forEach((field) => {
    if (body[field] === undefined) return;
    fields[field] = typeof body[field] === 'string' ? body[field].trim() : body[field];
  });

  return fields;
};

const validateFields = (fields) => {
  if ('title' in fields && isEmpty(fields.title)) {
    throw new AppError('El título no puede estar vacío', 400);
  }

  if ('date' in fields && Number.isNaN(new Date(fields.date).getTime())) {
    throw new AppError('La fecha no es válida', 400);
  }

  if ('capacity' in fields && (!Number.isInteger(fields.capacity) || fields.capacity < 0)) {
    throw new AppError('La capacidad debe ser un número entero mayor o igual a 0', 400);
  }
};

const getEventForUser = async (id, user) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Id de evento inválido', 400);
  }

  const event = await eventsRepository.getById(id);
  if (!event) {
    throw new AppError('Evento no encontrado', 404);
  }

  const isOwner = String(event.organizer) === user.id;
  if (user.role !== ROLES.ADMIN && !isOwner) {
    throw new AppError('No tenés permisos para modificar este evento', 403);
  }

  return event;
};

export const getEvents = async () => {
  const events = await eventsRepository.getPublished();
  return events.map(toPublicEvent);
};

export const createEvent = async (body, user) => {
  const fields = pickEventFields(body);

  if (isEmpty(fields.title) || fields.date === undefined) {
    throw new AppError('Faltan campos obligatorios', 400);
  }

  validateFields(fields);

  const event = await eventsRepository.createEvent({ ...fields, organizer: user.id });
  return toPublicEvent(event);
};

export const updateEvent = async (id, body, user) => {
  await getEventForUser(id, user);

  const fields = pickEventFields(body);
  if (Object.keys(fields).length === 0) {
    throw new AppError('No hay campos para actualizar', 400);
  }

  validateFields(fields);

  const updatedEvent = await eventsRepository.updateEvent(id, fields);
  return toPublicEvent(updatedEvent);
};

export const cancelEvent = async (id, user) => {
  await getEventForUser(id, user);

  const cancelledEvent = await eventsRepository.updateEvent(id, {
    status: EVENT_STATUS.CANCELLED
  });
  return toPublicEvent(cancelledEvent);
};
