import db from "../../config/database";
import { QueryTypes } from "sequelize";

export class AnalyticsRepo {

    public async getTenantDashboard(tenantId: number): Promise<any> {
        const result: any = await db.query(
            "SELECT * FROM GetTenantDashboard(:tenantId)",
            {
                replacements: { tenantId },
                type: QueryTypes.SELECT,
            }
        );

        return result[0];
    }

    public async getPaymentWithHistory(tenantId: number): Promise<any> {
        const result: any = await db.query(
            "SELECT * FROM getPaymentWithHistory(:tenantId)",
            {
                replacements: { tenantId },
                type: QueryTypes.SELECT,
            }
        );

        return result[0];
    }
}