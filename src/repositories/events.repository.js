import { eventDAO } from '../dao/events.dao.js';
import { EVENT_STATUS } from '../config/statuses.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildVisibilityCondition = ({ drafts, userId }) => {
  if (drafts === 'all') return null;

  const notDraft = { status: { $ne: EVENT_STATUS.DRAFT } };
  return drafts === 'own' ? { $or: [notDraft, { organizer: userId }] } : notDraft;
};

const buildFilter = ({ status, category, location, dateFrom, dateTo, visibility }) => {
  const conditions = [];

  if (status !== undefined) {
    conditions.push({ status });
  }

  if (category !== undefined) {
    conditions.push({ category: { $regex: `^${escapeRegex(category)}$`, $options: 'i' } });
  }

  if (location !== undefined) {
    conditions.push({ location: { $regex: escapeRegex(location), $options: 'i' } });
  }

  const dateRange = {};
  if (dateFrom !== undefined) dateRange.$gte = dateFrom;
  if (dateTo !== undefined) dateRange.$lte = dateTo;
  if (Object.keys(dateRange).length > 0) {
    conditions.push({ date: dateRange });
  }

  const visibilityCondition = buildVisibilityCondition(visibility);
  if (visibilityCondition) {
    conditions.push(visibilityCondition);
  }

  return conditions.length > 0 ? { $and: conditions } : {};
};

export class EventRepository {
  constructor(dao) {
    this.dao = dao;
  }

  async findEvents(criteria, { sort, page, limit }) {
    const filter = buildFilter(criteria);

    const [events, total] = await Promise.all([
      this.dao.find(filter, {
        sort: { [sort.field]: sort.direction, _id: 1 },
        skip: (page - 1) * limit,
        limit
      }),
      this.dao.count(filter)
    ]);

    return { events, total };
  }

  findById(id) {
    return this.dao.findById(id);
  }

  createEvent(eventData) {
    return this.dao.create(eventData);
  }

  updateEvent(id, eventData) {
    return this.dao.update(id, eventData);
  }

  updateStatus(id, status) {
    return this.dao.update(id, { status });
  }
}

export const eventRepository = new EventRepository(eventDAO);
