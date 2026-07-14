import { Table, Column, Model, DataType, ForeignKey, BelongsTo, BelongsToMany, HasMany } from "sequelize-typescript";
import { AutoMap } from "@automapper/classes";
import Tenant from "./Tenant";
import Role from "./Role";
import { UserRole } from "./UserRole";
import UserMedia from "./UserMedia";

export interface IUserAttribute {
  id?: number;
  tenantId: number;
  name: string;
  surname?: string;
  email: string;
  password: string;
  googleId?: string | null;
  department?: string;
  designation?: string;
  clearanceLevel?: number;
  createdBy?: number;
  createdAt?: Date;
  updatedBy?: number;
  updatedAt?: Date;
  deletedBy?: number;
  deletedAt?: Date;
}
// 2. Decorator config based on your style -- make sure that 
//tsconfig.json e  -- //"experimentalDecorators": true,

//"emitDecoratorMetadata": true,
@Table({ tableName: "users", timestamps: true, paranoid: true })
class User extends Model<User, IUserAttribute> implements IUserAttribute {

  @AutoMap()
  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  declare id: number;

  @AutoMap()
  @ForeignKey(() => Tenant)
  @Column({ type: DataType.INTEGER, allowNull: false })
  declare tenantId: number;

  @BelongsTo(() => Tenant)
  tenant!: Tenant;

  @AutoMap(() => [Role])
  @BelongsToMany(() => Role, () => UserRole)   //User.hasMany(Role);
  roles!: Role[];

  // usermedia relationship
  @AutoMap(() => [UserMedia])
  @HasMany(() => UserMedia)
  userMedia!: UserMedia[];


  @AutoMap()
  @Column({ type: DataType.STRING, allowNull: false })
  declare name: string;

  @AutoMap()
  @Column(DataType.STRING)
  declare surname?: string;

  @AutoMap()
  @Column({ type: DataType.STRING, unique: true, allowNull: false })
  declare email: string;

  // No @AutoMap() here to strictly prevent password from ever being mapped to frontend
  @Column({ type: DataType.STRING, allowNull: false })
  declare password: string;

  @AutoMap()
  @Column({ type: DataType.STRING, allowNull: true })
  declare googleId?: string;
  // @AutoMap()
  @Column(DataType.INTEGER)
  declare createdBy?: number;

  // @AutoMap()
  @Column(DataType.INTEGER)
  declare updatedBy?: number;

  // @AutoMap()
  @Column(DataType.INTEGER)
  declare deletedBy?: number;

  @AutoMap()
  declare createdAt: Date;

  @AutoMap()
  declare updatedAt: Date;

  // @AutoMap()
  declare deletedAt: Date;

  @Column({
    type: DataType.STRING(100),
    allowNull: true
  })
  declare department: string;

  @Column({
    type: DataType.STRING(100),
    allowNull: true
  })
  declare designation: string;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: 1,
     field: 'clearance_level'
  })
  declare clearanceLevel: number;

}

export default User;

