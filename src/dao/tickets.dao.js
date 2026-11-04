import mongoose from 'mongoose';
import { Ticket } from '../models/Ticket.js';

const ID_FIELDS = ['event', 'user'];

export class TicketDAO {
  findById(id) {
    return Ticket.findById(id);
  }

  findOne(filter) {
    return Ticket.findOne(filter);
  }

  find(filter = {}, { sort, populate } = {}) {
    let query = Ticket.find(filter);
    if (populate) query = query.populate(populate);
    if (sort) query = query.sort(sort);
    return query;
  }

  create(data) {
    return Ticket.create(data);
  }

  update(id, data) {
    return Ticket.findByIdAndUpdate(id, data, { new: true });
  }

  count(filter = {}) {
    return Ticket.countDocuments(filter);
  }

  async sumQuantity(filter) {
    const match = { ...filter };
    ID_FIELDS.forEach((field) => {
      if (match[field] !== undefined) {
        match[field] = new mongoose.Types.ObjectId(String(match[field]));
      }
    });

    const [result] = await Ticket.aggregate([
      { $match: match },
      { $group: { _id: null, total: { $sum: '$quantity' } } }
    ]);

    return result?.total ?? 0;
  }
}

export const ticketDAO = new TicketDAO();
