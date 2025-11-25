const bcrypt = require('bcrypt');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const ROOT = path.join(__dirname, '..');
const DB_DIR = path.join(ROOT, 'data');

// Ensure data directory exists
if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });

const db = new Database(path.join(DB_DIR, 'database.db'));

// Initialize Table
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    usingDefault INTEGER NOT NULL DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// --- Helpers ---

function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

function getUserByUsername(username) {
  const stmt = db.prepare('SELECT * FROM users WHERE username = ?');
  return stmt.get(username);
}

function createUser(username, hashedPassword, usingDefault = 1) {
  const stmt = db.prepare('INSERT INTO users (username, password, usingDefault) VALUES (?, ?, ?)');
  try {
    const info = stmt.run(username, hashedPassword, usingDefault);
    return info.changes === 1;
  } catch (err) {
    return false;
  }
}

function updatePassword(username, hashedPassword) {
  // Update password AND set usingDefault to 0 (false)
  const stmt = db.prepare('UPDATE users SET password = ?, usingDefault = 0 WHERE username = ?');
  const info = stmt.run(hashedPassword, username);
  return info.changes === 1;
}

// --- NEW FUNCTION: Reset Admin ---
function resetAdmin() {
  const defaultPass = 'admin';
  const hashed = hashPassword(defaultPass);

  // Update password back to 'admin' AND set usingDefault back to 1 (true)
  const stmt = db.prepare('UPDATE users SET password = ?, usingDefault = 1 WHERE username = ?');
  try {
    stmt.run(hashed, 'admin');
    console.log('System: Admin password has been reset to default (admin).');
  } catch (err) {
    console.error('Failed to reset admin:', err);
  }
}

// --- Exports ---

function authenticate(username, password) {
  const user = getUserByUsername(username);
  if (!user) {
    console.log(`[AUTH] User not found: ${username}`);
    return false;
  }
  const match = bcrypt.compareSync(password, user.password);
  console.log(`[AUTH] Login attempt for ${username}: ${match ? 'SUCCESS' : 'FAILED'}`);
  return match;
}

function isDefaultPassword(username) {
  const user = getUserByUsername(username);
  if (!user) return false;
  return user.usingDefault === 1;
}

function changePassword(username, newPassword) {
  if (!newPassword || newPassword.length < 8) return false;
  const hashed = hashPassword(newPassword);
  return updatePassword(username, hashed);
}

function initAuth() {
  const admin = getUserByUsername('admin');
  if (!admin) {
    createUser('admin', hashPassword('admin'), 1);
    console.log('> Default "admin" user created.');
  }
}

// Added resetAdmin to exports below
module.exports = { initAuth, authenticate, isDefaultPassword, changePassword, resetAdmin };