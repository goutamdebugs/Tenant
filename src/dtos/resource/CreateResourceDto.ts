export class CreateResourceDto {
  tenantId!: number;
  name!: string;
  type!: string;
  classification!: string;
  department?: string;
  ownerId!: number;
}