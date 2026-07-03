import { AuditLog, IAuditLogAttribute } from "../../db/models/AuditLog";
import { AuditLogRepo } from "../../repository/audit/AuditLogRepo";

export class AuditLogService {
    private auditRepo = new AuditLogRepo();

    async logAction(data: IAuditLogAttribute) {
        // You can add business logic here:
        // E.g., formatting data, filtering, or conditional logging
        return await this.auditRepo.create(data);
    }
}