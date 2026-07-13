import { BaseRepo } from "../BaseRepo";
import Resource from "../../db/models/Resource";

export class ResourceRepo extends BaseRepo<Resource> {
  constructor() {
    super(Resource);
  }

  async findByTenant(tenantId: number): Promise<Resource[]> {
    return await Resource.findAll({
      where: { tenantId }
    });
  }

  async findByType(tenantId: number, type: string): Promise<Resource[]> {
    return await Resource.findAll({
      where: { tenantId, type }
    });
  }

  async findByDepartment(tenantId: number, department: string): Promise<Resource[]> {
    return await Resource.findAll({
      where: { tenantId, department }
    });
  }

  async findOwnedByUser(userId: number): Promise<Resource[]> {
    return await Resource.findAll({
      where: { ownerId: userId }
    });
  }

  async createResource(data: any): Promise<Resource> {
    return await Resource.create(data);
  }
}