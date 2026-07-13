import {
  Model,
  Column,
  DataType,
  Table,
  ForeignKey,
  BelongsTo,
} from "sequelize-typescript";
import { AutoMap } from "@automapper/classes";
import Tenant from "./Tenant";

export interface IAbacPolicyAttribute {
  tenantId: number;
  name: string;
  effect: string;
  subjectRoles: string[];
  resourceType: string;
  resourceDepartment?: string;
  action: string;
  isActive?: boolean;

  createdBy?: number;
  createdAt?: Date;
  updatedBy?: number;
  updatedAt?: Date;
  deletedBy?: number;
  deletedAt?: Date;
}

@Table({
  tableName: "abac_policies",
  timestamps: true,
  paranoid: true,
})
class AbacPolicy
  extends Model<AbacPolicy, IAbacPolicyAttribute>
  implements IAbacPolicyAttribute
{
  @AutoMap()
  @Column({
    type: DataType.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  })
  declare id: number;

  @AutoMap()
  @ForeignKey(() => Tenant)
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    field: "tenant_id",
  })
  declare tenantId: number;

  @AutoMap()
  @Column(DataType.STRING(255))
  declare name: string;

  @AutoMap()
  @Column({
    type: DataType.STRING(10),
    defaultValue: "ALLOW",
  })
  declare effect: string;

  @AutoMap()
  @Column({
    type: DataType.ARRAY(DataType.TEXT),
    field: "subject_roles",
  })
  declare subjectRoles: string[];

  @AutoMap()
  @Column({
    type: DataType.STRING(100),
    field: "resource_type",
  })
  declare resourceType: string;

  @AutoMap()
  @Column({
    type: DataType.STRING(100),
    allowNull: true,
    field: "resource_department",
  })
  declare resourceDepartment: string;

  @AutoMap()
  @Column(DataType.STRING(50))
  declare action: string;

  @AutoMap()
  @Column({
    type: DataType.BOOLEAN,
    defaultValue: true,
    field: "is_active",
  })
  declare isActive: boolean;

  @Column({
    type: DataType.INTEGER,
    field: "created_by",
  })
  declare createdBy: number;

  @Column({
    type: DataType.INTEGER,
    field: "updated_by",
  })
  declare updatedBy: number;

  @Column({
    type: DataType.INTEGER,
    field: "deleted_by",
  })
  declare deletedBy: number;

  declare createdAt: Date;
  declare updatedAt: Date;
  declare deletedAt: Date;

  @AutoMap(() => Tenant)
  @BelongsTo(() => Tenant)
  declare tenant: Tenant;
}

export default AbacPolicy;