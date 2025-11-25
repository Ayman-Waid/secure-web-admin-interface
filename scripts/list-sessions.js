// scripts/list-sessions.js
const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'data', 'sessions.db');
const db = new Database(dbPath, { readonly: true });

const rows = db.prepare('SELECT sid, expire, sess FROM sessions').all();
console.log(rows.map(r => ({ sid: r.sid, expire: r.expire, sess: r.sess ? JSON.parse(r.sess) : null })));
