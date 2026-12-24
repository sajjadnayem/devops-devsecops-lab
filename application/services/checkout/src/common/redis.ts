import { Logger } from '@nestjs/common';
import { Redis } from 'ioredis';

const logger = new Logger('redis');

/** A client that fails within about a second instead of waiting for Redis. */
export function createRedis(url: string): Redis {
  const client = new Redis(url, {
    connectTimeout: 2000,
    commandTimeout: 1000,
    maxRetriesPerRequest: 1,
  });
  // ioredis reconnects by itself. Without a listener it prints a stack trace.
  client.on('error', (error) => logger.warn(`redis: ${error.message}`));
  return client;
}
