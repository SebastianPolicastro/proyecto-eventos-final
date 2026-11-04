import { userRepository } from '../repositories/users.repository.js';

export const getUsers = () => userRepository.findAll();
