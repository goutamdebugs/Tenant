import { Controller, Post, Get, Body, Request, Tags, Route, Query, Security } from "tsoa"; // removed @Response
import { Request as ExpressRequest } from "express"; // removed ExpressResponse
import { LoginDto } from "../../dtos/user/LogInDto";
import { ResponseDto } from "../../dtos/common/ResponseDto";
import { ResponseUserDto } from "../../dtos/user/ResponseUserDto";
import { UserService } from "../../services/user/UserService";
import { JwtUtility } from "../../shared/JwtUtility";
import { RefreshTokenService } from "../../services/auth/RefreshTokenService";
import { UserFriendlyException } from "../../dtos/common/UserFriendlyException";
import { GoogleOAuthService } from "../../services/auth/GoogleOAuthService";
import User from "../../db/models/User"; // import User model
import { PasswordResetService } from "../../services/auth/PasswordResetService";

@Route("auth")
@Tags("Auth")
export class AuthController extends Controller {
  constructor(
    private readonly userService: UserService = new UserService(),
    private readonly googleOAuthService: GoogleOAuthService = new GoogleOAuthService(),
    private readonly passwordResetService: PasswordResetService = new PasswordResetService() 
  ) {
    super();
  }

  @Get("google")
  public async googleLogin(
    @Request() req: ExpressRequest
  ): Promise<void> {
    const state = Math.random().toString(36).substring(2, 15);
    const authUrl = this.googleOAuthService.getAuthUrl(state);
    req.res?.redirect(authUrl); // use req.res
  }

@Get("google/callback")
public async googleCallback(
  @Query() code: string,
  @Query() state: string,
  @Request() req: ExpressRequest
): Promise<void> {
  const res = req.res;
  try {
    // 1. Check if code exists
    if (!code) {
      throw new Error('Authorization code is missing');
    }

    // 2. Get user info from Google
    const googleUser = await this.googleOAuthService.handleGoogleCallback(code);

    // 3. Validate required fields
    if (!googleUser.email) {
      throw new Error('Email is required from Google');
    }
    if (!googleUser.name) {
      throw new Error('Name is required from Google');
    }
    if (!googleUser.googleId) {
      throw new Error('Google ID is required');
    }

    // 4. Check if user exists
    let user = await this.userService.getUserByEmail(googleUser.email);

    if (!user) {
      // 5. New user - create tenant and assign Head role
      const tenantName = googleUser.email.split('@')[1] || 'default';
      user = await this.userService.createSocialUser({
        email: googleUser.email,
        name: googleUser.name,
        googleId: googleUser.googleId,
        tenantName: tenantName,
      });
    } else {
      // 6. Existing user - update googleId only
      await this.userService.updateUserSocialInfo(user.id, {
        googleId: googleUser.googleId,
      });

      // 7. Reload user with roles
      const userWithRoles = await this.userService.getUserModelWithRoles(user.id);
      if (!userWithRoles) {
        throw new Error('User not found after update');
      }
      user = userWithRoles as any;
    }

    // 8. Extract roles safely
    const roles = (user as any).roles && Array.isArray((user as any).roles)
      ? (user as any).roles.map((r: any) => r.name)
      : [];

    // 9. Generate JWT tokens
    const accessToken = JwtUtility.generateAccessToken({
      userId: (user as any).id,
      tenantId: (user as any).tenantId,
      roles,
    });

    const refreshToken = JwtUtility.generateRefreshToken();

    // 10. Store refresh token in Redis
    const refreshTokenService = new RefreshTokenService();
    await refreshTokenService.storeToken(refreshToken, {
      userId: (user as any).id,
      tenantId: (user as any).tenantId,
      roles,
    });

    // 11. Redirect to frontend with tokens
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const redirectUrl = `${frontendUrl}/auth/callback?accessToken=${accessToken}&refreshToken=${refreshToken}`;

    res?.redirect(redirectUrl);
  } catch (error: any) {
  
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      console.error('Validation errors:', error.errors);
    }

    // 13. Redirect to frontend with error
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const errorMessage = encodeURIComponent(error.message || 'Authentication failed');
    res?.redirect(`${frontendUrl}/auth/callback?error=${errorMessage}`);
  }
}

  // ... rest of your existing methods (login, refresh-token, logout, logout-all) remain unchanged

  @Post("login")
  public async login(
    @Body() requestBody: LoginDto,
    @Request() req: ExpressRequest
  ): Promise<ResponseDto<{ accessToken: string; refreshToken: string; user: ResponseUserDto } | null>> {
    const user = await this.userService.authenticateUser(
      requestBody.tenantName,
      requestBody.email,
      requestBody.password
    );

    const roles = user.roles ? user.roles.map((r: any) => r.name) : [];

    // Generate tokens
    const accessToken = JwtUtility.generateAccessToken({
      userId: user.id,
      tenantId: user.tenantId,
      roles
    });

    const refreshToken = JwtUtility.generateRefreshToken();

    // Store refresh token in Redis
    const refreshTokenService = new RefreshTokenService();
    await refreshTokenService.storeToken(refreshToken, {
      userId: user.id,
      tenantId: user.tenantId,
      roles
    });

    // Set cookies
    if (req.res) {
      req.res.cookie('accessToken', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 15 * 60 * 1000 // 15 minutes
      });
      req.res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });
    }

    return ResponseDto.GetResult({
      accessToken,
      refreshToken,
      user
    });
  }

  @Post("refresh-token")
  public async refreshToken(
    @Body() body: { refreshToken: string },
    @Request() req: ExpressRequest
  ): Promise<ResponseDto<{ accessToken: string; refreshToken: string } | null>> {
    const { refreshToken } = body;

    if (!refreshToken) {
      throw new UserFriendlyException("Refresh token required", 400);
    }

    const refreshTokenService = new RefreshTokenService();

    // Get token data from Redis
    const tokenData = await refreshTokenService.getToken(refreshToken);
    if (!tokenData) {
      throw new UserFriendlyException("Invalid or expired refresh token", 401);
    }

    // Token reuse detection
    if (tokenData.used) {
      await refreshTokenService.revokeAllUserTokens(tokenData.userId);
      throw new UserFriendlyException("Security breach detected. Please login again.", 401);
    }

    // Mark current token as used
    await refreshTokenService.markTokenUsed(refreshToken);

    // Generate new tokens
    const newAccessToken = JwtUtility.generateAccessToken({
      userId: tokenData.userId,
      tenantId: tokenData.tenantId,
      roles: tokenData.roles
    });

    const newRefreshToken = JwtUtility.generateRefreshToken();

    // Store new refresh token
    await refreshTokenService.storeToken(newRefreshToken, {
      userId: tokenData.userId,
      tenantId: tokenData.tenantId,
      roles: tokenData.roles
    });

    // Update cookies
    if (req.res) {
      req.res.cookie('accessToken', newAccessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 15 * 60 * 1000
      });
      req.res.cookie('refreshToken', newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000
      });
    }

    return ResponseDto.GetResult({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken
    });
  }

  @Post("logout")
    @Security("jwt")  
  public async logout(
    @Request() req: ExpressRequest
  ): Promise<ResponseDto<null>> {
    // Get refresh token from cookie or body
    const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

    if (refreshToken) {
      const refreshTokenService = new RefreshTokenService();
      await refreshTokenService.deleteToken(refreshToken);
    }

    // Clear cookies
    if (req.res) {
      const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax" as const,
      };
      req.res.clearCookie("refreshToken", cookieOptions);
      req.res.clearCookie("accessToken", cookieOptions);
    }

    return ResponseDto.GetResult(null);
  }

  @Post("logout-all")
    @Security("jwt")  
  public async logoutAll(
    @Request() req: ExpressRequest
  ): Promise<ResponseDto<null>> {
    // Get user from request (set by auth middleware)
    const user = (req as any).user;
    if (!user) {
      throw new UserFriendlyException("Unauthorized", 401);
    }

    const refreshTokenService = new RefreshTokenService();
    await refreshTokenService.deleteAllUserTokens(user.userId);

    // Clear cookies
    if (req.res) {
      const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax" as const,
      };
      req.res.clearCookie("refreshToken", cookieOptions);
      req.res.clearCookie("accessToken", cookieOptions);
    }

    return ResponseDto.GetResult(null);
  }
  
@Post("forgot-password")
public async forgotPassword(
  @Body() body: { email: string }
): Promise<ResponseDto<string|null>> {
   const result = 'If your email is registered, you will receive a password reset link'
  try {
    await this.passwordResetService.requestPasswordReset(body.email);
   
    return ResponseDto.GetResult(
       result
    );
  } catch (error: any) {
    console.error('Forgot password error:', error);
    return ResponseDto.GetResult(
     result
    );
  }
}

@Get("validate-reset-token")
public async validateResetToken(
  @Query() token: string
): Promise<ResponseDto<{ valid: boolean; email?: string }>> {
  const result = await this.passwordResetService.validateToken(token);
  return ResponseDto.GetResult(result);
}

@Post("reset-password")
public async resetPassword(
  @Body() body: { token: string; newPassword: string }
): Promise<ResponseDto<string|null>> {

  if (!body.newPassword || body.newPassword.length < 6) {
    throw new UserFriendlyException('Password must be at least 6 characters long', 400);
  }
  await this.passwordResetService.resetPassword(body.token, body.newPassword);
  const result = "Password reset successfully"
  return ResponseDto.GetResult(result);
}


}























 