export class FilterUserDto {
  search?: string;
  role?: string;
  from?: string;
  to?: string;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  page?: number;
  limit?: number;
}