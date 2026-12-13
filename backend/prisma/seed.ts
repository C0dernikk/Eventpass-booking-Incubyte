import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function daysFromNow(days: number, hour = 19): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

async function main() {
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const userPasswordHash = await bcrypt.hash('User@123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@incubyte.co' },
    update: { name: 'Admin User', passwordHash: adminPasswordHash, role: 'ADMIN' },
    create: {
      name: 'Admin User',
      email: 'admin@incubyte.co',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@incubyte.co' },
    update: { name: 'Demo User', passwordHash: userPasswordHash, role: 'USER' },
    create: {
      name: 'Demo User',
      email: 'user@incubyte.co',
      passwordHash: userPasswordHash,
      role: 'USER',
    },
  });

  const events = [
    {
      eventCode: 'CON-2027-01',
      name: 'Midnight Symphony Orchestra',
      venue: 'Royal Albert Hall',
      category: 'Concert',
      dateTime: daysFromNow(7, 20),
      ticketPrice: 89.99,
      seatsAvailable: 120,
    },
    {
      eventCode: 'CNF-2027-02',
      name: 'Clean Architecture & TDD Summit',
      venue: 'Tech Convention Center',
      category: 'Conference',
      dateTime: daysFromNow(14, 9),
      ticketPrice: 149.0,
      seatsAvailable: 250,
    },
    {
      eventCode: 'SPT-2027-03',
      name: 'Championship Finals: City vs United',
      venue: 'National Stadium',
      category: 'Sports',
      dateTime: daysFromNow(21, 18),
      ticketPrice: 115.5,
      seatsAvailable: 400,
    },
    {
      eventCode: 'THR-2027-04',
      name: 'The Phantom Encore',
      venue: 'Grand Lyric Theatre',
      category: 'Theatre',
      dateTime: daysFromNow(28, 19),
      ticketPrice: 75.0,
      seatsAvailable: 85,
    },
    {
      eventCode: 'CON-2027-05',
      name: 'Neon Skyline Indie Fest',
      venue: 'Riverside Amphitheater',
      category: 'Concert',
      dateTime: daysFromNow(35, 17),
      ticketPrice: 64.5,
      seatsAvailable: 300,
    },
    {
      eventCode: 'CNF-2027-06',
      name: 'Full-Stack Engineering Live',
      venue: 'Innovation Hub Auditorium',
      category: 'Conference',
      dateTime: daysFromNow(42, 10),
      ticketPrice: 95.0,
      seatsAvailable: 150,
    },
    {
      eventCode: 'SPT-2027-07',
      name: 'All-Star Basketball Showcase',
      venue: 'Metro Arena',
      category: 'Sports',
      dateTime: daysFromNow(10, 20),
      ticketPrice: 130.0,
      seatsAvailable: 0,
    },
  ];

  for (const event of events) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: event,
      create: event,
    });
  }

  console.log('Seeded 2 users (admin@incubyte.co, user@incubyte.co) and 7 events (6 available, 1 sold out).');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
