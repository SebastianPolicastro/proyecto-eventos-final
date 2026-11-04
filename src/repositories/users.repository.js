import { userDAO } from '../dao/users.dao.js';
import { AppError } from '../utils/AppError.js';

const DUPLICATE_KEY_ERROR = 11000;

export class UserRepository {
  constructor(dao) {
    this.dao = dao;
  }

  findById(id) {
    return this.dao.findById(id);
  }

  findByEmail(email) {
    return this.dao.findOne({ email });
  }

  findAll() {
    return this.dao.find();
  }

  async createUser(userData) {
    try {
      return await this.dao.create(userData);
    } catch (error) {
      if (error.code === DUPLICATE_KEY_ERROR) {
        throw new AppError('El email ya está registrado', 409);
      }
      throw error;
    }
  }
}

export const userRepository = new UserRepository(userDAO);
