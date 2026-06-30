import { Model, Column, DataType, Table, HasMany, BelongsToMany } from "sequelize-typescript";
import User from "./User";
import Edition from "./Edition";
import TenantEdition from "./TenantEdition";
import { AutoMap } from "@automapper/classes";

export interface ITenantAttribute {
  id?: number;
  name: string;
  displayName: string;
  stripeCustomerId?: string; 
  createdBy?: number;
  updatedBy?: number;
  deletedBy?: number;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
}

@Table({ tableName: "tenants", timestamps: true, paranoid: true })
class Tenant extends Model<Tenant, ITenantAttribute> implements ITenantAttribute {
  @AutoMap()
  @Column({
    type: DataType.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  })
  declare id: number;

  @AutoMap()
  @Column({ type: DataType.STRING, allowNull: false })
  declare name: string;

  @AutoMap()
  @Column({ type: DataType.STRING, allowNull: false })
  declare displayName: string;
  
  @AutoMap()
  @Column(DataType.STRING)
  declare stripeCustomerId?: string;

  // 🌟 declare যুক্ত করা হয়েছে শ্যাডোয়িং ওয়ার্নিং দূর করার জন্য
  @AutoMap()
  @Column(DataType.INTEGER)
  declare createdBy?: number;

  @AutoMap()
  @Column(DataType.INTEGER)
  declare updatedBy?: number;

  @AutoMap()
  @Column(DataType.INTEGER)
  declare deletedBy?: number;

  @AutoMap()
  declare createdAt: Date;

  @AutoMap()
  declare updatedAt: Date;

  @AutoMap()
  declare deletedAt: Date;

  @HasMany(() => User)
  declare users: User[];

  @BelongsToMany(() => Edition, () => TenantEdition)
  declare editions: Edition[];
}

export default Tenant;