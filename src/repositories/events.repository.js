import * as eventsDao from '../dao/events.dao.js';

export const getPublished = () => eventsDao.getPublished();

export const getById = (id) => eventsDao.findById(id);

export const createEvent = (eventData) => eventsDao.create(eventData);

export const updateEvent = (id, eventData) => eventsDao.updateById(id, eventData);
