import { CorsOptions } from 'cors';
import { envConfig } from './env.config';

/**
 * CORS policy permitting configured frontend origins.
 */
export const corsOptions: CorsOptions = {
  origin: envConfig.corsOrigin.split(',').map((origin) => origin.trim()),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
