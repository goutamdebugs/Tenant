// repository/BaseRepo.ts
import { Model, ModelCtor } from "sequelize-typescript";
import { Op } from "sequelize";

export abstract class BaseRepo<T extends Model> {
  protected model: ModelCtor<T>;

  constructor(model: ModelCtor<T>) {
    this.model = model;
  }

  async findAll(): Promise<T[]> {
    try {
      return await this.model.findAll({
        order: [['createdAt', 'DESC']]
      });
    } catch (error) {
      throw new Error("Failed to get data in repo");
    }
  }

  async findById(id: number): Promise<T | null> {
    return await this.model.findByPk(id);
  }

  async create(data: any): Promise<T> {
    return await this.model.create(data);
  }

  async update(id: number, data: any): Promise<boolean> {
    const [affectedCount] = await this.model.update(data, { where: { id } as any });
    return affectedCount > 0;
  }

  async delete(id: number): Promise<boolean> {
    const affectedCount = await this.model.destroy({ where: { id } as any });
    return affectedCount > 0;
  }

  async paginate(options: {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: "ASC" | "DESC";
    search?: string;
    searchFields?: string[];
    where?: any;
    includes?: any[];
  }) {
    const page = options.page || 1;
    const limit = options.limit || 10;
    const offset = (page - 1) * limit;
    
    let where = options.where || {};
    
    if (options.search && options.searchFields && options.searchFields.length > 0) {
      where[Op.or] = options.searchFields.map(field => ({
        [field]: { [Op.iLike]: `%${options.search}%` }
      }));
    }
    
    const order: any = [[options.sortBy || "createdAt", options.sortOrder || "DESC"]];
    
    const { rows, count } = await this.model.findAndCountAll({
      where,
      order,
      limit,
      offset,
      include: options.includes || [],
      distinct: true
    });
    
    return {
      data: rows,
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
      hasNext: page < Math.ceil(count / limit),
      hasPrev: page > 1
    };
  }
}