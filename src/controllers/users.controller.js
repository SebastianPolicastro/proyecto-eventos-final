import * as usersService from '../services/users.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getUsers = asyncHandler(async (req, res) => {
  const users = await usersService.getUsers();
  res.status(200).json({ status: 'success', payload: users });
});
