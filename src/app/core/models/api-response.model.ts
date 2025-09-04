// src/app/core/models/api-response.model.ts
export interface ApiResponse<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}

export interface PaginationParams {
  pageNumber: number;
  pageSize: number;
}
