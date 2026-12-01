import { userRepository } from '../repositories/users.repository.js';
import { hashPassword } from '../utils/hash.js';
import { ROLES } from '../config/roles.js';

const TEST_USERS = [
  { first_name: 'Admin', last_name: 'Prueba', email: 'admin@eventos.com', password: 'Admin1234', role: ROLES.ADMIN },
  { first_name: 'Organizador', last_name: 'Uno', email: 'organizer@eventos.com', password: 'Organizer1234', role: ROLES.ORGANIZER },
  { first_name: 'Organizador', last_name: 'Dos', email: 'organizer2@eventos.com', password: 'Organizer1234', role: ROLES.ORGANIZER },
  { first_name: 'Usuario', last_name: 'Prueba', email: 'user@eventos.com', password: 'User1234', role: ROLES.USER }
];

export const seedTestUsers = async () => {
  const results = [];

  for (const { password, ...userData } of TEST_USERS) {
    const existingUser = await userRepository.findByEmail(userData.email);

    if (!existingUser) {
      await userRepository.createUser({ ...userData, password: await hashPassword(password) });
    }

    results.push({ email: userData.email, role: userData.role, created: !existingUser });
  }

  return results;
};
