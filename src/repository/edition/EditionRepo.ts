import Edition from "../../db/models/Edition";
import { BaseRepo } from "../BaseRepo";

export class EditionRepo extends BaseRepo<Edition> {
  constructor () {
    super(Edition)
  }
 
   public async findByName(name: string) { 
      try {
        return await Edition.findOne({
          where: { name }
        });
      } catch (error) {
        throw new Error(`Failed to find edition with name "${name}"`);
      }
    }
  
}