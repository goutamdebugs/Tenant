import express, { Request, Response } from "express";
import { UserController } from "../../controllers/user/UserController";
import { CreateUserDto } from "../../dtos/user/CreateUserDto";
import { UpdateUserDto } from "../../dtos/user/UpdateUserDto";
import { authMiddleware, AuthRequest } from "../../middlewares/authMiddleware";
import { auditMiddleware } from "../../middlewares/auditMiddleware";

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
    this.router.post("/register", async (req: Request, res: Response) => {
      try {
        const result = await this.controller.register(req.body);
        res.status(result.StatusCode || 201).json(result);
      } catch (error: any) {
        res.status(error.statusCode || 500).json({ Success: false, Error: error.message });
      }
    });
  }

  private setupCreateUserWithTenantRoute(): void {
    this.router.post("/createuserwithtenant", async (req: Request, res: Response) => {
      try {
        const dto: CreateUserDto = req.body;
        const result = await this.controller.createUserWithTenant(dto);
        res.status(result.StatusCode || 201).json(result);
      } catch (error: any) {
        res.status(error.statusCode || 500).json({ Success: false, Error: error.message || "Failed to create user" });
      }
    });
  }

  private setupGetAllUsersRoute(): void {
    this.router.get("/getallusers", async (req: Request, res: Response) => {
      try {
        const result = await this.controller.getAllUsers();
        res.status(result.StatusCode || 200).json(result);
      } catch (error: any) {
        res.status(error.statusCode || 500).json({ Success: false, Error: error.message || "Failed to fetch users" });
      }
    });
  }

  private setupGetUserByIdRoute(): void {
    this.router.get("/getuserbyid/:id", async (req: Request, res: Response) => {
      try {
        const idParam = req.params.id;
        const id = typeof idParam === 'string' ? parseInt(idParam, 10) : NaN;
        if (isNaN(id) || id <= 0) {
          return res.status(400).json({ Success: false, Error: "Invalid ID format. ID must be a positive number" });
        }
        const result = await this.controller.getUserById(id);
        res.status(result.StatusCode || 200).json(result);
      } catch (error: any) {
        res.status(error.statusCode || 500).json({ Success: false, Error: error.message || "Failed to fetch user" });
      }
    });
  }

  private setupUpdateUserRoute(): void {
    this.router.put("/updateuser/:id", async (req: Request, res: Response) => {
      try {
        const idParam = req.params.id;
        const id = typeof idParam === 'string' ? parseInt(idParam, 10) : NaN;
        if (isNaN(id) || id <= 0) {
          return res.status(400).json({ Success: false, Error: "Invalid ID format. ID must be a positive number" });
        }
        const dto: UpdateUserDto = req.body;
        const result = await this.controller.updateUser(id, dto);
        res.status(result.StatusCode || 200).json(result);
      } catch (error: any) {
        res.status(error.statusCode || 500).json({ Success: false, Error: error.message || "Failed to update user" });
      }
    });
  }

  private setupDeleteUserRoute(): void {
    this.router.delete("/deleteuser/:id", async (req: Request, res: Response) => {
      try {
        const idParam = req.params.id;
        const id = typeof idParam === 'string' ? parseInt(idParam, 10) : NaN;
        if (isNaN(id) || id <= 0) {
          return res.status(400).json({ Success: false, Error: "Invalid ID format" });
        }
        const result = await this.controller.deleteUser(id, req);
        res.status(result.StatusCode || 200).json(result);
      } catch (error: any) {
        res.status(error.statusCode || 500).json({ Success: false, Error: error.message || "Failed to delete user" });
      }
    });
  }

  private setupGetUsersByTenantRoute(): void {
    this.router.get(
      "/getusersbytenant",
      async (req: AuthRequest, res: Response) => {
        try {
          const tenantIdHeader = req.headers['x-tenant-id'] as string;
          if (!tenantIdHeader) return res.status(400).json({ Success: false, Error: "x-tenant-id header is required" });

          const tenantId = parseInt(tenantIdHeader);
          if (isNaN(tenantId) || tenantId <= 0) return res.status(400).json({ Success: false, Error: "Valid x-tenant-id header is required" });

          const result = await this.controller.getUsersByTenant(req as any, tenantIdHeader);
          res.status(result.StatusCode || 200).json(result);
        } catch (error: any) {
          res.status(error.statusCode || 500).json({ Success: false, Error: error.message });
        }
      }
    );
  }

  private setupLoginRoute(): void {
    this.router.post("/login", async (req, res) => {
      try {

        const result = await this.controller.login(req.body, req as any);
        if (result.Success && result.Result?.token) {
          res.cookie("accessToken", result.Result.token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000
          });
        }


        res.status(result.StatusCode || 200).json(result);

      } catch (error: any) {
        res.status(error.statusCode || 401).json({
          Success: false,
          Error: error.message,
          UnAuthorizedRequest: true
        });
      }
    });
  }

  private setupSignUpRoute(): void {
    this.router.post(
      "/signup",
      authMiddleware,
      async (req: AuthRequest, res: Response) => {
        try {

          const result = await this.controller.signUp(req, req.body);
          res.status(result.StatusCode || 200).json(result);
        } catch (error: any) {
          res.status(error.statusCode || 500).json({
            Success: false,
            Error: error.message,
            UnAuthorizedRequest: false
          });
        }
      }
    );
  }
}