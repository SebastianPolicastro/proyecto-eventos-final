import * as usersRepository from '../repositories/users.repository.js';
import { toPublicUser } from '../utils/mappers.js';

export const getUsers = async () => {
  const users = await usersRepository.getAll();
  return users.map(toPublicUser);
};
