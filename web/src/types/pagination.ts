export interface PaginationQuery {
  page?: number;
  perPage?: number;
  search?: string;
  sort?: string;
  direction?: "asc" | "desc";
}

export interface PaginationMetadata {
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> extends PaginationMetadata {
  items: T[];
}
