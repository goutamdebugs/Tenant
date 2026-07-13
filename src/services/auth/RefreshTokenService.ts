import { redisClient } from '../../cacse/RedisClient';

interface RefreshTokenData {
    userId: number;
    tenantId: number;
    roles: string[];
    used: boolean;
    createdAt: string;
}

interface ResetTokenData {
    userId: number;
    email: string;
}

export class RefreshTokenService {
    private readonly TOKEN_PREFIX = 'refresh_token:';
    private readonly USER_TOKENS_PREFIX = 'user_tokens:';
    private readonly TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

    async storeToken(token: string, data: Omit<RefreshTokenData, 'used' | 'createdAt'>): Promise<void> {
        const key = this.TOKEN_PREFIX + token;
        const value: RefreshTokenData = {
            ...data,
            used: false,
            createdAt: new Date().toISOString()
        };

        await redisClient.client.setex(key, this.TTL_SECONDS, JSON.stringify(value));

        const userKey = this.USER_TOKENS_PREFIX + data.userId;
        await redisClient.client.lpush(userKey, token);
        await redisClient.client.expire(userKey, this.TTL_SECONDS);
    }

    async getToken(token: string): Promise<RefreshTokenData | null> {
        const key = this.TOKEN_PREFIX + token;
        const data = await redisClient.client.get(key);
        if (!data) return null;
        return JSON.parse(data);
    }

    async markTokenUsed(token: string): Promise<void> {
        const key = this.TOKEN_PREFIX + token;
        const data = await this.getToken(token);
        if (!data) return;

        data.used = true;
        await redisClient.client.setex(key, this.TTL_SECONDS, JSON.stringify(data));
    }

    async deleteToken(token: string): Promise<void> {
        const key = this.TOKEN_PREFIX + token;
        const data = await this.getToken(token);
        if (!data) return;

        const userKey = this.USER_TOKENS_PREFIX + data.userId;
        await redisClient.client.lrem(userKey, 0, token);
        await redisClient.client.del(key);
    }

    async deleteAllUserTokens(userId: number): Promise<void> {
        const userKey = this.USER_TOKENS_PREFIX + userId;
        const tokens = await redisClient.client.lrange(userKey, 0, -1);

        for (const token of tokens) {
            await redisClient.client.del(this.TOKEN_PREFIX + token);
        }

        await redisClient.client.del(userKey);
    }

    async revokeAllUserTokens(userId: number): Promise<void> {
        await this.deleteAllUserTokens(userId);
    }

    async isValidToken(token: string): Promise<boolean> {
        const data = await this.getToken(token);
        return !!data && !data.used;
    }

    async rotateToken(oldToken: string, newToken: string, userData: Omit<RefreshTokenData, 'used' | 'createdAt'>): Promise<void> {
        await this.deleteToken(oldToken);
        await this.storeToken(newToken, userData);
    }

    // ============================================================================
    // Password Reset Token Methods (New)
    // ============================================================================

    private readonly RESET_TOKEN_PREFIX = 'reset:';
    private readonly RESET_TOKEN_TTL = 3600; // 1 hour in seconds

    /**
     * Store reset token in Redis
     */
    async storeResetToken(key: string, data: ResetTokenData): Promise<void> {
        await redisClient.client.setex(
            key,
            this.RESET_TOKEN_TTL,
            JSON.stringify(data)
        );
    }

    /**
     * Get reset token from Redis
     */
    async getResetToken(key: string): Promise<ResetTokenData | null> {
        const data = await redisClient.client.get(key);
        if (!data) return null;
        return JSON.parse(data);
    }

    /**
     * Delete reset token from Redis
     */
    async deleteResetToken(key: string): Promise<void> {
        await redisClient.client.del(key);
    }
}