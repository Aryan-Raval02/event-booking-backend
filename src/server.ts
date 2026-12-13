import { createApp } from './app';
import { prisma } from './config/database.config';
import { envConfig } from './config/env.config';

async function bootstrap(): Promise<void> {
  await prisma.$connect();
  const app = createApp();

  app.listen(envConfig.port, () => {
    console.log(`Event Ticket Booking API running on http://localhost:${envConfig.port}`);
  });
}

bootstrap().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
