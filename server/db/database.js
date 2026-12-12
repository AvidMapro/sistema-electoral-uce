import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';
import { config } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

let sqlPromise = null;

async function getSqlModule() {
  if (!sqlPromise) {
    sqlPromise = initSqlJs();
  }
  return sqlPromise;
}

export class ElectoralDatabase {
  constructor(db, filePath = null) {
    this.db = db;
    this.filePath = filePath;
    this.inTransaction = false;
  }

  static async open(filePath = config.dbPath) {
    const SQL = await getSqlModule();
    let db;
    if (filePath && filePath !== ':memory:' && fs.existsSync(filePath)) {
      const buffer = fs.readFileSync(filePath);
      db = new SQL.Database(buffer);
    } else {
      db = new SQL.Database();
    }
    const instance = new ElectoralDatabase(db, filePath === ':memory:' ? null : filePath);
    instance.initSchema();
    return instance;
  }

  initSchema() {
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    this.db.run('PRAGMA foreign_keys = ON;');
    this.db.exec(schemaSql);
    this.save();
  }

  save() {
    if (!this.filePath) return;
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const data = Buffer.from(this.db.export());
    const tmpPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tmpPath, data);
    fs.renameSync(tmpPath, this.filePath);
  }

  all(sql, params = []) {
    const stmt = this.db.prepare(sql);
    try {
      stmt.bind(params);
      const rows = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject());
      }
      return rows;
    } finally {
      stmt.free();
    }
  }

  get(sql, params = []) {
    const rows = this.all(sql, params);
    return rows.length > 0 ? rows[0] : null;
  }

  run(sql, params = []) {
    this.db.run(sql, params);
    const changes = this.db.getRowsModified();
    const idRow = this.get('SELECT last_insert_rowid() AS id');
    if (!this.inTransaction) {
      this.save();
    }
    return {
      changes,
      lastInsertRowid: idRow ? idRow.id : null,
    };
  }

  transaction(fn) {
    if (this.inTransaction) {
      return fn(this);
    }
    this.inTransaction = true;
    this.db.run('BEGIN TRANSACTION;');
    try {
      const result = fn(this);
      this.db.run('COMMIT;');
      this.inTransaction = false;
      this.save();
      return result;
    } catch (error) {
      try {
        this.db.run('ROLLBACK;');
      } catch {
        // Ignore rollback errors if transaction already aborted
      }
      this.inTransaction = false;
      throw error;
    }
  }

  close() {
    this.save();
    this.db.close();
  }
}

let sharedDb = null;

export async function getDatabase(filePath = config.dbPath) {
  if (!sharedDb) {
    sharedDb = await ElectoralDatabase.open(filePath);
  }
  return sharedDb;
}

export function setSharedDatabase(instance) {
  sharedDb = instance;
}
