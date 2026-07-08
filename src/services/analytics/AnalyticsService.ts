import { AnalyticsRepo } from "../../repository/analytics/AnalyticsRepo";
import { UserFriendlyException } from "../../dtos/common/UserFriendlyException";

export class AnalyticsService {

    private analyticsRepo = new AnalyticsRepo();

    public async getTenantDashboard(tenantId: number) {

        if (!tenantId || tenantId <= 0) {
            throw new UserFriendlyException("Invalid Tenant Id", 400);
        }

        const result = await this.analyticsRepo.getTenantDashboard(tenantId);

        if (!result) {
            throw new UserFriendlyException("Dashboard not found", 404);
        }

        return result;
    }

    public async getTenantPaymentSummary(tenantId: number) {

        if (!tenantId || tenantId <= 0) {
            throw new UserFriendlyException("Invalid Tenant Id", 400);
        }

        const result = await this.analyticsRepo.getPaymentWithHistory(tenantId);

        if (!result) {
            throw new UserFriendlyException("Payment History not found", 404);
        }

        return result;
    }

}