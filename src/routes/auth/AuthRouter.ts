import express, { Request, Response } from "express";
import { AuthController } from "../../controllers/auth/AuthController";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { AsyncHandler } from "../../errorhandler/AsyncHandler";
import { authRateLimiter } from "../../middlewares/rateLimiter";

export class AuthRouter {
  public router: express.Router;
  private controller: AuthController;

  constructor(controller?: AuthController) {
    this.router = express.Router();
    this.controller = controller || new AuthController();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    // ============================================================================
    // Public Routes (No authentication required)
    // ============================================================================

    // Google OAuth redirect
    this.router.get(
      "/google",
      AsyncHandler(async (req: Request, res: Response) => {
        // Pass only req; controller handles redirect via req.res
        await this.controller.googleLogin(req as any);
      })
    );

    // Google OAuth Callback
    this.router.get(
      "/google/callback",
      AsyncHandler(async (req: Request, res: Response) => {
        const code = req.query.code as string;
        const state = req.query.state as string;
        // Pass only req; controller uses req.res for redirect/response
        await this.controller.googleCallback(code, state, req as any);
      })
    );

    // Login
    this.router.post(
      "/login",
      authRateLimiter,
      AsyncHandler(async (req: Request, res: Response) => {
        const result = await this.controller.login(req.body, req as any);

        if (result.Success && result.Result) {
          res.cookie("accessToken", result.Result.accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 15 * 60 * 1000,
          });
          res.cookie("refreshToken", result.Result.refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000,
          });
        }

        res.status(result.StatusCode || 200).json(result);
      })
    );

    // Refresh Token
    this.router.post(
      "/refresh-token",
      authRateLimiter,
      AsyncHandler(async (req: Request, res: Response) => {
        const refreshToken = req.body.refreshToken || req.cookies?.refreshToken;

        if (!refreshToken) {
          return res.status(400).json({
            Success: false,
            Error: "Refresh token required",
            StatusCode: 400,
          });
        }

        const result = await this.controller.refreshToken(
          { refreshToken },
          req as any
        );

        if (result.Success && result.Result) {
          res.cookie("accessToken", result.Result.accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 15 * 60 * 1000,
          });
          res.cookie("refreshToken", result.Result.refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000,
          });
        }

        res.status(result.StatusCode || 200).json(result);
      })
    );

    // ============================================================================
    // Protected Routes (Require authentication)
    // ============================================================================

    // Logout
    this.router.post(
      "/logout",
      authMiddleware,
      AsyncHandler(async (req: Request, res: Response) => {
        const result = await this.controller.logout(req as any);

        res.clearCookie("accessToken", {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
        });
        res.clearCookie("refreshToken", {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
        });

        res.status(result.StatusCode || 200).json(result);
      })
    );

    // Logout All Devices
    this.router.post(
      "/logout-all",
      authMiddleware,
      AsyncHandler(async (req: Request, res: Response) => {
        const result = await this.controller.logoutAll(req as any);

        res.clearCookie("accessToken", {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
        });
        res.clearCookie("refreshToken", {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
        });

        res.status(result.StatusCode || 200).json(result);
      })
    );


    this.router.post(
        "/forgot-password",
        // authRateLimiter,
        AsyncHandler(async (req: Request, res: Response) => {
            const result = await this.controller.forgotPassword(req.body);
            console.log(result)
            res.status(result.StatusCode || 200).json(result);
        })
    );

      this.router.post(
        "/reset-password",
        AsyncHandler(async (req: Request, res: Response) => {
            const { token, newPassword } = req.body;
            if (!token) {
                return res.status(400).json({
                    Success: false,
                    Error: "Reset token is required",
                });
            }
            if (!newPassword || newPassword.length < 8) {
                return res.status(400).json({
                    Success: false,
                    Error: "Password must be at least 8 characters long",
                });
            }
            const result = await this.controller.resetPassword({ token, newPassword });
            res.status(result.StatusCode || 200).json(result);
        })
    );

   this.router.get(
        "/validate-reset-token",
        AsyncHandler(async (req: Request, res: Response) => {
            const token = req.query.token as string;
            if (!token) {
                return res.status(400).json({
                    Success: false,
                    Error: "Reset token is required",
                });
            }
            const result = await this.controller.validateResetToken(token);
            res.status(200).json(result);
        })
    );

  }
  


}