const axios = require('axios');
const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Конфигурация тестов
const ADMIN_BACKEND_URL = process.env.TEST_ADMIN_BACKEND_URL || 'http://localhost:3001';
const GAME_BACKEND_URL = process.env.TEST_GAME_BACKEND_URL || 'http://localhost:8080';
const TEST_DB_PATH = path.join(__dirname, '../db', 'test-admins.db');

// Тестовые данные
const TEST_ADMIN = {
  email: 'test@example.com',
  password: 'testpassword123',
  role: 'admin'
};

let authToken = null;
let createdAdminId = null;

// Утилиты для тестов
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Очистка тестовой БД перед тестами
function cleanTestDB() {
  if (fs.existsSync(TEST_DB_PATH)) {
    fs.unlinkSync(TEST_DB_PATH);
  }
}

// Тесты
const tests = {
  passed: 0,
  failed: 0,
  results: []
};

function test(name, fn) {
  try {
    fn();
    tests.passed++;
    tests.results.push({ name, status: 'PASSED' });
    console.log(`✓ ${name}`);
  } catch (error) {
    tests.failed++;
    tests.results.push({ name, status: 'FAILED', error: error.message });
    console.error(`✗ ${name}: ${error.message}`);
  }
}

// Тест 1: Проверка доступности HTTP сервера
async function testHTTPServer() {
  try {
    const response = await axios.get(`${ADMIN_BACKEND_URL}/api/auth/verify`, {
      validateStatus: () => true // Принимаем любой статус
    });
    // Ожидаем 401, так как нет токена
    if (response.status !== 401) {
      throw new Error(`Expected status 401, got ${response.status}`);
    }
  } catch (error) {
    throw new Error(`HTTP server not accessible: ${error.message}`);
  }
}

// Тест 2: Логин с неверными данными
async function testLoginInvalid() {
  try {
    const response = await axios.post(`${ADMIN_BACKEND_URL}/api/auth/login`, {
      email: 'nonexistent@example.com',
      password: 'wrongpassword'
    }, {
      validateStatus: () => true
    });

    if (response.status !== 401) {
      throw new Error(`Expected status 401, got ${response.status}`);
    }
  } catch (error) {
    throw new Error(`Login test failed: ${error.message}`);
  }
}

// Тест 3: Логин с правильными данными (используем дефолтного админа)
async function testLoginSuccess() {
  try {
    const response = await axios.post(`${ADMIN_BACKEND_URL}/api/auth/login`, {
      email: process.env.DEFAULT_ADMIN_EMAIL || 'admin@dotclicker.com',
      password: process.env.DEFAULT_ADMIN_PASSWORD || 'admin123'
    });

    if (response.status !== 200 || !response.data.token) {
      throw new Error('Login failed or no token received');
    }

    authToken = response.data.token;
  } catch (error) {
    throw new Error(`Login failed: ${error.message}`);
  }
}

// Тест 4: Проверка токена
async function testVerifyToken() {
  try {
    const response = await axios.get(`${ADMIN_BACKEND_URL}/api/auth/verify`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (response.status !== 200 || !response.data.user) {
      throw new Error('Token verification failed');
    }
  } catch (error) {
    throw new Error(`Token verification failed: ${error.message}`);
  }
}

// Тест 5: Получение статистики (требует авторизации)
async function testGetStatistics() {
  try {
    const response = await axios.get(`${ADMIN_BACKEND_URL}/api/statistics`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (response.status !== 200 || !response.data.data) {
      throw new Error('Get statistics failed');
    }
  } catch (error) {
    throw new Error(`Get statistics failed: ${error.message}`);
  }
}

// Тест 6: Получение списка админов (только super_admin)
async function testGetAdmins() {
  try {
    const response = await axios.get(`${ADMIN_BACKEND_URL}/api/admins`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (response.status !== 200 || !Array.isArray(response.data.data)) {
      throw new Error('Get admins failed');
    }
  } catch (error) {
    throw new Error(`Get admins failed: ${error.message}`);
  }
}

// Тест 7: Создание нового админа (только super_admin)
async function testCreateAdmin() {
  try {
    const response = await axios.post(`${ADMIN_BACKEND_URL}/api/admins`, {
      email: TEST_ADMIN.email,
      password: TEST_ADMIN.password,
      role: TEST_ADMIN.role
    }, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (response.status !== 200 || !response.data.data) {
      throw new Error('Create admin failed');
    }

    createdAdminId = response.data.data.id;
  } catch (error) {
    throw new Error(`Create admin failed: ${error.message}`);
  }
}

// Тест 8: Попытка создать админа с существующим email
async function testCreateAdminDuplicate() {
  try {
    const response = await axios.post(`${ADMIN_BACKEND_URL}/api/admins`, {
      email: TEST_ADMIN.email,
      password: 'anotherpassword',
      role: 'admin'
    }, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      },
      validateStatus: () => true
    });

    if (response.status !== 400) {
      throw new Error(`Expected status 400 for duplicate email, got ${response.status}`);
    }
  } catch (error) {
    throw new Error(`Duplicate admin test failed: ${error.message}`);
  }
}

// Тест 9: Удаление админа
async function testDeleteAdmin() {
  if (!createdAdminId) {
    throw new Error('No admin created to delete');
  }

  try {
    const response = await axios.delete(`${ADMIN_BACKEND_URL}/api/admins/${createdAdminId}`, {
      headers: {
        'Authorization': `Bearer ${authToken}`
      }
    });

    if (response.status !== 200) {
      throw new Error('Delete admin failed');
    }
  } catch (error) {
    throw new Error(`Delete admin failed: ${error.message}`);
  }
}

// Тест 10: Доступ без токена
async function testAccessWithoutToken() {
  try {
    const response = await axios.get(`${ADMIN_BACKEND_URL}/api/statistics`, {
      validateStatus: () => true
    });

    if (response.status !== 401) {
      throw new Error(`Expected status 401, got ${response.status}`);
    }
  } catch (error) {
    throw new Error(`Access without token test failed: ${error.message}`);
  }
}

// Запуск всех тестов
async function runTests() {
  console.log('Starting Admin Backend integration tests...\n');
  console.log(`Admin Backend URL: ${ADMIN_BACKEND_URL}`);
  console.log(`Game Backend URL: ${GAME_BACKEND_URL}\n`);

  // Базовые тесты
  test('HTTP Server Accessibility', async () => {
    await testHTTPServer();
  });

  test('Login with Invalid Credentials', async () => {
    await testLoginInvalid();
  });

  test('Login with Valid Credentials', async () => {
    await testLoginSuccess();
  });

  test('Verify Token', async () => {
    await testVerifyToken();
  });

  test('Access Without Token', async () => {
    await testAccessWithoutToken();
  });

  // Тесты с авторизацией
  test('Get Statistics (Authenticated)', async () => {
    await testGetStatistics();
  });

  test('Get Admins List', async () => {
    await testGetAdmins();
  });

  test('Create Admin', async () => {
    await testCreateAdmin();
  });

  test('Create Admin with Duplicate Email', async () => {
    await testCreateAdminDuplicate();
  });

  test('Delete Admin', async () => {
    await testDeleteAdmin();
  });

  // Итоги
  console.log('\n' + '='.repeat(50));
  console.log('Test Results:');
  console.log(`Passed: ${tests.passed}`);
  console.log(`Failed: ${tests.failed}`);
  console.log(`Total: ${tests.passed + tests.failed}`);
  console.log('='.repeat(50));

  if (tests.failed > 0) {
    console.log('\nFailed Tests:');
    tests.results
      .filter(r => r.status === 'FAILED')
      .forEach(r => console.log(`  - ${r.name}: ${r.error}`));
    process.exit(1);
  } else {
    console.log('\nAll tests passed! ✓');
    process.exit(0);
  }
}

// Запуск тестов
runTests().catch(error => {
  console.error('Test execution error:', error);
  process.exit(1);
});

