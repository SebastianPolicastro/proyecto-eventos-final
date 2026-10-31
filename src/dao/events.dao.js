import { Event, EVENT_STATUS } from '../models/Event.js';

export const getPublished = () => Event.find({ status: EVENT_STATUS.PUBLISHED });

export const findById = (id) => Event.findById(id);

export const create = (eventData) => Event.create(eventData);

export const updateById = (id, eventData) =>
  Event.findByIdAndUpdate(id, eventData, { new: true, runValidators: true });
