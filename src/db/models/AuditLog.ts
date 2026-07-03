import { Table, Column, Model, DataType } from "sequelize-typescript";
import { AutoMap } from "@automapper/classes";

export interface IAuditLogAttribute {
  id?: number;
  tenantId: number;
  userId?: number;
  action: string;
  resource: string;
  payload: any;
  responseBody?: any;
  statusCode: number;
  ipAddress?: string;
  userAgent?: string;
  createdAt?: Date;
}

@Table({ tableName: "audit_logs", timestamps: false })
export class AuditLog extends Model<AuditLog, IAuditLogAttribute> implements IAuditLogAttribute {
  @AutoMap()
  @Column({ type: DataType.BIGINT, primaryKey: true, autoIncrement: true })
  declare id: number;

  @AutoMap()
  @Column({ type: DataType.INTEGER, allowNull: false, field: 'tenant_id' })
  declare tenantId: number;

  @AutoMap()
  @Column({ type: DataType.INTEGER, allowNull: true, field: 'user_id' })
  declare userId: number;

  @AutoMap()
  @Column({ type: DataType.STRING(50), allowNull: false })
  declare action: string;

  @AutoMap()
  @Column({ type: DataType.STRING(255), allowNull: false })
  declare resource: string;

  @AutoMap()
  @Column({ type: DataType.JSONB, allowNull: true })
  declare payload: any;

  @AutoMap()
  @Column({ type: DataType.JSONB, allowNull: true, field: 'response_body' })
  declare responseBody: any;

  @AutoMap()
  @Column({ type: DataType.INTEGER, allowNull: true, field: 'status_code' })
  declare statusCode: number;

  @AutoMap()
  @Column({ type: DataType.STRING(45), allowNull: true, field: 'ip_address' })
  declare ipAddress: string;

  @AutoMap()
  @Column({ type: DataType.TEXT, allowNull: true, field: 'user_agent' })
  declare userAgent: string;

  @AutoMap()
  @Column({ type: DataType.DATE, field: 'created_at', defaultValue: DataType.NOW })
  declare createdAt: Date;
}