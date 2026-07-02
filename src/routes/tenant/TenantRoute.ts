import express, { Request, Response } from "express";
import { TenantController } from "../../controllers/tenant/TenantController";
import { CreateTenantDto } from "../../dtos/tenent/CreateTenantDto";
import { UpdateTenantDto } from "../../dtos/tenent/UpdateTenantDto";
import { authMiddleware } from "../../middlewares/authMiddleware"; 

export class TenantRoute {
  public router: express.Router;

  constructor(private controller: TenantController = new TenantController()) {
    this.router = express.Router();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.setupCreateRoute();
    this.setupGetAllRoute();
    this.setupGetCurrentTenantRoute();
    this.setupGetByIdRoute();
    this.setupUpdateRoute();
    this.setupDeleteRoute();
    this.setupFindByNameRoute();
  }

  private setupCreateRoute(): void {
    this.router.post("/tenantCreate", authMiddleware, async (req: Request, res: Response) => {
      try {
        const dto: CreateTenantDto = req.body;
        const result = await this.controller.createTenant(dto);
        const statusCode = result.StatusCode || (result.Success ? 201 : 400);
        res.status(statusCode).json(result);
      } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
      }
    });
  }

  private setupGetAllRoute(): void {
    this.router.get("/getAllTenant", authMiddleware, async (req: Request, res: Response) => {
      try {
        const result = await this.controller.getAllTenants();
        const statusCode = result.StatusCode || (result.Success ? 200 : 400);
        res.status(statusCode).json(result);
      } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
      }
    });
  }

  private setupGetCurrentTenantRoute(): void {
    this.router.get("/myTenant", authMiddleware, async (req: Request, res: Response) => {
      try {
        const result = await this.controller.getCurrentTenant(req);
        const statusCode = result.StatusCode || (result.Success ? 200 : 400);
        res.status(statusCode).json(result);
      } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
      }
    });
  }

  private setupGetByIdRoute(): void {
    this.router.get("/getTenantById/:id", authMiddleware, async (req: Request, res: Response) => {
      try {
       const id = parseInt(req.params.id as string, 10);
        
        if (isNaN(id)) {
          res.status(400).json({ success: false, error: "Invalid ID format" });
          return;
        }

        const result = await this.controller.getTenantById(id);
        const statusCode = result.StatusCode || (result.Success ? 200 : 400);
        res.status(statusCode).json(result);
      } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
      }
    });
  }

  private setupFindByNameRoute(): void {
    this.router.get("/getTenantByName/:name", authMiddleware, async (req: Request, res: Response) => {
      try {
        const name: string = req.params.name as string;
        const result = await this.controller.getTenantByName(name);
        const statusCode = result.StatusCode || (result.Success ? 200 : 400);
        res.status(statusCode).json(result);
      } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
      }
    });
  }

  private setupUpdateRoute(): void {
    this.router.put("/updateTenant/:id", authMiddleware, async (req: Request, res: Response) => {
      try {
       const id = parseInt(req.params.id as string, 10);
        
        if (isNaN(id)) {
          res.status(400).json({ success: false, error: "Invalid ID format" });
          return;
        }

        const dto: UpdateTenantDto = req.body;
        const result = await this.controller.updateTenant(id, dto);
        const statusCode = result.StatusCode || (result.Success ? 200 : 400);
        res.status(statusCode).json(result);
      } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
      }
    });
  }

  private setupDeleteRoute(): void {
    this.router.delete("/deleteTenant/:id", authMiddleware, async (req: Request, res: Response) => {
      try {
       const id = parseInt(req.params.id as string, 10);
        
        if (isNaN(id)) {
          res.status(400).json({ success: false, error: "Invalid ID format" });
          return;
        }

        const result = await this.controller.deleteTenant(id);
        const statusCode = result.StatusCode || (result.Success ? 200 : 400);
        res.status(statusCode).json(result);
      } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
      }
    });
  }
}