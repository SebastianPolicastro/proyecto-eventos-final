import { AppError } from '../utils/AppError.js';

export const errorHandler = (error, req, res, next) => {
  if (error instanceof AppError) {
    return res.status(error.status).json({ status: 'error', message: error.message });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ status: 'error', message: 'El body no es un JSON válido' });
  }

  console.error(error);
  res.status(500).json({ status: 'error', message: 'Error interno del servidor' });
};
