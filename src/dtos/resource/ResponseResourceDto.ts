import { AutoMap } from "@automapper/classes";

export class ResponseResourceDto {
  @AutoMap()
  id!: number;

  @AutoMap()
  name!: string;

  @AutoMap()
  type!: string;

  @AutoMap()
  classification!: string;

  @AutoMap()
  department?: string;

  @AutoMap()
  ownerId!: number;

  @AutoMap()
  createdAt!: Date;

  @AutoMap()
  updatedAt!: Date;
}