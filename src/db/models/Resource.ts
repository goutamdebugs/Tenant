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
import User from "./User";

export interface IResourceAttribute {
  tenantId: number;
  name: string;
  type: string;
  classification: string;
  department?: string;
  ownerId: number;

  createdBy?: number;
  createdAt?: Date;
  updatedBy?: number;
  updatedAt?: Date;
  deletedBy?: number;
  deletedAt?: Date;
}

@Table({
  tableName: "resources",
  timestamps: true,
  paranoid: true,
})
class Resource
  extends Model<Resource, IResourceAttribute>
  implements IResourceAttribute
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
  @Column({
    type: DataType.STRING(255),
    allowNull: false,
  })
  declare name: string;

  @AutoMap()
  @Column({
    type: DataType.STRING(100),
    allowNull: false,
  })
  declare type: string;

  @AutoMap()
  @Column({
    type: DataType.STRING(50),
    allowNull: false,
  })
  declare classification: string;

  @AutoMap()
  @Column({
    type: DataType.STRING(100),
    allowNull: true,
  })
  declare department: string;

  @AutoMap()
  @ForeignKey(() => User)
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    field: "owner_id",
  })
  declare ownerId: number;

  @Column(DataType.INTEGER)
  declare createdBy: number;

  @Column(DataType.INTEGER)
  declare updatedBy: number;

  @Column(DataType.INTEGER)
  declare deletedBy: number;

  declare createdAt: Date;

  declare updatedAt: Date;

  declare deletedAt: Date;

  @AutoMap(() => Tenant)
  @BelongsTo(() => Tenant)
  declare tenant: Tenant;

  @AutoMap(() => User)
  @BelongsTo(() => User, "ownerId")
  declare owner: User;
}

export default Resource;