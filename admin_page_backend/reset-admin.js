const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const dbDir = path.join(__dirname, 'db');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(path.join(__dirname, 'db', 'admins.db'));

// Создаем таблицу если её нет
db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_by INTEGER,
    FOREIGN KEY (created_by) REFERENCES admins(id)
  )
`);

// Удаляем всех существующих админов
db.prepare('DELETE FROM admins').run();

// Создаем нового супер-админа
const defaultEmail = process.env.DEFAULT_ADMIN_EMAIL || 'admin@dotclicker.com';
const defaultPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'admin123';
const hashedPassword = bcrypt.hashSync(defaultPassword, 10);

db.prepare(`
  INSERT INTO admins (email, password, role)
  VALUES (?, ?, 'super_admin')
`).run(defaultEmail, hashedPassword);

console.log('✅ Admin database reset successfully!');
console.log(`📧 Email: ${defaultEmail}`);
console.log(`🔑 Password: ${defaultPassword}`);
console.log('\n⚠️  Remember to change the password in production!');

db.close();

