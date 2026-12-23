import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__lokaiPrisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__lokaiPrisma = prisma;
}

export async function getOrCreateGuestUser() {
  let user = await prisma.user.findFirst({ where: { nama: 'Guest User' } });
  if (!user) {
    user = await prisma.user.create({ data: { nama: 'Guest User' } });
  }
  return user;
}
