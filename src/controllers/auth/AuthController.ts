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

@Route("auth")
@Tags("Auth")
export class AuthController extends Controller {
  constructor(
    private readonly userService: UserService = new UserService(),
    private readonly googleOAuthService: GoogleOAuthService = new GoogleOAuthService()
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
       console.log('1. Google callback received with code:', code ? 'yes' : 'no');
      if (!code) {
        throw new Error('Authorization code is missing');
      }

       const googleUser = await this.googleOAuthService.handleGoogleCallback(code);
    
    
    // Check fields
    if (!googleUser.email) {
      throw new Error('Email is required from Google');
    }
    if (!googleUser.name) {
      throw new Error('Name is required from Google');
    }
    if (!googleUser.googleId) {
      throw new Error('Google ID is required');
    }

      // Check if user exists
      let user = await this.userService.getUserByEmail(googleUser.email);

      if (!user) {
        // New user - create tenant and assign Head role
        const tenantName = googleUser.email.split('@')[1] || 'default';
        user = await this.userService.createSocialUser({
          email: googleUser.email,
          name: googleUser.name,
          googleId: googleUser.googleId,
          tenantName: tenantName,
        });
      } else {
        // Existing user - update googleId only
        await this.userService.updateUserSocialInfo(user.id, {
          googleId: googleUser.googleId,
        });
        // Reload user with roles using the model method
        const userWithRoles = await this.userService.getUserModelWithRoles(user.id);
        if (!userWithRoles) {
          throw new Error('User not found after update');
        }
        user = userWithRoles as any; // cast to any or keep as User model
      }

      // Now user is a full model with roles
      const roles = (user as any).roles ? (user as any).roles.map((r: any) => r.name) : [];

      const accessToken = JwtUtility.generateAccessToken({
        userId: (user as any).id,
        tenantId: (user as any).tenantId,
        roles,
      });

      const refreshToken = JwtUtility.generateRefreshToken();

      const refreshTokenService = new RefreshTokenService();
      await refreshTokenService.storeToken(refreshToken, {
        userId: (user as any).id,
        tenantId: (user as any).tenantId,
        roles,
      });

      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      const redirectUrl = `${frontendUrl}/auth/callback?accessToken=${accessToken}&refreshToken=${refreshToken}`;

      res?.redirect(redirectUrl);
    } catch (error: any) {
      console.error('Full Google OAuth error:', error);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    
    // যদি Validation error হয়, তার details দেখুন
    if (error.name === 'SequelizeValidationError') {
      console.error('Validation errors:', error.errors);
    }
    
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    res?.redirect(`${frontendUrl}/auth/callback?error=${encodeURIComponent(error.message)}`);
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

}























 