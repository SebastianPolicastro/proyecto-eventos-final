import { randomBytes } from 'node:crypto';

export const generateReservationCode = () => `TKT-${randomBytes(4).toString('hex').toUpperCase()}`;
