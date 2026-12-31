const Database = require('better-sqlite3');
const path = 'C:/Users/shanj/AppData/Roaming/ERPDemoModel/erp_native.db';
try {
  const db = new Database(path);
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  console.log('Tables found:', tables.map(t => t.name));
  const users = db.prepare("SELECT * FROM Users").all();
  console.log('Users count:', users.length, users);
} catch (err) {
  console.error('SQLite Error:', err.message);
}
