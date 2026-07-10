import Redis from 'ioredis';

class RedisClient {
  public client: Redis;

  constructor() {
    this.client = new Redis(process.env.REDIS_URL || 'redis://127.0.0.1:6379');
    this.client.on('error', (err) => console.error('Redis Client Error:', err.message));
    this.client.on('connect', () => console.log('Redis Connected Successfully'));
  }

  // Remove the connect() method or make it actually connect (not needed)
  public async connect(): Promise<void> {
    // ioredis connects automatically; this is just a placeholder
    return Promise.resolve();
  }

  public async get(key: string): Promise<string | null> {
    return await this.client.get(key);
  }

  public async setEx(key: string, seconds: number, value: string): Promise<void> {
    await this.client.setex(key, seconds, value);
  }

  public async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  // Add more methods if needed
  public async lpush(key: string, ...values: string[]): Promise<void> {
    await this.client.lpush(key, ...values);
  }

  public async lrem(key: string, count: number, value: string): Promise<void> {
    await this.client.lrem(key, count, value);
  }

  public async lrange(key: string, start: number, stop: number): Promise<string[]> {
    return await this.client.lrange(key, start, stop);
  }

  public async expire(key: string, seconds: number): Promise<void> {
    await this.client.expire(key, seconds);
  }
}

export const redisClient = new RedisClient();