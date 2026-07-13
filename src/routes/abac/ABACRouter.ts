import express, { Request, Response } from "express";
import { ABACController } from "../../controllers/abac/ABACController";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { AsyncHandler } from "../../errorhandler/AsyncHandler";

export class ABACRouter {
  public router: express.Router;
  private controller: ABACController;

  constructor(controller?: ABACController) {
    this.router = express.Router();
    this.controller = controller || new ABACController();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    // All routes require authentication
    this.router.use(authMiddleware);

    // Policy routes
    this.router.post(
      "/policies",
      AsyncHandler(async (req: Request, res: Response) => {
        const result = await this.controller.createPolicy(req.body, req as any);
        res.status(result.StatusCode || 201).json(result);
      })
    );

    this.router.get(
      "/policies",
      AsyncHandler(async (req: Request, res: Response) => {
        const result = await this.controller.getPolicies(req as any);
        res.status(result.StatusCode || 200).json(result);
      })
    );

    this.router.put(
      "/policies/:id",
      AsyncHandler(async (req: Request, res: Response) => {
        const id = parseInt(req.params.id as string);
        const result = await this.controller.updatePolicy(id, req.body, req as any);
        res.status(result.StatusCode || 200).json(result);
      })
    );

    this.router.delete(
      "/policies/:id",
      AsyncHandler(async (req: Request, res: Response) => {
        const id = parseInt(req.params.id as string);
        const result = await this.controller.deletePolicy(id, req as any);
        res.status(result.StatusCode || 200).json(result);
      })
    );

    // Resource routes
    this.router.post(
      "/resources",
      AsyncHandler(async (req: Request, res: Response) => {
        const result = await this.controller.createResource(req.body, req as any);
        res.status(result.StatusCode || 201).json(result);
      })
    );

    this.router.get(
      "/resources",
      AsyncHandler(async (req: Request, res: Response) => {
        const result = await this.controller.getResources(req as any);
        res.status(result.StatusCode || 200).json(result);
      })
    );
  }
}