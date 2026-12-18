import { Injectable, type OnApplicationShutdown } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';
import { readConfig } from './config.js';

class SerialTransactionAdapter extends PrismaPg {
  override async connect() {
    const adapter = await super.connect();
    const startTransaction = adapter.startTransaction.bind(adapter);

    adapter.startTransaction = async (isolationLevel) => {
      const transaction = await startTransaction(isolationLevel);
      const queryRaw = transaction.queryRaw.bind(transaction);
      const executeRaw = transaction.executeRaw.bind(transaction);
      const commit = transaction.commit.bind(transaction);
      const rollback = transaction.rollback.bind(transaction);
      let pending = Promise.resolve();

      // Prisma can load several relations at once on the single connection pinned to a transaction.
      function enqueue<T>(operation: () => Promise<T>): Promise<T> {
        const result = pending.then(operation);
        pending = result.then(() => undefined, () => undefined);
        return result;
      }

      transaction.queryRaw = (query) => enqueue(() => queryRaw(query));
      transaction.executeRaw = (query) => enqueue(() => executeRaw(query));
      transaction.commit = () => enqueue(commit);
      transaction.rollback = () => enqueue(rollback);
      return transaction;
    };

    return adapter;
  }
}

export function createAdapter(connectionString: string) {
  return new SerialTransactionAdapter({ connectionString, connectionTimeoutMillis: 2000, query_timeout: 2500 });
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
