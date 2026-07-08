// routes/analytics/AnalyticsRoute.ts
import { Router, Request, Response } from 'express';
import { AnalyticsController } from '../../controllers/analytics/AnalyticsController';
import { authMiddleware, AuthRequest } from '../../middlewares/authMiddleware';
import { AnalyticsService } from '../../services/analytics/AnalyticsService';

/**
 * Analytics Routes - Defines all analytics endpoints
 * All routes are protected with JWT authentication
 */
export class AnalyticsRoute {
    public router = Router();
    private controller = new AnalyticsController();

    constructor() {
        this.initializeRoutes();
    }

    /**
     * Initialize all routes with their handlers
     */
    private initializeRoutes(): void {
        this.setupTenantDashboardRoute();
        this.setupPaymentSummaryRoute();
    }

    // ==========================================
    // GET /analytics/dashboard/:tenantId
    // Get complete tenant dashboard data
    // ==========================================
    private setupTenantDashboardRoute(): void {
        this.router.get(
            "/dashboard/:tenantId",
            authMiddleware,
            async (req: AuthRequest, res: Response) => {
                try {
                    const tenantId = parseInt(req.params.tenantId as string);
                    
                    if (isNaN(tenantId) || tenantId <= 0) {
                        return res.status(400).json({
                            success: false,
                            error: "Invalid tenant ID"
                        });
                    }

                    const result = await this.controller.getTenantDashboard(tenantId, req);
                    
                    res.status(200).json(result);
                } catch (error: any) {
                    console.error('Dashboard Error:', error.message);
                    res.status(500).json({
                        success: false,
                        error: error.message || "Failed to fetch dashboard data"
                    });
                }
            }
        );
    }

    // ==========================================
    // GET /analytics/edition-sales
    // Get edition/plan sales report
    // ==========================================
    private setupPaymentSummaryRoute(): void {
    this.router.get(
        "/payment-summary/:tenantId",
        authMiddleware,
        async (req: AuthRequest, res: Response) => {
            try {
                const tenantId = parseInt(req.params.tenantId as string);

                if (isNaN(tenantId) || tenantId <= 0) {
                    return res.status(400).json({
                        success: false,
                        error: "Invalid tenant ID"
                    });
                }

                const result = await this.controller.getPaymentSummary(
                    tenantId,
                    req
                );

                res.status(200).json(result);

            } catch (error: any) {
                console.error("Payment Summary Error:", error.message);

                res.status(500).json({
                    success: false,
                    error: error.message
                });
            }
        }
    );
}
    
}