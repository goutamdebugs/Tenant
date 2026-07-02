import { Request as ExpressRequest } from "express";
import { AnalyticsService } from "../../services/analytics/AnalyticsService";
import { ResponseDto } from "../../dtos/common/ResponseDto";
import { 
  Controller, 
  Get, 
  Route, 
  Tags, 
  Security, 
  Request, 
} from "tsoa";

@Route("api/analytics")
@Tags("Analytics") 
export class AnalyticsController extends Controller {
  private analyticsService: AnalyticsService;

  constructor() {
    super();
    this.analyticsService = new AnalyticsService();
  }

  // Route simplified to /timeline
  @Get("timeline")
  @Security("jwt", ["Head"]) 
  public async getUserTimeline(
    @Request() req: ExpressRequest
  ): Promise<ResponseDto<any>> {
    
    return await ResponseDto.ReturnResult(async () => {
      const currentUser = (req as any).user; 
      
      // Get tenantId directly from the validated JWT payload
      const tenantId = currentUser.tenantId;
      
      const timelineData = await this.analyticsService.getTenantUserTimeline(tenantId, currentUser);
      this.setStatus(200);
      
      return timelineData;
    });
  }
}