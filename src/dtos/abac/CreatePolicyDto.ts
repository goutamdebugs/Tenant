export class CreatePolicyDto {
  tenantId!: number;
  name!: string;
  effect!: string; // 'ALLOW' or 'DENY'
  subjectRoles!: string[];
  resourceType!: string;
  resourceDepartment?: string;
  action!: string;
  isActive?: boolean;
}