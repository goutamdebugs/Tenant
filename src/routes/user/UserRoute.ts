import express, { Request, Response } from "express";
import { UserController } from "../../controllers/user/UserController";
import { authMiddleware, AuthRequest } from "../../middlewares/authMiddleware";
import { auditMiddleware } from "../../middlewares/auditMiddleware";
import { AsyncHandler } from "../../errorhandler/AsyncHandler";
import { authRateLimiter } from "../../middlewares/rateLimiter";
import { abacMiddleware } from "../../middlewares/abacMiddleware";
export class UserRoute {
  public router: express.Router;
  private controller: UserController;

  constructor(controller?: UserController) {
    this.router = express.Router();
    this.controller = controller || new UserController();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    // Public route (no auth) - create user with tenant
    this.router.post(
      "/createuserwithtenant",
      // authRateLimiter,
      AsyncHandler(async (req: Request, res: Response) => {
        const result = await this.controller.createUserWithTenant(req.body);
        res.status(result.StatusCode || 201).json(result);
      })
    );

    // All routes below require authentication and audit logging
    this.router.use(authMiddleware);
    this.router.use(auditMiddleware);

    // Get all users
    this.router.get(
      "/getallusers",
      AsyncHandler(async (req: Request, res: Response) => {
        const result = await this.controller.getAllUsers();
        res.status(result.StatusCode || 200).json(result);
      })
    );

    // Get user by ID
    this.router.get(
      "/getuserbyid/:id",
      AsyncHandler(async (req: Request, res: Response) => {
        const idParam = req.params.id as string;
        const id = parseInt(idParam, 10);
        if (isNaN(id) || id <= 0) {
          return res.status(400).json({
            Success: false,
            Error: "Invalid ID format. ID must be a positive number",
          });
        }
        const result = await this.controller.getUserById(id);
        res.status(result.StatusCode || 200).json(result);
      })
    );

    // Update user
    this.router.put(
      "/updateuser/:id",
      AsyncHandler(async (req: Request, res: Response) => {
        const idParam = req.params.id as string;
        const id = parseInt(idParam, 10);
        if (isNaN(id) || id <= 0) {
          return res.status(400).json({
            Success: false,
            Error: "Invalid ID format. ID must be a positive number",
          });
        }
        const result = await this.controller.updateUser(id, req.body);
        res.status(result.StatusCode || 200).json(result);
      })
    );

    // Delete user
    this.router.delete(
      "/deleteuser/:id",
      authMiddleware,
      abacMiddleware({
    resourceType: 'user-data',
    action: 'delete',
    getResourceId: (req) => parseInt(req.params.id as string)
  }),
      AsyncHandler(async (req: Request, res: Response) => {
        const idParam = req.params.id as string;
        const id = parseInt(idParam, 10);
        if (isNaN(id) || id <= 0) {
          return res.status(400).json({
            Success: false,
            Error: "Invalid ID format",
          });
        }
        const result = await this.controller.deleteUser(id, req);
        res.status(result.StatusCode || 200).json(result);
      })
    );

    // Get users by tenant
    this.router.get(
      "/getusersbytenant",
      AsyncHandler(async (req: AuthRequest, res: Response) => {
        const tenantIdHeader = req.headers["x-tenant-id"] as string;
        if (!tenantIdHeader) {
          return res.status(400).json({
            Success: false,
            Error: "x-tenant-id header is required",
          });
        }
        const result = await this.controller.getUsersByTenant(
          req as any,
          tenantIdHeader
        );
        res.status(result.StatusCode || 200).json(result);
      })
    );

    // Sign up (Head user creating a new user)
    this.router.post(
      "/signup",
      AsyncHandler(async (req: AuthRequest, res: Response) => {
        const result = await this.controller.signUp(req, req.body);
        res.status(result.StatusCode || 200).json(result);
      })
    );

    // Get users by tenant with pagination and filters
    this.router.get(
      "/getusersbytenantpagination",
      AsyncHandler(async (req: AuthRequest, res: Response) => {
        const tenantIdHeader = req.headers["x-tenant-id"] as string;
        if (!tenantIdHeader) {
          return res.status(400).json({
            Success: false,
            Error: "x-tenant-id header is required",
          });
        }

        const result = await this.controller.getUsersByTenantPagination(
          req as any,
          tenantIdHeader,
          parseInt(req.query.page as string) || 1,
          parseInt(req.query.limit as string) || 10,
          req.query.sortBy as string || "createdAt",
          req.query.sortOrder as "ASC" | "DESC" || "DESC",
          req.query.search as string || "",
          req.query.role as string || "",
          req.query.from as string || "",
          req.query.to as string || ""
        );

        res.json(result);
      })
    );
  }
}