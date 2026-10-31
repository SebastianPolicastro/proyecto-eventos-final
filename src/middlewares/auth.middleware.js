import { passportCall } from './passport.middleware.js';

export const auth = passportCall('current');
