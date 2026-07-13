import { AutoMap } from "@automapper/classes";

export class ResponsePolicyDto {
  @AutoMap()
  id!: number;

  @AutoMap()
  name!: string;

  @AutoMap()
  effect!: string;

  @AutoMap()
  subjectRoles!: string[];

  @AutoMap()
  resourceType!: string;

  @AutoMap()
  resourceDepartment?: string;

  @AutoMap()
  action!: string;

  @AutoMap()
  isActive!: boolean;

  @AutoMap()
  createdAt!: Date;

  @AutoMap()
  updatedAt!: Date;
}