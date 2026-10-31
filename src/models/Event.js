import mongoose from 'mongoose';

export const EVENT_STATUS = {
  PUBLISHED: 'published',
  CANCELLED: 'cancelled'
};

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    date: { type: Date, required: true },
    location: { type: String, trim: true },
    capacity: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: Object.values(EVENT_STATUS), default: EVENT_STATUS.PUBLISHED },
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true }
);

export const Event = mongoose.model('Event', eventSchema);
