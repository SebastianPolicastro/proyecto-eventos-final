import { env } from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { seedTestUsers } from '../src/services/seed.service.js';
import { logger } from '../src/utils/logger.js';

if (env.NODE_ENV === 'production') {
  logger.error('El seed de usuarios de prueba no se puede ejecutar en producción');
  process.exit(1);
}

try {
  await connectDB();
  const results = await seedTestUsers();
  results.forEach(({ email, role, created }) => {
    logger.info(`${created ? 'Creado' : 'Ya existía'}: ${email} (${role})`);
  });
} catch (error) {
  logger.error('No se pudieron crear los usuarios de prueba:', error.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
