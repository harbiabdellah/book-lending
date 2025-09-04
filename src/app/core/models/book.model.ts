// src/app/core/models/book.model.ts
export interface Book {
  id: number;
  name: string;
  quantity: number;
  isDeleted: boolean;
  isAvailable?: boolean;
  author: string;
  isbn: string;
  publishedYear: number;
  description: string;
  coverImageUrl: string;
}

export interface BookRequest {
  name: string;
  quantity: number;
  author: string;
  isbn: string;
  publishedYear: number;
  description: string;
  coverImageUrl: string;
}

export interface BookUpdateRequest extends BookRequest {
  isDeleted?: boolean;
}
