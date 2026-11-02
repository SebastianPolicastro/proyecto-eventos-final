import { passportCall } from './passport.middleware.js';

export const auth = passportCall('current');

export const optionalAuth = (req, res, next) =>
  req.cookies?.currentUser ? auth(req, res, next) : next();
