import path from 'node:path';
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const testDbPath = path.resolve(__dirname, '../data/test.db');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-event-booking-system';
process.env.JWT_EXPIRES_IN = '1d';
process.env.CORS_ORIGIN = 'http://localhost:5173';
process.env.DATABASE_URL = `file:${testDbPath.replace(/\\/g, '/')}`;

const dataDir = path.dirname(testDbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Ensure SQLite schema is synced to the isolated test database file before tests run
if (!process.env.TEST_DB_PUSHED) {
  execSync('npx prisma db push --skip-generate', {
    cwd: path.resolve(__dirname, '..'),
    env: process.env,
    stdio: 'pipe',
  });
  process.env.TEST_DB_PUSHED = 'true';
}
