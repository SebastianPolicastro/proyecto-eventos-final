import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';

const DUPLICATE_KEY_ERROR = 11000;

export const notFound = (req, res) => {
  res.status(404).json({ status: 'error', message: 'Ruta no encontrada' });
};

export const errorHandler = (error, req, res, next) => {
  if (error instanceof AppError) {
    return res.status(error.status).json({ status: 'error', message: error.message });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ status: 'error', message: 'El body no es un JSON válido' });
  }

  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ status: 'error', message: 'Los datos enviados no son válidos' });
  }

  if (error.code === DUPLICATE_KEY_ERROR) {
    return res.status(409).json({ status: 'error', message: 'El recurso ya existe' });
  }

  logger.error(error);
  res.status(500).json({ status: 'error', message: 'Error interno del servidor' });
};
