import { eventRepository } from '../repositories/events.repository.js';
import { EVENT_STATUS } from '../config/statuses.js';
import { ROLES } from '../config/roles.js';
import { AppError } from '../utils/AppError.js';
import { isValidId } from '../utils/isValidId.js';

const TEXT_FIELDS = ['title', 'description', 'category', 'location'];
const REQUIRED_FIELDS = [...TEXT_FIELDS, 'date', 'capacity'];
const EDITABLE_FIELDS = [...REQUIRED_FIELDS, 'price'];
const SORTABLE_FIELDS = ['date', 'price', 'title', 'capacity', 'createdAt'];
const CREATION_STATUSES = [EVENT_STATUS.DRAFT, EVENT_STATUS.PUBLISHED];

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

const STATUS_TRANSITIONS = {
  [EVENT_STATUS.DRAFT]: [EVENT_STATUS.PUBLISHED, EVENT_STATUS.CANCELLED],
  [EVENT_STATUS.PUBLISHED]: [EVENT_STATUS.CANCELLED, EVENT_STATUS.FINISHED],
  [EVENT_STATUS.CANCELLED]: [],
  [EVENT_STATUS.FINISHED]: []
};

const isEmpty = (value) => typeof value !== 'string' || value.trim() === '';
const isAdmin = (user) => user?.role === ROLES.ADMIN;
const isOwner = (event, user) => Boolean(user) && String(event.organizer) === user.id;

const pickFields = (body) => {
  const fields = {};

  EDITABLE_FIELDS.forEach((field) => {
    if (body[field] === undefined) return;
    fields[field] = typeof body[field] === 'string' ? body[field].trim() : body[field];
  });

  return fields;
};

const validateFields = (fields) => {
  TEXT_FIELDS.forEach((field) => {
    if (field in fields && isEmpty(fields[field])) {
      throw new AppError(`El campo ${field} no puede estar vacío`, 400);
    }
  });

  if ('date' in fields) {
    const date = typeof fields.date === 'string' ? new Date(fields.date) : null;

    if (!date || Number.isNaN(date.getTime())) {
      throw new AppError('La fecha no es válida', 400);
    }

    if (date <= new Date()) {
      throw new AppError('La fecha del evento no puede ser pasada', 400);
    }
  }

  if ('capacity' in fields && (!Number.isInteger(fields.capacity) || fields.capacity <= 0)) {
    throw new AppError('La capacidad debe ser un número entero mayor a 0', 400);
  }

  if (
    'price' in fields &&
    (typeof fields.price !== 'number' || !Number.isFinite(fields.price) || fields.price < 0)
  ) {
    throw new AppError('El precio debe ser un número mayor o igual a 0', 400);
  }
};

const findEvent = async (id) => {
  if (!isValidId(id)) {
    throw new AppError('Evento no encontrado', 404);
  }

  const event = await eventRepository.findById(id);
  if (!event) {
    throw new AppError('Evento no encontrado', 404);
  }

  return event;
};

const findEventForModification = async (id, user) => {
  const event = await findEvent(id);

  if (!isAdmin(user) && !isOwner(event, user)) {
    throw new AppError('No tenés permisos para modificar este evento', 403);
  }

  if (event.status === EVENT_STATUS.CANCELLED) {
    throw new AppError('Un evento cancelado no puede modificarse', 409);
  }

  return event;
};

const readString = (value, name) => {
  if (typeof value !== 'string') {
    throw new AppError(`El parámetro ${name} no es válido`, 400);
  }
  return value.trim();
};

const readPositiveInt = (value, name, fallback) => {
  if (value === undefined) return fallback;

  const number = Number(readString(value, name));
  if (!Number.isInteger(number) || number < 1) {
    throw new AppError(`El parámetro ${name} debe ser un entero mayor o igual a 1`, 400);
  }
  return number;
};

const readDate = (value, name, { endOfDay = false } = {}) => {
  const text = readString(value, name);
  const date = new Date(text);

  if (Number.isNaN(date.getTime())) {
    throw new AppError(`El parámetro ${name} no es una fecha válida`, 400);
  }

  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(text);
  if (endOfDay && isDateOnly) {
    date.setUTCHours(23, 59, 59, 999);
  }
  return date;
};

const buildSort = (sort = 'date') => {
  const text = readString(sort, 'sort');
  const direction = text.startsWith('-') ? -1 : 1;
  const field = text.replace(/^-/, '');

  if (!SORTABLE_FIELDS.includes(field)) {
    throw new AppError(`El campo de ordenamiento debe ser uno de: ${SORTABLE_FIELDS.join(', ')}`, 400);
  }

  return { field, direction };
};

const buildVisibility = (user) => {
  if (isAdmin(user)) return { drafts: 'all' };
  return user ? { drafts: 'own', userId: user.id } : { drafts: 'none' };
};

const buildCriteria = (query, user) => {
  const criteria = { visibility: buildVisibility(user) };

  if (query.status !== undefined) {
    const status = readString(query.status, 'status');
    if (!Object.values(EVENT_STATUS).includes(status)) {
      throw new AppError(`El estado debe ser uno de: ${Object.values(EVENT_STATUS).join(', ')}`, 400);
    }
    criteria.status = status;
  }

  if (query.category !== undefined) {
    criteria.category = readString(query.category, 'category');
  }

  if (query.location !== undefined) {
    criteria.location = readString(query.location, 'location');
  }

  if (query.dateFrom !== undefined) {
    criteria.dateFrom = readDate(query.dateFrom, 'dateFrom');
  }

  if (query.dateTo !== undefined) {
    criteria.dateTo = readDate(query.dateTo, 'dateTo', { endOfDay: true });
  }

  return criteria;
};

export const listEvents = async (query, user) => {
  const page = readPositiveInt(query.page, 'page', DEFAULT_PAGE);
  const limit = Math.min(readPositiveInt(query.limit, 'limit', DEFAULT_LIMIT), MAX_LIMIT);
  const criteria = buildCriteria(query, user);
  const sort = buildSort(query.sort);

  const { events, total } = await eventRepository.findEvents(criteria, { sort, page, limit });

  return { data: events, page, limit, total, totalPages: Math.ceil(total / limit) };
};

export const getEventById = async (id, user) => {
  const event = await findEvent(id);

  if (event.status === EVENT_STATUS.DRAFT && !isAdmin(user) && !isOwner(event, user)) {
    throw new AppError('Evento no encontrado', 404);
  }

  return event;
};

export const createEvent = async (body, user) => {
  const fields = pickFields(body);

  if (REQUIRED_FIELDS.some((field) => fields[field] === undefined)) {
    throw new AppError('Faltan campos obligatorios', 400);
  }

  validateFields(fields);

  const status = body.status ?? EVENT_STATUS.PUBLISHED;
  if (!CREATION_STATUSES.includes(status)) {
    throw new AppError('Al crear un evento el estado solo puede ser draft o published', 400);
  }

  return eventRepository.createEvent({ ...fields, status, organizer: user.id });
};

export const updateEvent = async (id, body, user) => {
  await findEventForModification(id, user);

  const fields = pickFields(body);
  if (Object.keys(fields).length === 0) {
    throw new AppError('No hay campos para actualizar', 400);
  }

  validateFields(fields);

  return eventRepository.updateEvent(id, fields);
};

export const changeEventStatus = async (id, body, user) => {
  const event = await findEventForModification(id, user);
  const { status } = body;

  if (!Object.values(EVENT_STATUS).includes(status)) {
    throw new AppError(`El estado debe ser uno de: ${Object.values(EVENT_STATUS).join(', ')}`, 400);
  }

  if (!STATUS_TRANSITIONS[event.status].includes(status)) {
    const message =
      status === EVENT_STATUS.PUBLISHED && event.status === EVENT_STATUS.FINISHED
        ? 'No se puede publicar un evento finalizado'
        : `No se puede pasar un evento de ${event.status} a ${status}`;
    throw new AppError(message, 409);
  }

  return eventRepository.updateStatus(id, status);
};
