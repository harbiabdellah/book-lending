import { Book } from './book.model';
import { User } from './user.model';

// src/app/core/models/borrow.model.ts
export interface BorrowRequest {
  userId: string;
  bookId: number;
}

export interface BorrowResponse {
  isSuccess: boolean;
  message: string;
  data: any;
}

export interface BorrowRecord {
  id: number; // This is the borrowId
  bookId: number;
  bookName: string; // Use this instead of bookTitle
  userName: string;
  statusBook: 'Returned' | 'Not Returned';
  borrowDate: string;
  dueDate: string; // Use this instead of expectedReturnDate
  returnDate?: string;
  author: string;
  isbn: string;
  publishedYear: number;
  description: string;
  coverImageUrl: string;
  isReturned?: boolean;
  isOverdue?: boolean;
  isApproved?: boolean;
  rejectionReason?: string;
  book?: {
    id: number;
    name: string;
    author: string;
    coverImageUrl: string;
  };
  user?: {
    id: string;
    username: string;
    email: string;
    phoneNumber?: string;
  };
}
