import { redisClient } from '../../cacse/RedisClient';

interface RefreshTokenData {
    userId: number;
    tenantId: number;
    roles: string[];
    used: boolean;
    createdAt: string;
}

export class RefreshTokenService {
    private readonly TOKEN_PREFIX = 'refresh_token:';
    private readonly USER_TOKENS_PREFIX = 'user_tokens:';
    private readonly TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

    // Store new refresh token
    async storeToken(token: string, data: Omit<RefreshTokenData, 'used' | 'createdAt'>): Promise<void> {
        const key = this.TOKEN_PREFIX + token;
        const value: RefreshTokenData = {
            ...data,
            used: false,
            createdAt: new Date().toISOString()
        };

        // Store token with TTL
        await redisClient.client.setex(key, this.TTL_SECONDS, JSON.stringify(value));

        // Also add to user's token list (for logout all)
        const userKey = this.USER_TOKENS_PREFIX + data.userId;
        await redisClient.client.lpush(userKey, token);
        await redisClient.client.expire(userKey, this.TTL_SECONDS);
    }

    // Get token data
    async getToken(token: string): Promise<RefreshTokenData | null> {
        const key = this.TOKEN_PREFIX + token;
        const data = await redisClient.client.get(key);
        if (!data) return null;
        return JSON.parse(data);
    }

    // Mark token as used (for reuse detection)
    async markTokenUsed(token: string): Promise<void> {
        const key = this.TOKEN_PREFIX + token;
        const data = await this.getToken(token);
        if (!data) return;

        data.used = true;
        await redisClient.client.setex(key, this.TTL_SECONDS, JSON.stringify(data));
    }

    // Delete a single token
    async deleteToken(token: string): Promise<void> {
        const key = this.TOKEN_PREFIX + token;
        const data = await this.getToken(token);
        if (!data) return;

        // Remove from user's token list
        const userKey = this.USER_TOKENS_PREFIX + data.userId;
        await redisClient.client.lrem(userKey, 0, token);
        await redisClient.client.del(key);
    }


    async deleteAllUserTokens(userId: number): Promise<void> {
        const userKey = this.USER_TOKENS_PREFIX + userId;
        const tokens = await redisClient.client.lrange(userKey, 0, -1);

        // Delete each token
        for (const token of tokens) {
            await redisClient.client.del(this.TOKEN_PREFIX + token);
        }

        // Delete the user's token list
        await redisClient.client.del(userKey);
    }

    // Revoke all tokens for a user (security breach)
    async revokeAllUserTokens(userId: number): Promise<void> {
        await this.deleteAllUserTokens(userId);
    }

    // Check if token exists and is valid
    async isValidToken(token: string): Promise<boolean> {
        const data = await this.getToken(token);
        return !!data && !data.used;
    }

    // Rotate token: delete old, create new
    async rotateToken(oldToken: string, newToken: string, userData: Omit<RefreshTokenData, 'used' | 'createdAt'>): Promise<void> {
        await this.deleteToken(oldToken);
        await this.storeToken(newToken, userData);
    }
}