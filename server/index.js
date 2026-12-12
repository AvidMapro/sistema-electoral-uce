import { config } from './config/env.js';
import { getDatabase } from './db/database.js';
import { seedDatabase } from './db/seedData.js';
import { createApp } from './app.js';

async function bootstrap() {
  const db = await getDatabase(config.dbPath);
  const seedResult = seedDatabase(db);
  if (seedResult.seeded) {
    console.log('[DB]', seedResult.message);
  }

  const app = createApp(db);

  app.listen(config.port, () => {
    console.log('');
    console.log('===============================================================');
    console.log('  SISTEMA ELECTORAL UNIVERSITARIO — SERVIDOR ACTIVO');
    console.log(`  URL: http://localhost:${config.port}`);
    console.log(`  Base de datos: ${config.dbPath}`);
    console.log('===============================================================');
    console.log('');
  });
}

bootstrap().catch((err) => {
  console.error('Error al iniciar el servidor:', err);
  process.exit(1);
});
