import express, { Request, Response } from "express";
import { UserController } from "../../controllers/user/UserController";
import { authMiddleware, AuthRequest } from "../../middlewares/authMiddleware";
import { auditMiddleware } from "../../middlewares/auditMiddleware";
import { AsyncHandler } from "../../errorhandler/AsyncHandler";

export class UserRoute {
  public router: express.Router;
  private controller: UserController;

  constructor(controller?: UserController) {
    this.router = express.Router();
    this.controller = controller || new UserController();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.setupRegisterRoute();
    this.setupCreateUserWithTenantRoute();
    this.setupLoginRoute();
    // auth and audit middleware applied globally for the remaining routes
    this.router.use(authMiddleware);
    this.router.use(auditMiddleware);
    this.setupGetAllUsersRoute();
    this.setupGetUserByIdRoute();
    this.setupUpdateUserRoute();
    this.setupDeleteUserRoute();
    this.setupGetUsersByTenantRoute();
    this.setupSignUpRoute();
  }

  private setupRegisterRoute(): void {
    this.router.post(
      "/register",
      AsyncHandler(async (req: Request, res: Response) => {
        const result = await this.controller.register(req.body);
        res.status(result.StatusCode || 201).json(result);
      })
    );
  }

  private setupCreateUserWithTenantRoute(): void {
    this.router.post(
      "/createuserwithtenant",
      AsyncHandler(async (req: Request, res: Response) => {
        const result = await this.controller.createUserWithTenant(req.body);
        res.status(result.StatusCode || 201).json(result);
      })
    );
  }

  private setupGetAllUsersRoute(): void {
    this.router.get(
      "/getallusers",
      AsyncHandler(async (req: Request, res: Response) => {
        const result = await this.controller.getAllUsers();
        res.status(result.StatusCode || 200).json(result);
      })
    );
  }

  private setupGetUserByIdRoute(): void {
    this.router.get(
      "/getuserbyid/:id",
      AsyncHandler(async (req: Request, res: Response) => {
        const idParam = req.params.id as string;
        const id = parseInt(idParam, 10);
        if (isNaN(id) || id <= 0) {
          return res.status(400).json({ Success: false, Error: "Invalid ID format. ID must be a positive number" });
        }
        const result = await this.controller.getUserById(id);
        res.status(result.StatusCode || 200).json(result);
      })
    );
  }

  private setupUpdateUserRoute(): void {
    this.router.put(
      "/updateuser/:id",
      AsyncHandler(async (req: Request, res: Response) => {
        const idParam = req.params.id as string;
        const id = parseInt(idParam, 10);
        if (isNaN(id) || id <= 0) {
          return res.status(400).json({ Success: false, Error: "Invalid ID format. ID must be a positive number" });
        }
        const result = await this.controller.updateUser(id, req.body);
        res.status(result.StatusCode || 200).json(result);
      })
    );
  }

  private setupDeleteUserRoute(): void {
    this.router.delete(
      "/deleteuser/:id",
      AsyncHandler(async (req: Request, res: Response) => {
        const idParam = req.params.id as string;
        const id = parseInt(idParam, 10);
        if (isNaN(id) || id <= 0) {
          return res.status(400).json({ Success: false, Error: "Invalid ID format" });
        }
        const result = await this.controller.deleteUser(id, req);
        res.status(result.StatusCode || 200).json(result);
      })
    );
  }

  private setupGetUsersByTenantRoute(): void {
    this.router.get(
      "/getusersbytenant",
      AsyncHandler(async (req: AuthRequest, res: Response) => {
        const tenantIdHeader = req.headers["x-tenant-id"] as string;
        if (!tenantIdHeader) {
          return res.status(400).json({ Success: false, Error: "x-tenant-id header is required" });
        }
        // controller already validates the header value; we just pass it along
        const result = await this.controller.getUsersByTenant(req as any, tenantIdHeader);
        res.status(result.StatusCode || 200).json(result);
      })
    );
  }

  private setupLoginRoute(): void {
    this.router.post(
      "/login",
      AsyncHandler(async (req, res) => {
        const result = await this.controller.login(req.body, req as any);
        if (result.Success && result.Result?.token) {
          res.cookie("accessToken", result.Result.token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000,
          });
        }
        res.status(result.StatusCode || 200).json(result);
      })
    );
  }

  private setupSignUpRoute(): void {
    this.router.post(
      "/signup",
      authMiddleware,
      AsyncHandler(async (req: AuthRequest, res: Response) => {
        const result = await this.controller.signUp(req, req.body);
        res.status(result.StatusCode || 200).json(result);
      })
    );
  }
}