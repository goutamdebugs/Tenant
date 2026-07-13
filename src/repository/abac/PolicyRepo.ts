import { BaseRepo } from "../BaseRepo";
import AbacPolicy from "../../db/models/AbacPolicy";

export class PolicyRepo extends BaseRepo<AbacPolicy> {
  constructor() {
    super(AbacPolicy);
  }

  async findByTenant(tenantId: number): Promise<AbacPolicy[]> {
    return await AbacPolicy.findAll({
      where: {
        tenantId,
        isActive: true
      },
      order: [['id', 'ASC']]
    });
  }

  async findByResourceType(tenantId: number, resourceType: string): Promise<AbacPolicy[]> {
    return await AbacPolicy.findAll({
      where: {
        tenantId,
        resourceType,
        isActive: true
      }
    });
  }

  async createPolicy(data: any): Promise<AbacPolicy> {
    return await AbacPolicy.create(data);
  }

  async updatePolicy(id: number, data: any): Promise<void> {
    await AbacPolicy.update(data, { where: { id } });
  }

  async togglePolicy(id: number, isActive: boolean): Promise<void> {
    await AbacPolicy.update({ isActive }, { where: { id } });
  }
}