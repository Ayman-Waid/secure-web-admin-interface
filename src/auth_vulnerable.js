const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const ROOT = path.join(__dirname, '..');
const DB_DIR = path.join(ROOT, 'data');

if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });

// VULNERABILITY: Separate DB for vulnerable version
const db = new Database(path.join(DB_DIR, 'database_vuln.db'));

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

// VULNERABILITY: Weak hashing (MD5)
function hashPassword(password) {
  return crypto.createHash('md5').update(password).digest('hex');
}

function getUserByUsername(username) {
  // VULNERABILITY: SQL Injection
  const query = `SELECT * FROM users WHERE username = '${username}'`;
  try {
    const stmt = db.prepare(query);
    return stmt.get();
  } catch (err) {
    console.error("SQL Error:", err.message);
    return null;
  }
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
  const stmt = db.prepare('UPDATE users SET password = ?, usingDefault = 0 WHERE username = ?');
  const info = stmt.run(hashedPassword, username);
  return info.changes === 1;
}

function resetAdmin() {
  const defaultPass = 'admin';
  const hashed = hashPassword(defaultPass);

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
  // VULNERABILITY: SQL Injection possible via username
  const user = getUserByUsername(username);
  if (!user) {
    console.log(`[AUTH-VULN] User not found: ${username}`);
    return false;
  }

  // VULNERABILITY: Weak comparison
  const hashed = hashPassword(password);
  const match = user.password === hashed;
  console.log(`[AUTH-VULN] Login attempt for ${username}: ${match ? 'SUCCESS' : 'FAILED'}`);
  return match;
}

function isDefaultPassword(username) {
  const user = getUserByUsername(username);
  if (!user) return false;
  return user.usingDefault === 1;
}

function changePassword(username, newPassword) {
  // VULNERABILITY: No password complexity check
  if (!newPassword) return false;
  const hashed = hashPassword(newPassword);
  return updatePassword(username, hashed);
}

function initAuth() {
  // Check if admin exists using safe query to avoid initial errors
  const stmt = db.prepare("SELECT * FROM users WHERE username = 'admin'");
  const admin = stmt.get();

  if (!admin) {
    createUser('admin', hashPassword('admin'), 1);
    console.log('> Default "admin" user created (Vulnerable DB).');
  }
}

module.exports = { initAuth, authenticate, isDefaultPassword, changePassword, resetAdmin };
