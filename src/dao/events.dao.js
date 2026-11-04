import { Event } from '../models/Event.js';

export class EventDAO {
  findById(id) {
    return Event.findById(id);
  }

  findOne(filter) {
    return Event.findOne(filter);
  }

  find(filter = {}, { sort, skip, limit } = {}) {
    return Event.find(filter).sort(sort).skip(skip).limit(limit);
  }

  create(data) {
    return Event.create(data);
  }

  update(id, data) {
    return Event.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  }

  count(filter = {}) {
    return Event.countDocuments(filter);
  }
}

export const eventDAO = new EventDAO();
