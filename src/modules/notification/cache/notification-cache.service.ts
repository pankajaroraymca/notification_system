import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis;
  // This will store the SHA hash of our Lua script for fast execution
  private reserve_slot_script_sha: string;

  constructor() {
    this.client = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT, 10) || 6379,
      lazyConnect: true,
    });

    this.client.on('connect', () => {
      this.logger.log('Redis connected');
    });

    this.client.on('error', (err) => {
      this.logger.error('Redis error:', err.message);
    });
  }

  async onModuleInit() {
    try {
      await this.client.connect();

      const script = `
        local key = KEYS[1]
        local limit = tonumber(ARGV[1])
        local expire_seconds = tonumber(ARGV[2])

        local current = redis.call('GET', key)
        if current ~= false and tonumber(current) >= limit then
          return -1 -- Limit is already reached
        end

        local new_value = redis.call('INCR', key)
        if new_value == 1 then
          redis.call('EXPIRE', key, expire_seconds)
        end

        return new_value
      `;
      this.reserve_slot_script_sha = await (this.client as any).script('load', script) as string;
      this.logger.log('Rate limiting Lua script loaded into Redis.');
    } catch (error) {
      this.logger.error('Failed to connect to Redis:', error);
    }
  }

  async onModuleDestroy() {
    await this.client.quit();
  }

  async get(key: string): Promise<string | null> {
    return await this.client.get(key);
  }

  async set(key: string, value: string): Promise<void> {
    await this.client.set(key, value);
  }

  async setex(key: string, seconds: number, value: string): Promise<void> {
    await this.client.setex(key, seconds, value);
  }

  async del(key: string): Promise<number> {
    return await this.client.del(key);
  }

  async reserveSlot(configId: string, limit: number): Promise<boolean> {
    const today = new Date().toISOString().split('T')[0];
    const key = `limit:attempt:${configId}:${today}`;

    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
    const secondsUntilMidnight = Math.floor((midnight.getTime() - now.getTime()) / 1000);

    try {

      const newCount = await (this.client as any).evalsha(
        this.reserve_slot_script_sha,
        1,              // Number of keys
        key,            // The key (KEYS[1])
        limit,          // The limit (ARGV[1])
        secondsUntilMidnight // The expiry in seconds (ARGV[2])
      ) as number;

      return newCount !== -1;

    } catch (error) {
      this.logger.error(`Error reserving slot for key ${key}:`, error);
      return false;
    }
  }

  async releaseSlot(configId: string): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    const key = `limit:attempt:${configId}:${today}`;
    try {
      await this.client.decr(key);
    } catch (error) {
      this.logger.error(`Error releasing slot for key ${key}:`, error);
    }
  }
}