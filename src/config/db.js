import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

export const connectDB = async () => {
  await mongoose.connect(env.MONGO_URL);
  logger.info('Conectado a MongoDB');
};

export const disconnectDB = () => mongoose.disconnect();
