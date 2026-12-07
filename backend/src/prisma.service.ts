import { Injectable, type OnApplicationShutdown } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';
import { readConfig } from './config.js';

export function createAdapter(connectionString: string) {
  return new PrismaPg({ connectionString, connectionTimeoutMillis: 2000, query_timeout: 2500 });
}

@Injectable()
export class PrismaService extends PrismaClient implements OnApplicationShutdown {
  constructor() {
    super({ adapter: createAdapter(readConfig(process.env).databaseUrl) });
  }

  async onApplicationShutdown() {
    await this.$disconnect();
  }
}
