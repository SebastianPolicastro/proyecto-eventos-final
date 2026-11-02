import * as eventsDao from '../dao/events.dao.js';

export const list = async (filter, options) => {
  const [events, total] = await Promise.all([
    eventsDao.find(filter, options),
    eventsDao.count(filter)
  ]);
  return { events, total };
};

export const getById = (id) => eventsDao.findById(id);

export const createEvent = (eventData) => eventsDao.create(eventData);

export const updateEvent = (id, eventData) => eventsDao.updateById(id, eventData);
