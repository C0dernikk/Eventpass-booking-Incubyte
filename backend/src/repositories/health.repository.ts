import { PrismaClient } from '@prisma/client';

export interface IHealthRepository {
  ping(): Promise<boolean>;
}

export class PrismaHealthRepository implements IHealthRepository {
  constructor(private readonly db: PrismaClient) {}

  async ping(): Promise<boolean> {
    try {
      await this.db.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
