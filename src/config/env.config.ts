import dotenv from 'dotenv';

dotenv.config();

/**
 * Validated runtime configuration loaded from environment variables.
 */
export const envConfig = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || 'file:../data/app.db',
  jwtSecret: process.env.JWT_SECRET || 'dev-event-ticket-booking-super-secret-jwt-key-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  adminName: process.env.ADMIN_NAME || 'System Admin',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@eventbook.local',
  adminPassword: process.env.ADMIN_PASSWORD || 'AdminPassword123!',
};
