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

    // Login
    this.router.post(
      "/login",
      authRateLimiter,
      AsyncHandler(async (req: Request, res: Response) => {
        const result = await this.controller.login(req.body, req as any);
        
        // Set cookies if login successful
        if (result.Success && result.Result) {
          res.cookie("accessToken", result.Result.accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 15 * 60 * 1000, // 15 minutes
          });
          res.cookie("refreshToken", result.Result.refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
          });
        }
        
        res.status(result.StatusCode || 200).json(result);
      })
    );

    // // Register
    // this.router.post(
    //   "/register",
    //   authRateLimiter,
    //   AsyncHandler(async (req: Request, res: Response) => {
    //     const result = await this.controller.re(req.body);
    //     res.status(result.StatusCode || 201).json(result);
    //   })
    // );

    // Refresh Token
    this.router.post(
      "/refresh-token",
      authRateLimiter,
      AsyncHandler(async (req: Request, res: Response) => {
        // Get refresh token from body or cookie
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

        // Update cookies if refresh successful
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
      authMiddleware, // Requires valid JWT
      AsyncHandler(async (req: Request, res: Response) => {
        const result = await this.controller.logout(req as any);
        
        // Clear cookies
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
      authMiddleware, // Requires valid JWT
      AsyncHandler(async (req: Request, res: Response) => {
        const result = await this.controller.logoutAll(req as any);
        
        // Clear cookies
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
  }
}