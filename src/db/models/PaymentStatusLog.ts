import {
  Model,
  Column,
  DataType,
  Table,
  ForeignKey,
  BelongsTo,
  CreatedAt,
} from "sequelize-typescript";
import PaymentHistory from "./PaymentHistory";

export interface IPaymentStatusLogAttribute {
  id?: number;
  paymentHistoryId: number;
  oldStatus: string;
  newStatus: string;
  changedBy?: string;
  changedAt?: Date;
}

@Table({
  tableName: "payment_status_logs",
  timestamps: false, // We use custom changedAt
  paranoid: false,
})
class PaymentStatusLog extends Model<
  PaymentStatusLog,
  IPaymentStatusLogAttribute
> implements IPaymentStatusLogAttribute {
  @Column({
    type: DataType.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  })
  declare id: number;

  @ForeignKey(() => PaymentHistory)
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  declare paymentHistoryId: number;

  @BelongsTo(() => PaymentHistory)
  declare paymentHistory: PaymentHistory;

  @Column({
    type: DataType.STRING(20),
    allowNull: false,
  })
  declare oldStatus: string;

  @Column({
    type: DataType.STRING(20),
    allowNull: false,
  })
  declare newStatus: string;

  @Column({
    type: DataType.STRING(100),
    allowNull: true,
  })
  declare changedBy?: string;

  @CreatedAt
  @Column({
    type: DataType.DATE,
    allowNull: false,
    defaultValue: DataType.NOW,
  })
  declare changedAt: Date;
}

export default PaymentStatusLog;