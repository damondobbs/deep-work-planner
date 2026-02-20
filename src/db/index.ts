import { drizzle } from 'drizzle-orm/sql-js';
import * as schema from './schema';
import initSqlJs, { type Database } from 'sql.js';

let db: ReturnType<typeof drizzle> | null = null;
let sqlDb: Database | null = null;

const DB_PATH = '/tmp/deepwork-planner.db';

export async function getDb() {
  if (db) return db;

  const SQL = await initSqlJs();
  
  let data: Uint8Array | undefined;
  try {
    const fs = await import('fs');
    if (fs.existsSync(DB_PATH)) {
      const fileBuffer = fs.readFileSync(DB_PATH);
      data = new Uint8Array(fileBuffer);
    }
  } catch {
    // File doesn't exist yet
  }

  sqlDb = new SQL.Database(data);
  
  initTables(sqlDb);
  
  db = drizzle(sqlDb, { schema });

  return db;
}

function initTables(db: Database) {
  db.run(`
    CREATE TABLE IF NOT EXISTS initiatives (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      initiative_id TEXT REFERENCES initiatives(id),
      name TEXT NOT NULL,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'backlog',
      deep_work_hours_estimated INTEGER DEFAULT 0,
      deep_work_hours_logged INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      project_id TEXT REFERENCES projects(id),
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'deep',
      status TEXT NOT NULL DEFAULT 'todo',
      estimated_minutes INTEGER DEFAULT 0,
      actual_minutes INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS weekly_plans (
      id TEXT PRIMARY KEY,
      week_start TEXT NOT NULL UNIQUE,
      narrative TEXT,
      deep_work_target_hours INTEGER DEFAULT 0,
      shallow_work_budget_hours INTEGER DEFAULT 0,
      meeting_hours INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS weekly_plan_projects (
      id TEXT PRIMARY KEY,
      weekly_plan_id TEXT NOT NULL REFERENCES weekly_plans(id),
      project_id TEXT NOT NULL REFERENCES projects(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS daily_plans (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL UNIQUE,
      notes TEXT,
      revision_count INTEGER DEFAULT 0,
      deep_work_minutes_logged INTEGER DEFAULT 0,
      shallow_work_minutes_logged INTEGER DEFAULT 0,
      shutdown_completed INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS time_blocks (
      id TEXT PRIMARY KEY,
      daily_plan_id TEXT NOT NULL REFERENCES daily_plans(id),
      task_ids TEXT,
      label TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'deep',
      start_minutes INTEGER NOT NULL,
      duration_minutes INTEGER NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS quick_tasks (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'shallow',
      status TEXT NOT NULL DEFAULT 'todo',
      created_at TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS shutdown_entries (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL UNIQUE,
      loose_thoughts TEXT,
      tomorrow_priority TEXT,
      completed_at TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS shutdown_task_triage (
      id TEXT PRIMARY KEY,
      shutdown_entry_id TEXT NOT NULL REFERENCES shutdown_entries(id),
      task_name TEXT NOT NULL,
      task_id TEXT,
      action TEXT NOT NULL,
      note TEXT
    )
  `);
}

export async function saveDb() {
  if (!sqlDb) return;
  
  const fs = await import('fs');
  const data = sqlDb.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}
