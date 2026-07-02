import { Router, Request, Response } from "express";
import { AnalyticsController } from "../../controllers/analytics/AnalyticsController";
import { authMiddleware } from "../../middlewares/authMiddleware";

export class AnalyticsRoute {
  public router: Router;
  private controller: AnalyticsController;

  constructor() {
    this.router = Router();
    this.controller = new AnalyticsController();
    this.setupRoutes();
  }

  private setupRoutes(): void {
    // GET /api/analytics/timeline
    // No tenantId in URL needed anymore as it's extracted from JWT in the controller
    this.router.get("/timeline", authMiddleware, async (req: Request, res: Response) => {
      try {
        const result = await this.controller.getUserTimeline(req);
        
        const statusCode = result.StatusCode || (result.Success ? 200 : 400);
        res.status(statusCode).json(result);
      } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
      }
    });
  }
}