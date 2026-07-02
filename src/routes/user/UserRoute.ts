import express, { Request, Response, NextFunction } from "express";
import { UserController } from "../../controllers/user/UserController";
import { CreateUserDto } from "../../dtos/user/CreateUserDto";
import { UpdateUserDto } from "../../dtos/user/UpdateUserDto";
import { authMiddleware, AuthRequest } from "../../middlewares/authMiddleware";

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
    this.setupGetAllUsersRoute();
    this.setupGetUserByIdRoute();
    this.setupUpdateUserRoute();
    this.setupDeleteUserRoute();
    this.setupGetUsersByTenantRoute();
    this.setupLoginRoute();
    this.setupSignUpRoute();
  }

  private setupRegisterRoute(): void {
    this.router.post("/register", async (req: Request, res: Response) => {
      try {
        const result = await this.controller.register(req.body);
        res.status(201).json(result);
      } catch (error: any) {
        const status = this.controller.getStatus() || 500;
        res.status(status).json({
          success: false,
          error: error.message
        });
      }
    });
  }

  private setupCreateUserWithTenantRoute(): void {
    this.router.post("/createuserwithtenant", async (req: Request, res: Response) => {
      try {
        const dto: CreateUserDto = req.body;
        const result = await this.controller.createUserWithTenant(dto);
        
        res.status(201).json({
          success: true,
          data: result,
          message: "User created successfully"
        });
      } catch (error: any) {
        const status = this.controller.getStatus() || 500;
        res.status(status).json({
          success: false,
          error: error.message || "Failed to create user"
        });
      }
    });
  }

  private setupGetAllUsersRoute(): void {
    this.router.get("/getallusers", async (req: Request, res: Response) => {
      try {
        const result = await this.controller.getAllUsers();
        
        res.json({
          success: true,
          data: result,
          message: "Users fetched successfully"
        });
      } catch (error: any) {
        const status = this.controller.getStatus() || 500;
        res.status(status).json({
          success: false,
          error: error.message || "Failed to fetch users"
        });
      }
    });
  }

  private setupGetUserByIdRoute(): void {
    this.router.get("/getuserbyid/:id", authMiddleware, async (req: Request, res: Response) => {
      try {
        const idParam = req.params.id;
        const id = typeof idParam === 'string' ? parseInt(idParam, 10) : NaN;

        if (isNaN(id) || id <= 0) {
          return res.status(400).json({
            success: false,
            error: "Invalid ID format. ID must be a positive number"
          });
        }

        const result = await this.controller.getUserById(id);
        
        res.json({
          data: result
        });
      } catch (error: any) {
        const status = this.controller.getStatus() || 500;
        res.status(status).json({
          success: false,
          error: error.message || "Failed to fetch user"
        });
      }
    });
  }

  private setupUpdateUserRoute(): void {
    this.router.put("/updateuser/:id", authMiddleware, async (req: Request, res: Response) => {
      try {
        const idParam = req.params.id;
        const id = typeof idParam === 'string' ? parseInt(idParam, 10) : NaN;

        if (isNaN(id) || id <= 0) {
          return res.status(400).json({
            success: false,
            error: "Invalid ID format. ID must be a positive number"
          });
        }

        const dto: UpdateUserDto = req.body;
        const result = await this.controller.updateUser(id, dto);
        
        res.json({
          success: true,
          data: result,
          message: "User updated successfully"
        });
      } catch (error: any) {
        const status = this.controller.getStatus() || 500;
        res.status(status).json({
          success: false,
          error: error.message || "Failed to update user"
        });
      }
    });
  }

  private setupDeleteUserRoute(): void {
    this.router.delete("/deleteuser/:id", authMiddleware, async (req: Request, res: Response) => {
      try {
        const idParam = req.params.id;
        const id = typeof idParam === 'string' ? parseInt(idParam, 10) : NaN;

        if (isNaN(id) || id <= 0) {
          return res.status(400).json({ success: false, error: "Invalid ID format" });
        }

        const result = await this.controller.deleteUser(id, req); 
        
        res.json({ success: true, data: result, message: "User deleted successfully" });
      } catch (error: any) {
        const status = this.controller.getStatus() || 500;
        res.status(status).json({
          success: false,
          error: error.message || "Failed to delete user"
        });
      }
    });
  }

  private setupGetUsersByTenantRoute(): void {
    this.router.get(
      "/getusersbytenant", 
      authMiddleware,
      async (req: AuthRequest, res: Response) => {
        try {
          const tenantIdHeader = req.headers['x-tenant-id'] as string;
          
          if (!tenantIdHeader) {
            return res.status(400).json({ 
              success: false, 
              error: "x-tenant-id header is required" 
            });
          }

          const tenantId = parseInt(tenantIdHeader);
          
          if (isNaN(tenantId) || tenantId <= 0) {
            return res.status(400).json({ 
              success: false, 
              error: "Valid x-tenant-id header is required" 
            });
          }

          const result = await this.controller.getUsersByTenant(
            req as any, 
            tenantIdHeader
          );
          
          res.status(result.StatusCode || 200).json(result);
          
        } catch (error: any) {
          res.status(500).json({ 
            success: false, 
            error: error.message 
          });
        }
      }
    );
  }

  private setupLoginRoute(): void {
    this.router.post("/login", async (req, res) => {
      try {
        const { tenantName, email, password } = req.body;
        const result = await this.controller.login({
          tenantName,
          email,
          password
        });
        res.status(200).json(result);
      } catch (error: any) {
        const status = this.controller.getStatus() || 401;
        res.status(status).json({
          success: false,
          error: error.message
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
          res.status(500).json({ success: false, error: error.message });
        }
      }
    );
  }
}