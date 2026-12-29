import "server-only";
import { createClient } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";

export const DATA_DIR = path.join(process.cwd(), "data");

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS businesses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL DEFAULT '',
    tagline TEXT DEFAULT '',
    logo TEXT,
    address TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    whatsapp TEXT DEFAULT '',
    bank_name TEXT DEFAULT '',
    bank_branch TEXT DEFAULT '',
    bank_account_name TEXT DEFAULT '',
    bank_account_no TEXT DEFAULT '',
    delivery_fee REAL NOT NULL DEFAULT 400,
    invoice_seq INTEGER NOT NULL DEFAULT 0,
    subscription_status TEXT NOT NULL DEFAULT 'NONE',
    subscription_expires_at TEXT,
    subscription_months INTEGER NOT NULL DEFAULT 0,
    expiry_warned_at TEXT,
    expired_notified_at TEXT,
    enable_online INTEGER NOT NULL DEFAULT 1,
    enable_local INTEGER NOT NULL DEFAULT 1,
    enable_projects INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS platform_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    bank_name TEXT DEFAULT '',
    bank_branch TEXT DEFAULT '',
    bank_account_name TEXT DEFAULT '',
    bank_account_no TEXT DEFAULT '',
    contact_phone TEXT DEFAULT '',
    contact_whatsapp TEXT DEFAULT '',
    monthly_price REAL NOT NULL DEFAULT 1500,
    note TEXT DEFAULT ''
  )`,
  `INSERT OR IGNORE INTO platform_settings (id) VALUES (1)`,
  `CREATE TABLE IF NOT EXISTS subscription_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL REFERENCES businesses(id),
    months_requested INTEGER NOT NULL DEFAULT 1,
    months_approved INTEGER,
    amount REAL NOT NULL DEFAULT 0,
    slip TEXT,
    reference TEXT DEFAULT '',
    note TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'PENDING',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    reviewed_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sub_req_business ON subscription_requests(business_id, status)`,
  `CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL REFERENCES businesses(id),
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    images TEXT NOT NULL DEFAULT '[]',
    selling_price REAL NOT NULL DEFAULT 0,
    cost_price REAL NOT NULL DEFAULT 0,
    made_to_order INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    deleted INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_products_business ON products(business_id)`,
  `CREATE TABLE IF NOT EXISTS variants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(id),
    size TEXT NOT NULL,
    color TEXT NOT NULL,
    color_hex TEXT DEFAULT '#111827',
    stock INTEGER NOT NULL DEFAULT 0,
    UNIQUE(product_id, size, color)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_variants_product ON variants(product_id)`,
  `CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL REFERENCES businesses(id),
    code TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    address TEXT NOT NULL,
    city TEXT DEFAULT '',
    note TEXT DEFAULT '',
    payment_method TEXT NOT NULL,
    payment_slip TEXT,
    payment_status TEXT NOT NULL DEFAULT 'UNPAID',
    status TEXT NOT NULL DEFAULT 'PENDING',
    subtotal REAL NOT NULL,
    delivery_fee REAL NOT NULL,
    total REAL NOT NULL,
    cost_total REAL NOT NULL,
    stock_deducted INTEGER NOT NULL DEFAULT 0,
    invoice_no TEXT,
    invoice_date TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_orders_business ON orders(business_id, status)`,
  `CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id),
    product_id INTEGER,
    variant_id INTEGER,
    product_name TEXT NOT NULL,
    image TEXT,
    size TEXT NOT NULL,
    color TEXT NOT NULL,
    qty INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    unit_cost REAL NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id)`,
  `CREATE TABLE IF NOT EXISTS order_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id),
    status TEXT NOT NULL,
    note TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_history_order ON order_history(order_id)`,
  `CREATE TABLE IF NOT EXISTS uploaded_files (
    name TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    mime TEXT NOT NULL,
    data TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS local_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL REFERENCES businesses(id),
    sku TEXT DEFAULT '',
    name TEXT NOT NULL,
    group_name TEXT DEFAULT '',
    unit TEXT NOT NULL DEFAULT 'pcs',
    supplier TEXT DEFAULT '',
    location TEXT DEFAULT '',
    cost_price REAL NOT NULL DEFAULT 0,
    selling_price REAL NOT NULL DEFAULT 0,
    stock REAL NOT NULL DEFAULT 0,
    min_stock REAL NOT NULL DEFAULT 5,
    note TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_local_items_business ON local_items(business_id)`,
  `CREATE TABLE IF NOT EXISTS local_movements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL REFERENCES businesses(id),
    item_id INTEGER NOT NULL REFERENCES local_items(id),
    item_name TEXT NOT NULL,
    type TEXT NOT NULL,
    qty REAL NOT NULL,
    unit_price REAL NOT NULL DEFAULT 0,
    unit_cost REAL NOT NULL DEFAULT 0,
    customer_name TEXT DEFAULT '',
    payment_method TEXT DEFAULT 'CASH',
    invoice_no TEXT,
    share_code TEXT,
    note TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_local_mov_business ON local_movements(business_id)`,
  `CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL REFERENCES businesses(id),
    name TEXT NOT NULL,
    project_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    connect_local INTEGER NOT NULL DEFAULT 0,
    note TEXT DEFAULT '',
    finished_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_projects_business ON projects(business_id, status)`,
  `CREATE TABLE IF NOT EXISTS project_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL REFERENCES projects(id),
    business_id INTEGER NOT NULL REFERENCES businesses(id),
    kind TEXT NOT NULL,
    title TEXT NOT NULL,
    amount REAL NOT NULL DEFAULT 0,
    qty REAL DEFAULT 1,
    unit TEXT DEFAULT '',
    customer_name TEXT DEFAULT '',
    customer_phone TEXT DEFAULT '',
    bill_photo TEXT,
    invoice_no TEXT,
    share_code TEXT,
    note TEXT DEFAULT '',
    entry_date TEXT DEFAULT (datetime('now')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_project_entries_project ON project_entries(project_id, kind)`,
];

const g = globalThis;

function getDbDir() {
  return process.env.VERCEL ? "/tmp/stockmate-data" : DATA_DIR;
}

function getClient() {
  if (g.__stockLibsql) return g.__stockLibsql;
  const url = process.env.TURSO_DATABASE_URL || `file:${path.join(getDbDir(), "app.db")}`;
  if (url.startsWith("file:")) {
    fs.mkdirSync(getDbDir(), { recursive: true });
  }
  g.__stockLibsql = createClient({
    url,
    authToken: process.env.TURSO_AUTH_TOKEN || undefined,
  });
  return g.__stockLibsql;
}

async function initSchema() {
  const client = getClient();
  if (!process.env.TURSO_DATABASE_URL) {
    await client.execute("PRAGMA journal_mode = WAL");
    await client.execute("PRAGMA busy_timeout = 5000");
  }
  await client.execute("PRAGMA foreign_keys = ON");
  for (const sql of STATEMENTS) {
    await client.execute(sql);
  }
  // Safe column migrations for existing databases
  const bCols = new Set((await client.execute("PRAGMA table_info(businesses)")).rows.map((c) => c.name));
  if (!bCols.has("category")) await client.execute("ALTER TABLE businesses ADD COLUMN category TEXT NOT NULL DEFAULT ''");
  if (!bCols.has("subscription_status")) await client.execute("ALTER TABLE businesses ADD COLUMN subscription_status TEXT NOT NULL DEFAULT 'NONE'");
  if (!bCols.has("subscription_expires_at")) await client.execute("ALTER TABLE businesses ADD COLUMN subscription_expires_at TEXT");
  if (!bCols.has("subscription_months")) await client.execute("ALTER TABLE businesses ADD COLUMN subscription_months INTEGER NOT NULL DEFAULT 0");
  if (!bCols.has("expiry_warned_at")) await client.execute("ALTER TABLE businesses ADD COLUMN expiry_warned_at TEXT");
  if (!bCols.has("expired_notified_at")) await client.execute("ALTER TABLE businesses ADD COLUMN expired_notified_at TEXT");
  if (!bCols.has("enable_online")) await client.execute("ALTER TABLE businesses ADD COLUMN enable_online INTEGER NOT NULL DEFAULT 1");
  if (!bCols.has("enable_local")) await client.execute("ALTER TABLE businesses ADD COLUMN enable_local INTEGER NOT NULL DEFAULT 1");
  if (!bCols.has("enable_projects")) await client.execute("ALTER TABLE businesses ADD COLUMN enable_projects INTEGER NOT NULL DEFAULT 1");

  const pCols = new Set((await client.execute("PRAGMA table_info(products)")).rows.map((c) => c.name));
  if (!pCols.has("made_to_order")) await client.execute("ALTER TABLE products ADD COLUMN made_to_order INTEGER NOT NULL DEFAULT 0");

  const lmCols = new Set((await client.execute("PRAGMA table_info(local_movements)")).rows.map((c) => c.name));
  if (!lmCols.has("invoice_no")) await client.execute("ALTER TABLE local_movements ADD COLUMN invoice_no TEXT");
  if (!lmCols.has("share_code")) await client.execute("ALTER TABLE local_movements ADD COLUMN share_code TEXT");

  const prjCols = new Set((await client.execute("PRAGMA table_info(projects)")).rows.map((c) => c.name));
  if (!prjCols.has("connect_local")) await client.execute("ALTER TABLE projects ADD COLUMN connect_local INTEGER NOT NULL DEFAULT 0");
}

function ready() {
  if (!g.__stockSchemaReady) {
    g.__stockSchemaReady = initSchema().catch((err) => {
      g.__stockSchemaReady = null;
      throw err;
    });
  }
  return g.__stockSchemaReady;
}

function wrapRunner(runner) {
  return {
    async queryOne(sql, args = []) {
      const res = await runner.execute({ sql, args });
      return res.rows[0] ? { ...res.rows[0] } : null;
    },
    async queryAll(sql, args = []) {
      const res = await runner.execute({ sql, args });
      return res.rows.map((r) => ({ ...r }));
    },
    async execute(sql, args = []) {
      const res = await runner.execute({ sql, args });
      return {
        changes: Number(res.rowsAffected || 0),
        lastInsertRowid: res.lastInsertRowid != null ? Number(res.lastInsertRowid) : 0,
      };
    },
  };
}

export async function queryOne(sql, args = []) {
  await ready();
  return wrapRunner(getClient()).queryOne(sql, args);
}

export async function queryAll(sql, args = []) {
  await ready();
  return wrapRunner(getClient()).queryAll(sql, args);
}

export async function execute(sql, args = []) {
  await ready();
  return wrapRunner(getClient()).execute(sql, args);
}

/** Run async fn(t) inside a SQLite/Turso write transaction */
export async function tx(fn) {
  await ready();
  const t = await getClient().transaction("write");
  try {
    const result = await fn(wrapRunner(t));
    await t.commit();
    return result;
  } catch (err) {
    try {
      await t.rollback();
    } catch {
      // ignore rollback error
    }
    throw err;
  }
}
