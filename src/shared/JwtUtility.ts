import jwt from 'jsonwebtoken';
import crypto from 'crypto';

export class JwtUtility {
    private static readonly JWT_SECRET = process.env.JWT_SECRET || 'your-jwt-secret';
    private static readonly ACCESS_EXPIRY = process.env.ACCESS_TOKEN_EXPIRY || '15m';

    static generateAccessToken(payload: { userId: number; tenantId: number; roles: string[] }): string {
        return jwt.sign(payload, this.JWT_SECRET, { expiresIn: this.ACCESS_EXPIRY } as jwt.SignOptions);
    }

    static generateRefreshToken(): string {
        return crypto.randomBytes(40).toString('hex');
    }

    static verifyAccessToken(token: string): any {
        try {
            return jwt.verify(token, this.JWT_SECRET);
        } catch (error: any) {
            if (error.name === 'TokenExpiredError') {
                throw new Error('TOKEN_EXPIRED');
            }
            throw new Error('TOKEN_INVALID');
        }
    }
}