import { Event } from '../models/Event.js';

export const find = (filter, { sort, skip, limit }) =>
  Event.find(filter).sort(sort).skip(skip).limit(limit);

export const count = (filter) => Event.countDocuments(filter);

export const findById = (id) => Event.findById(id);

export const create = (eventData) => Event.create(eventData);

export const updateById = (id, eventData) =>
  Event.findByIdAndUpdate(id, eventData, { new: true, runValidators: true });
