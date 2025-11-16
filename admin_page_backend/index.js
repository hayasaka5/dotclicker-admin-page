const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
require('dotenv').config();
const logger = require('./logger');

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

app.use(cors({
  origin: function (origin, callback) {
    // Разрешаем запросы без origin (например, Postman) и с localhost на любом порту
    if (!origin || origin.startsWith('http://localhost:') || origin.startsWith('https://localhost:')) {
      callback(null, true);
    } else if (process.env.ADMIN_FRONTEND_ORIGIN && origin === process.env.ADMIN_FRONTEND_ORIGIN) {
      callback(null, true);
    } else {
      callback(null, true); // В разработке разрешаем все
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Создаем папку для БД если её нет
const dbDir = path.join(__dirname, 'db');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Подключение к БД
const db = new Database(path.join(__dirname, 'db', 'admins.db'));

// Инициализация БД
function initDatabase() {
  // Таблица админов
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

  // Проверяем наличие главного админа
  const mainAdmin = db.prepare('SELECT * FROM admins WHERE role = ?').get('super_admin');
  if (!mainAdmin) {
    // Создаем главного админа по умолчанию
    const defaultEmail = process.env.DEFAULT_ADMIN_EMAIL || 'admin@dotclicker.com';
    const defaultPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'admin123';
    const hashedPassword = bcrypt.hashSync(defaultPassword, 10);
    
    db.prepare(`
      INSERT INTO admins (email, password, role)
      VALUES (?, ?, 'super_admin')
    `).run(defaultEmail, hashedPassword);
    
    logger.info(`Default super admin created: ${defaultEmail}`);
    logger.warn(`Default password: ${defaultPassword} - CHANGE IN PRODUCTION!`);
  }

  logger.info('Admin database initialized', { tables: ['admins'] });
}

initDatabase();

// Middleware для проверки JWT
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    logger.auth('Access attempt without token', { path: req.path });
    return res.status(401).json({ status: 'error', message: 'Token not provided' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      logger.auth('Invalid token', { error: err.message });
      return res.status(403).json({ status: 'error', message: 'Invalid token' });
    }
    logger.auth('Token verified', { userId: user.id, email: user.email, role: user.role });
    req.user = user;
    next();
  });
}

// Middleware для проверки роли супер-админа
function requireSuperAdmin(req, res, next) {
  if (req.user.role !== 'super_admin') {
    logger.auth('Access denied - super admin required', { userId: req.user.id, role: req.user.role });
    return res.status(403).json({ status: 'error', message: 'Super admin privileges required' });
  }
  next();
}

// Логин
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      logger.auth('Login attempt - missing credentials', { email: email || 'missing' });
      return res.status(400).json({ status: 'error', message: 'Email and password are required' });
    }

    const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);

    if (!admin) {
      logger.auth('Login attempt - admin not found', { email });
      logger.api('POST', '/api/auth/login', 401, { reason: 'Admin not found' });
      return res.status(401).json({ status: 'error', message: 'Invalid email or password' });
    }

    const isValidPassword = await bcrypt.compare(password, admin.password);

    if (!isValidPassword) {
      logger.auth('Login attempt - invalid password', { email });
      logger.api('POST', '/api/auth/login', 401, { reason: 'Invalid password' });
      return res.status(401).json({ status: 'error', message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: admin.id, email: admin.email, role: admin.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    logger.auth('Login successful', { email: admin.email, role: admin.role });
    logger.api('POST', '/api/auth/login', 200, { email: admin.email });

    res.json({
      status: 'success',
      token,
      user: {
        id: admin.id,
        email: admin.email,
        role: admin.role
      }
    });
  } catch (error) {
    logger.error('Login error', error);
    logger.api('POST', '/api/auth/login', 500, { error: error.message });
    res.status(500).json({ status: 'error', message: 'Server error' });
  }
});

// Проверка токена
app.get('/api/auth/verify', authenticateToken, (req, res) => {
  const admin = db.prepare('SELECT id, email, role FROM admins WHERE id = ?').get(req.user.id);
  if (!admin) {
    logger.auth('Admin not found', { userId: req.user.id });
    return res.status(404).json({ status: 'error', message: 'Admin not found' });
  }
  logger.api('GET', '/api/auth/verify', 200, { userId: admin.id });
  res.json({ status: 'success', user: admin });
});

// Получение статистики из dotclicker-backend
app.get('/api/statistics', authenticateToken, async (req, res) => {
  try {
    const dotclickerBackendUrl = process.env.DOTCLICKER_BACKEND_URL || 'http://localhost:8080';
    logger.api('GET', '/api/statistics', 200, { userId: req.user.id });
    const response = await axios.get(`${dotclickerBackendUrl}/api/statistics`);
    
    logger.database('Statistics retrieved from game backend', { 
      totalGames: response.data.data?.totalGames,
      totalPlayers: response.data.data?.totalPlayers 
    });
    res.json({ status: 'success', data: response.data.data });
  } catch (error) {
    logger.error('Error getting statistics from game backend', error);
    logger.api('GET', '/api/statistics', 500, { error: error.message });
    res.status(500).json({ 
      status: 'error', 
      message: 'Failed to get statistics',
      error: error.message 
    });
  }
});

// Получение списка админов (только для супер-админа)
app.get('/api/admins', authenticateToken, requireSuperAdmin, (req, res) => {
  try {
    const admins = db.prepare(`
      SELECT a.id, a.email, a.role, a.created_at, 
             creator.email as created_by_email
      FROM admins a
      LEFT JOIN admins creator ON a.created_by = creator.id
      ORDER BY a.created_at DESC
    `).all();

    logger.api('GET', '/api/admins', 200, { userId: req.user.id });
    logger.database('Admins list retrieved', { count: admins.length });
    res.json({ status: 'success', data: admins });
  } catch (error) {
    logger.error('Error getting admins list', error);
    logger.api('GET', '/api/admins', 500, { error: error.message });
    res.status(500).json({ status: 'error', message: 'Server error' });
  }
});

// Создание нового админа (только для супер-админа)
app.post('/api/admins', authenticateToken, requireSuperAdmin, async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      logger.api('POST', '/api/admins', 400, { reason: 'Missing email or password' });
      return res.status(400).json({ status: 'error', message: 'Email and password are required' });
    }

    // Проверяем существование админа
    const existing = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);
    if (existing) {
      logger.api('POST', '/api/admins', 400, { reason: 'Admin already exists', email });
      return res.status(400).json({ status: 'error', message: 'Admin with this email already exists' });
    }

    // Хешируем пароль
    const hashedPassword = await bcrypt.hash(password, 10);

    // Определяем роль (по умолчанию 'admin', нельзя создать другого super_admin)
    const adminRole = role === 'super_admin' ? 'admin' : (role || 'admin');

    // Создаем админа
    const result = db.prepare(`
      INSERT INTO admins (email, password, role, created_by)
      VALUES (?, ?, ?, ?)
    `).run(email, hashedPassword, adminRole, req.user.id);

    const newAdmin = db.prepare('SELECT id, email, role, created_at FROM admins WHERE id = ?').get(result.lastInsertRowid);

    logger.auth('Admin created', { createdBy: req.user.id, newAdminId: newAdmin.id, email: newAdmin.email });
    logger.api('POST', '/api/admins', 200, { createdBy: req.user.id, newAdminId: newAdmin.id });
    logger.database('Admin created', { adminId: newAdmin.id, email: newAdmin.email, role: newAdmin.role });
    res.json({ status: 'success', data: newAdmin });
  } catch (error) {
    logger.error('Error creating admin', error);
    logger.api('POST', '/api/admins', 500, { error: error.message });
    res.status(500).json({ status: 'error', message: 'Server error' });
  }
});

// Удаление админа (только для супер-админа)
app.delete('/api/admins/:id', authenticateToken, requireSuperAdmin, (req, res) => {
  try {
    const adminId = parseInt(req.params.id);

    if (adminId === req.user.id) {
      logger.auth('Attempt to delete self', { userId: req.user.id });
      return res.status(400).json({ status: 'error', message: 'Cannot delete yourself' });
    }

    const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(adminId);
    if (!admin) {
      logger.api('DELETE', `/api/admins/${adminId}`, 404, { reason: 'Admin not found' });
      return res.status(404).json({ status: 'error', message: 'Admin not found' });
    }

    if (admin.role === 'super_admin') {
      logger.auth('Attempt to delete super admin', { userId: req.user.id, targetAdminId: adminId });
      return res.status(403).json({ status: 'error', message: 'Cannot delete super admin' });
    }

    db.prepare('DELETE FROM admins WHERE id = ?').run(adminId);

    logger.auth('Admin deleted', { deletedBy: req.user.id, deletedAdminId: adminId });
    logger.api('DELETE', `/api/admins/${adminId}`, 200, { deletedBy: req.user.id });
    logger.database('Admin deleted', { adminId });
    res.json({ status: 'success', message: 'Admin deleted' });
  } catch (error) {
    logger.error('Error deleting admin', error);
    logger.api('DELETE', `/api/admins/${adminId}`, 500, { error: error.message });
    res.status(500).json({ status: 'error', message: 'Server error' });
  }
});

// Изменение роли админа (только для супер-админа)
app.patch('/api/admins/:id/role', authenticateToken, requireSuperAdmin, (req, res) => {
  try {
    const adminId = parseInt(req.params.id);
    const { role } = req.body;

    if (!role || (role !== 'admin' && role !== 'super_admin')) {
      logger.api('PATCH', `/api/admins/${adminId}/role`, 400, { reason: 'Invalid role', role });
      return res.status(400).json({ status: 'error', message: 'Invalid role' });
    }

    const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(adminId);
    if (!admin) {
      logger.api('PATCH', `/api/admins/${adminId}/role`, 404, { reason: 'Admin not found' });
      return res.status(404).json({ status: 'error', message: 'Admin not found' });
    }

    // Нельзя изменить роль супер-админа
    if (admin.role === 'super_admin' && role !== 'super_admin') {
      logger.auth('Attempt to change super admin role', { userId: req.user.id, targetAdminId: adminId });
      return res.status(403).json({ status: 'error', message: 'Cannot change super admin role' });
    }

    // Нельзя сделать другого админа супер-админом (только текущий супер-админ может быть супер-админом)
    if (role === 'super_admin' && adminId !== req.user.id) {
      logger.auth('Attempt to make another admin super admin', { userId: req.user.id, targetAdminId: adminId });
      return res.status(403).json({ status: 'error', message: 'Cannot assign super admin role to another admin' });
    }

    db.prepare('UPDATE admins SET role = ? WHERE id = ?').run(role, adminId);

    const updatedAdmin = db.prepare('SELECT id, email, role FROM admins WHERE id = ?').get(adminId);

    logger.auth('Admin role updated', { updatedBy: req.user.id, adminId, newRole: role });
    logger.api('PATCH', `/api/admins/${adminId}/role`, 200, { updatedBy: req.user.id });
    logger.database('Admin role updated', { adminId, newRole: role });
    res.json({ status: 'success', data: updatedAdmin });
  } catch (error) {
    logger.error('Error updating admin role', error);
    logger.api('PATCH', `/api/admins/${adminId}/role`, 500, { error: error.message });
    res.status(500).json({ status: 'error', message: 'Server error' });
  }
});

app.listen(PORT, () => {
  logger.info(`Admin backend server started on http://localhost:${PORT}`);
});

