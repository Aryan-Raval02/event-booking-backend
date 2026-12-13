import { PrismaClient } from '@prisma/client';
import { envConfig } from '../src/config/env.config';
import { UserRole } from '../src/modules/auth/enums/user-role.enum';
import { EventCategory } from '../src/modules/event/enums/event-category.enum';
import { PasswordHasher } from '../src/security/password.hasher';

const prisma = new PrismaClient();
const passwordHasher = new PasswordHasher();

function daysFromNow(days: number, hour = 19): Date {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hour, 0, 0, 0);
  return date;
}

async function seed(): Promise<void> {
  const adminPasswordHash = await passwordHasher.hash(envConfig.adminPassword);
  await prisma.user.upsert({
    where: { email: envConfig.adminEmail },
    update: {},
    create: {
      name: envConfig.adminName,
      email: envConfig.adminEmail,
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
    },
  });

  const demoUserHash = await passwordHasher.hash('UserPassword123!');
  await prisma.user.upsert({
    where: { email: 'alex@eventbook.local' },
    update: {},
    create: {
      name: 'Alex Rivera',
      email: 'alex@eventbook.local',
      passwordHash: demoUserHash,
      role: UserRole.USER,
    },
  });

  const sampleEvents = [
    {
      eventCode: 'CONC-2026-01',
      name: 'Neon Horizons Live Tour',
      venue: 'Starlight Amphitheater',
      category: EventCategory.CONCERT,
      dateTime: daysFromNow(7, 20),
      ticketPrice: 89.99,
      seatsAvailable: 180,
    },
    {
      eventCode: 'CONF-2026-02',
      name: 'Craft & AI Engineering Summit',
      venue: 'Metro Convention Hall',
      category: EventCategory.CONFERENCE,
      dateTime: daysFromNow(14, 9),
      ticketPrice: 249.0,
      seatsAvailable: 95,
    },
    {
      eventCode: 'SPRT-2026-03',
      name: 'Championship Night Finals',
      venue: 'National Dome Arena',
      category: EventCategory.SPORTS,
      dateTime: daysFromNow(21, 18),
      ticketPrice: 135.0,
      seatsAvailable: 420,
    },
    {
      eventCode: 'THTR-2026-04',
      name: 'The Midnight Playwright',
      venue: 'Royal Lyric Playhouse',
      category: EventCategory.THEATRE,
      dateTime: daysFromNow(10, 19),
      ticketPrice: 65.0,
      seatsAvailable: 42,
    },
    {
      eventCode: 'CONC-2026-05',
      name: 'Acoustic Unplugged Sessions',
      venue: 'Velvet Rooftop Lounge',
      category: EventCategory.CONCERT,
      dateTime: daysFromNow(4, 21),
      ticketPrice: 55.0,
      seatsAvailable: 0,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log('Seed completed: admin, demo user, and sample events ensured.');
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
