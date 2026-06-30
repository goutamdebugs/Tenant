import {
  Model,
  Column,
  DataType,
  Table,
  ForeignKey,
  BelongsTo,
} from "sequelize-typescript";

import Tenant from "./Tenant";
import Edition from "./Edition";

export interface ITenantEditionAttribute {
  id?: number;
  tenantId: number;
  editionId: number;
  billingCycle: "weekly" | "monthly" | "yearly";
  status: "pending" | "active" | "cancelled" | "expired";
  stripeSubscriptionId?: string; // 🌟 শুধুমাত্র এটি থাকবে
  startDate?: Date;
  endDate?: Date;
  createdBy: number;
  updatedBy?: number;
  deletedBy?: number;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
}

@Table({
  tableName: "tenant_editions",
  timestamps: true,
  paranoid: true,
})
class TenantEdition extends Model<TenantEdition, ITenantEditionAttribute> implements ITenantEditionAttribute {
  @Column({
    type: DataType.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  })
  declare id: number;

  @ForeignKey(() => Tenant)
  @Column({ type: DataType.INTEGER, allowNull: false })
  declare tenantId: number;

  @BelongsTo(() => Tenant)
  declare tenant: Tenant;

  @ForeignKey(() => Edition)
  @Column({ type: DataType.INTEGER, allowNull: false })
  declare editionId: number;

  @BelongsTo(() => Edition)
  declare edition: Edition;

  @Column({
    type: DataType.ENUM("weekly", "monthly", "yearly"),
    allowNull: false,
  })
  declare billingCycle: "weekly" | "monthly" | "yearly";

  @Column({
    type: DataType.ENUM("pending", "active", "cancelled", "expired"),
    allowNull: false,
    defaultValue: "pending",
  })
  declare status: "pending" | "active" | "cancelled" | "expired";

  
  @Column(DataType.STRING)
  declare stripeSubscriptionId?: string;

  @Column(DataType.DATE)
  declare startDate?: Date;

  @Column(DataType.DATE)
  declare endDate?: Date;

  @Column(DataType.INTEGER)
  declare createdBy: number;

  @Column(DataType.INTEGER)
  declare updatedBy?: number;

  @Column(DataType.INTEGER)
  declare deletedBy?: number;

  declare createdAt: Date;
  declare updatedAt: Date;
  declare deletedAt: Date;
}

export default TenantEdition;