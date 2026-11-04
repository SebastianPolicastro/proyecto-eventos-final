import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { logger } from './utils/logger.js';

try {
  await connectDB();
  app.listen(env.PORT, () => {
    logger.info(`Servidor escuchando en el puerto ${env.PORT} (${env.NODE_ENV})`);
  });
} catch (error) {
  logger.error('No se pudo conectar a MongoDB:', error.message);
  process.exit(1);
}
