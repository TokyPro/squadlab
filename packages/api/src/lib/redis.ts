import Redis from 'ioredis';

export const redis = new Redis({
  host: process.env['REDIS_HOST'] ?? 'localhost',
  port: Number(process.env['REDIS_PORT'] ?? 6379),
  password: process.env['REDIS_PASSWORD'] ?? undefined,
  lazyConnect: true,
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
});

let _available = false;

redis.on('ready', () => { _available = true; });
redis.on('error', () => { _available = false; });
redis.on('end', () => { _available = false; });

export function isRedisAvailable(): boolean {
  return _available;
}
