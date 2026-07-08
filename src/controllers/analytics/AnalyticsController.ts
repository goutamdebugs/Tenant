// controllers/analytics/AnalyticsController.ts
import {
  Controller,
  Route,
  Tags,
  Get,
  Path,
  SuccessResponse,
  Security,
  Request,
} from "tsoa";
import { AnalyticsService } from "../../services/analytics/AnalyticsService";
import { AuthRequest } from "../../middlewares/authMiddleware";
import { UserFriendlyException } from "../../dtos/common/UserFriendlyException";

/**
 * Analytics Controller - Handles HTTP requests for analytics endpoints
 * All endpoints require JWT authentication
 */
@Route("analytics")
@Tags("Analytics")
export class AnalyticsController extends Controller {
  private analyticsService = new AnalyticsService();

  /**
   * Get complete tenant dashboard data
   * Includes: Tenant info, User count, Active subscriptions, Total payment
   * 
   * @param tenantId - The tenant ID
   * @param req - Authenticated request object
   * @returns Dashboard data with success status
   */
  @SuccessResponse("200", "Tenant Dashboard fetched successfully")
  @Get("dashboard/{tenantId}")
  @Security("jwt")
  public async getTenantDashboard(
    @Path() tenantId: number,
    @Request() req: AuthRequest
  ): Promise<any> {
    // Security: User can only access their own tenant data
    if (req.user!.tenantId !== tenantId) {
      throw new UserFriendlyException(
        "You can only access your own tenant dashboard",
        403
      );
    }

    const result = await this.analyticsService.getTenantDashboard(tenantId);

    this.setStatus(200);

    return {
      success: true,
      message: "Tenant Dashboard fetched successfully",
      data: result,
      timestamp: new Date().toISOString(),
    };
  }
  
  @Get("payment-summary/{tenantId}")
@Security("jwt")
public async getPaymentSummary(
    @Path() tenantId: number,
    @Request() req: AuthRequest
): Promise<any> {

    if (req.user!.tenantId !== tenantId) {
        throw new UserFriendlyException(
            "You can only access your own payment summary",
            403
        );
    }

    const result =
        await this.analyticsService.getTenantPaymentSummary(tenantId);

    return {
        success: true,
        data: result,
    };
}
}