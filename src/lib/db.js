import "server-only";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

export const DATA_DIR = path.join(process.cwd(), "data");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS businesses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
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
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS platform_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  bank_name TEXT DEFAULT '',
  bank_branch TEXT DEFAULT '',
  bank_account_name TEXT DEFAULT '',
  bank_account_no TEXT DEFAULT '',
  contact_phone TEXT DEFAULT '',
  contact_whatsapp TEXT DEFAULT '',
  monthly_price REAL NOT NULL DEFAULT 1500,
  note TEXT DEFAULT ''
);
INSERT OR IGNORE INTO platform_settings (id) VALUES (1);

CREATE TABLE IF NOT EXISTS subscription_requests (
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
);
CREATE INDEX IF NOT EXISTS idx_sub_req_business ON subscription_requests(business_id, status);

CREATE TABLE IF NOT EXISTS products (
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
);
CREATE INDEX IF NOT EXISTS idx_products_business ON products(business_id);

CREATE TABLE IF NOT EXISTS variants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id),
  size TEXT NOT NULL,
  color TEXT NOT NULL,
  color_hex TEXT DEFAULT '#111827',
  stock INTEGER NOT NULL DEFAULT 0,
  UNIQUE(product_id, size, color)
);
CREATE INDEX IF NOT EXISTS idx_variants_product ON variants(product_id);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id INTEGER NOT NULL REFERENCES businesses(id),
  code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT DEFAULT '',
  note TEXT DEFAULT '',
  payment_method TEXT NOT NULL,           -- COD | BANK
  payment_slip TEXT,
  payment_status TEXT NOT NULL DEFAULT 'UNPAID', -- UNPAID | PAID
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
);
CREATE INDEX IF NOT EXISTS idx_orders_business ON orders(business_id, status);

CREATE TABLE IF NOT EXISTS order_items (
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
);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS order_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  status TEXT NOT NULL,
  note TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_history_order ON order_history(order_id);
`;

function open() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(path.join(DATA_DIR, "app.db"));
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);
  // Safe column migration for existing databases
  const cols = new Set(db.prepare("PRAGMA table_info(businesses)").all().map((c) => c.name));
  if (!cols.has("subscription_status")) db.exec("ALTER TABLE businesses ADD COLUMN subscription_status TEXT NOT NULL DEFAULT 'NONE';");
  if (!cols.has("subscription_expires_at")) db.exec("ALTER TABLE businesses ADD COLUMN subscription_expires_at TEXT;");
  if (!cols.has("subscription_months")) db.exec("ALTER TABLE businesses ADD COLUMN subscription_months INTEGER NOT NULL DEFAULT 0;");
  const pCols = new Set(db.prepare("PRAGMA table_info(products)").all().map((c) => c.name));
  if (!pCols.has("made_to_order")) db.exec("ALTER TABLE products ADD COLUMN made_to_order INTEGER NOT NULL DEFAULT 0;");
  return db;
}

// Reuse a single connection across hot reloads in development
const globalForDb = globalThis;
export const db = globalForDb.__stockDb || (globalForDb.__stockDb = open());

/** Run fn inside a SQLite transaction (synchronous). */
export function tx(fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

/** Convert null-prototype rows from node:sqlite into plain objects (safe to pass to client components). */
export function plain(row) {
  return row ? { ...row } : row;
}
export function plainAll(rows) {
  return rows.map((r) => ({ ...r }));
}
