import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { seedProducts } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

export function writeDb(db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}

export function initDb(force = false) {
  if (fs.existsSync(DB_FILE) && !force) return;
  const db = {
    products: seedProducts,
    users: [
      {
        id: 'u-admin',
        name: 'Aarav Mehta',
        email: 'admin@lumora.in',
        phone: '9876500000',
        passwordHash: bcrypt.hashSync('Admin@123', 10),
        role: 'admin',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'u-demo',
        name: 'Riya Sharma',
        email: 'demo@lumora.in',
        phone: '9876543210',
        passwordHash: bcrypt.hashSync('Demo@123', 10),
        role: 'customer',
        createdAt: new Date().toISOString(),
      },
    ],
    orders: [],
    subscribers: [],
  };
  writeDb(db);
}

export function readDb() {
  if (!fs.existsSync(DB_FILE)) initDb();
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

initDb();
