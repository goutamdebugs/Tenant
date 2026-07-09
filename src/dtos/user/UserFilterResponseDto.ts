import { PaginationRequestDto } from "../common/PaginationRequestDto";

export class UserFilterRequestDto extends PaginationRequestDto {
  tenantId?: number;
  role?: string;
  from?: string;
  to?: string;
}