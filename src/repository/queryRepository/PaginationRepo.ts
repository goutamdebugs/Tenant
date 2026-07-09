// repository/queryRepository/PaginationRepo.ts
import { Model, ModelCtor } from "sequelize";

export class PaginationRepo<T extends Model> {
  private model: ModelCtor<T>;

  constructor(model: ModelCtor<T>) {
    this.model = model;
  }

  public async paginate(
    page: number = 1,
    limit: number = 10,
    where: any = {},
    order: any = [["createdAt", "DESC"]],  
    includes: any[] = []
  ): Promise<{
    data: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const offset = (page - 1) * limit;

    const { rows, count } = await this.model.findAndCountAll({
      where: where,
      order: order,
      limit: limit,
      offset: offset,
      include: includes,
      distinct: true
    });

    const totalPages = Math.ceil(count / limit);

    return {
      data: rows as T[],
      total: count,
      page: page,
      limit: limit,
      totalPages: totalPages
    };
  }
}