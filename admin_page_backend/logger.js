const fs = require('fs');
const path = require('path');

// Создаем папку для логов если её нет
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const logFile = path.join(logsDir, `app-${new Date().toISOString().split('T')[0]}.log`);
const errorLogFile = path.join(logsDir, `error-${new Date().toISOString().split('T')[0]}.log`);
const authLogFile = path.join(logsDir, `auth-${new Date().toISOString().split('T')[0]}.log`);

// Форматирование даты и времени
function formatDateTime() {
  return new Date().toISOString();
}

// Запись в файл
function writeToFile(file, message) {
  try {
    fs.appendFileSync(file, message + '\n', 'utf8');
  } catch (error) {
    console.error('Error writing to log file:', error);
  }
}

const logger = {
  info: (message, data = null) => {
    const logMessage = `[${formatDateTime()}] [INFO] ${message}${data ? ' ' + JSON.stringify(data) : ''}`;
    console.log(logMessage);
    writeToFile(logFile, logMessage);
  },

  error: (message, error = null) => {
    const errorMessage = `[${formatDateTime()}] [ERROR] ${message}${error ? ' ' + (error.stack || error.toString()) : ''}`;
    console.error(errorMessage);
    writeToFile(logFile, errorMessage);
    writeToFile(errorLogFile, errorMessage);
  },

  warn: (message, data = null) => {
    const logMessage = `[${formatDateTime()}] [WARN] ${message}${data ? ' ' + JSON.stringify(data) : ''}`;
    console.warn(logMessage);
    writeToFile(logFile, logMessage);
  },

  debug: (message, data = null) => {
    if (process.env.NODE_ENV === 'development') {
      const logMessage = `[${formatDateTime()}] [DEBUG] ${message}${data ? ' ' + JSON.stringify(data) : ''}`;
      console.debug(logMessage);
      writeToFile(logFile, logMessage);
    }
  },

  // Специальные логи для авторизации
  auth: (message, data = null) => {
    const logMessage = `[${formatDateTime()}] [AUTH] ${message}${data ? ' ' + JSON.stringify(data) : ''}`;
    console.log(logMessage);
    writeToFile(logFile, logMessage);
    writeToFile(authLogFile, logMessage);
  },

  // Специальные логи для API
  api: (method, path, status, data = null) => {
    const logMessage = `[${formatDateTime()}] [API] ${method} ${path} ${status}${data ? ' ' + JSON.stringify(data) : ''}`;
    console.log(logMessage);
    writeToFile(logFile, logMessage);
  },

  // Специальные логи для базы данных
  database: (operation, data = null) => {
    const logMessage = `[${formatDateTime()}] [DATABASE] ${operation}${data ? ' ' + JSON.stringify(data) : ''}`;
    console.log(logMessage);
    writeToFile(logFile, logMessage);
  }
};

module.exports = logger;

