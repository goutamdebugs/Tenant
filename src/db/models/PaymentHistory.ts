import {
  Model,
  Column,
  DataType,
  Table,
  ForeignKey,
  BelongsTo,
  HasMany,
} from "sequelize-typescript";

import Tenant from "./Tenant";
import Edition from "./Edition";
import PaymentStatusLog from "./PaymentStatusLog";

export interface IPaymentHistoryAttribute {
  id?: number;
  tenantId: number;
  editionId: number;
  
  // Payment Details
  amount: number;
  currency: string;
  paymentStatus: "pending" | "success" | "failed";
  
  // Stripe Information
  stripeCheckoutSessionId: string;
  stripePaymentIntentId?: string;
  
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
}

@Table({
  tableName: "payment_histories",
  timestamps: true,
  paranoid: true,
})
class PaymentHistory extends Model<PaymentHistory, IPaymentHistoryAttribute> implements IPaymentHistoryAttribute {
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
  
  @HasMany(() => PaymentStatusLog)
declare statusLogs: PaymentStatusLog[];

  @Column({ type: DataType.DECIMAL(10, 2), allowNull: false })
  declare amount: number;

  @Column({ type: DataType.STRING, allowNull: false, defaultValue: "usd" })
  declare currency: string;

  @Column({
    type: DataType.ENUM("pending", "success", "failed"),
    allowNull: false,
    defaultValue: "pending",
  })
  declare paymentStatus: "pending" | "success" | "failed";

  @Column({ type: DataType.STRING, allowNull: false })
  declare stripeCheckoutSessionId: string;

  @Column(DataType.STRING)
  declare stripePaymentIntentId?: string;

  declare createdAt: Date;
  declare updatedAt: Date;
  declare deletedAt: Date;
}

export default PaymentHistory;