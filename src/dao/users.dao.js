import { User } from '../models/User.js';

export class UserDAO {
  findById(id) {
    return User.findById(id);
  }

  findOne(filter) {
    return User.findOne(filter);
  }

  find(filter = {}) {
    return User.find(filter);
  }

  create(data) {
    return User.create(data);
  }

  update(id, data) {
    return User.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  }

  count(filter = {}) {
    return User.countDocuments(filter);
  }
}

export const userDAO = new UserDAO();
