import { config } from '../server/config/env.js';
import { ElectoralDatabase } from '../server/db/database.js';
import { seedDatabase } from '../server/db/seedData.js';

const reset = process.argv.includes('--reset');

const db = await ElectoralDatabase.open(config.dbPath);
const res = seedDatabase(db, { reset });
console.log(res.message, `(${config.dbPath})`);
db.close();
