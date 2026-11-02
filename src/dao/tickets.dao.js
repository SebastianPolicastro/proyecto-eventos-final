import mongoose from 'mongoose';
import { Ticket, ACTIVE_TICKET_STATUSES } from '../models/Ticket.js';

export const create = (ticketData) => Ticket.create(ticketData);

export const findById = (id) => Ticket.findById(id);

export const findActiveByUserAndEvent = (userId, eventId) =>
  Ticket.findOne({ user: userId, event: eventId, status: { $in: ACTIVE_TICKET_STATUSES } });

export const sumActiveQuantity = async (eventId) => {
  const [result] = await Ticket.aggregate([
    {
      $match: {
        event: new mongoose.Types.ObjectId(String(eventId)),
        status: { $in: ACTIVE_TICKET_STATUSES }
      }
    },
    { $group: { _id: null, total: { $sum: '$quantity' } } }
  ]);

  return result?.total ?? 0;
};

export const findByUser = (userId) =>
  Ticket.find({ user: userId }).populate('event', 'title date location').sort({ createdAt: -1 });

export const findByEvent = (eventId) =>
  Ticket.find({ event: eventId })
    .populate('user', 'first_name last_name email')
    .sort({ createdAt: -1 });

export const updateById = (id, ticketData) =>
  Ticket.findByIdAndUpdate(id, ticketData, { new: true });
