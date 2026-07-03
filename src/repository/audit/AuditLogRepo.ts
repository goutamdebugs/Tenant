
import { AuditLog, IAuditLogAttribute } from "../../db/models/AuditLog";

export class AuditLogRepo {
    async create(data: IAuditLogAttribute) {
        return await AuditLog.create(data);
    }
}