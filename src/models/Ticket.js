import mongoose from 'mongoose';
import { TICKET_STATUS } from '../config/statuses.js';

const ticketSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    status: {
      type: String,
      enum: Object.values(TICKET_STATUS),
      default: TICKET_STATUS.CONFIRMED
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: 'quantity debe ser un entero' }
    },
    reservationCode: { type: String, required: true, unique: true },
    cancelledAt: { type: Date, default: null }
  },
  { timestamps: true }
);

ticketSchema.index({ event: 1, status: 1 });
ticketSchema.index({ user: 1, createdAt: -1 });

export const Ticket = mongoose.model('Ticket', ticketSchema);
