import { Redis } from 'ioredis';

export async function checkRedis(url: URL) {
  const client = new Redis(url.href, { lazyConnect: true, connectTimeout: 1200,
    retryStrategy: () => null, maxRetriesPerRequest: 0, enableOfflineQueue: false });
  client.on('error', () => undefined);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      (async () => { await client.connect(); if (await client.ping() !== 'PONG') throw new Error('Redis unavailable'); })(),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Redis health check timed out')), 1200); }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
    client.disconnect();
  }
}
