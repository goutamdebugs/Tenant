import { Model, Column, DataType, Table, ForeignKey, BelongsTo } from "sequelize-typescript";
import { AutoMap } from "@automapper/classes";
import User from "./User";

export interface IUserMediaAttribute {
  userId: number;
  mediaType: string; 
  fileName: string;
  filePath: string;
  createdBy?: number;
  createdAt?: Date;
  updatedBy?: number;
  updatedAt?: Date;
  deletedBy?: number;
  deletedAt?: Date;
}

@Table({ tableName: "user_media", timestamps: true, paranoid: true })
export default class UserMedia extends Model<UserMedia, IUserMediaAttribute> implements IUserMediaAttribute {
  
  @AutoMap()
  @Column({
    type: DataType.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  })
  declare id: number;

  @AutoMap()
  @ForeignKey(() => User)
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    field: "user_id", 
  })
  declare userId: number;

  @AutoMap()
  @Column({
    type: DataType.STRING,
    allowNull: false,
    field: "media_type",
  })
  declare mediaType: string;

  @AutoMap()
  @Column({
    type: DataType.STRING,
    allowNull: false,
    field: "file_name",
  })
  declare fileName: string;

  @AutoMap()
  @Column({
    type: DataType.STRING,
    allowNull: false,
    field: "file_path",
  })
  declare filePath: string;

  
  @BelongsTo(() => User)
  declare user: User;


  @AutoMap()
  @Column({ type: DataType.INTEGER, field: "created_by" })
  declare createdBy?: number;

  @AutoMap()
  @Column({ type: DataType.INTEGER, field: "updated_by" })
  declare updatedBy?: number;

  @AutoMap()
  @Column({ type: DataType.INTEGER, field: "deleted_by" })
  declare deletedBy?: number;
}