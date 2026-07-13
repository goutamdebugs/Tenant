import { UserService } from '../user/UserService';
import { RefreshTokenService } from './RefreshTokenService';
import { EmailService } from './EmailService ';
import { JwtUtility } from '../../shared/JwtUtility';
import { UserFriendlyException } from '../../dtos/common/UserFriendlyException';
import User from '../../db/models/User';
import crypto from 'crypto';

export class PasswordResetService {
  private readonly RESET_TOKEN_TTL = 3600; // 1 hour in seconds
  private readonly RESET_TOKEN_PREFIX = 'reset:';

  constructor(
    private readonly userService: UserService = new UserService(),
    private readonly refreshTokenService: RefreshTokenService = new RefreshTokenService(),
    private readonly emailService: EmailService = new EmailService()
  ) {}

// Update these methods to use the new methods

async requestPasswordReset(email: string): Promise<void> {
    const user = await this.userService.getUserByEmail(email);
    if (!user) {
        return;
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const tokenKey = this.RESET_TOKEN_PREFIX + resetToken;

    //  Use storeResetToken (not setResetToken)
    await this.refreshTokenService.storeResetToken(tokenKey, {
        userId: user.id,
        email: user.email,
    });

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const resetLink = `${frontendUrl}/reset-password?token=${resetToken}`;
    await this.emailService.sendPasswordResetEmail(user.email, resetLink);
}

async verifyResetToken(token: string): Promise<{ userId: number; email: string }> {
    const tokenKey = this.RESET_TOKEN_PREFIX + token;
    //  Use getResetToken (not getToken)
    const tokenData = await this.refreshTokenService.getResetToken(tokenKey);

    if (!tokenData) {
        throw new UserFriendlyException('Invalid or expired reset token', 400);
    }

    return tokenData;
}

async resetPassword(token: string, newPassword: string): Promise<void> {
    const tokenData = await this.verifyResetToken(token);
    const tokenKey = this.RESET_TOKEN_PREFIX + token;

    await this.userService.updatePassword(tokenData.userId, newPassword);

    //Use deleteResetToken (not deleteToken)
    await this.refreshTokenService.deleteResetToken(tokenKey);

    const user = await this.userService.getUserByEmail(tokenData.email);
    if (user) {
        await this.emailService.sendPasswordResetSuccessEmail(user.email);
    }
}

async validateToken(token: string): Promise<{ valid: boolean; email?: string }> {
    try {
        const tokenKey = this.RESET_TOKEN_PREFIX + token;
        //  Use getResetToken
        const tokenData = await this.refreshTokenService.getResetToken(tokenKey);

        if (!tokenData) {
            return { valid: false };
        }

        return { valid: true, email: tokenData.email };
    } catch (error) {
        return { valid: false };
    }
}
}