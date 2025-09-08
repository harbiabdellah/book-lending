import { Injectable } from '@angular/core';
import {
  HttpClient,
  HttpParams,
  HttpErrorResponse,
} from '@angular/common/http';
import { Observable, throwError, catchError, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  BorrowRequest,
  BorrowRecord,
  BorrowResponse,
} from '../models/borrow.model';
import { ApiResponse, PaginationParams } from '../models/api-response.model';

interface EmailRequest {
  to: string;
  subject: string;
  body: string;
}

@Injectable({
  providedIn: 'root',
})
export class BorrowService {
  apiUrl = `${environment.apiUrl}/BorrowBook`;
  private notificationsUrl = `${environment.apiUrl}/Notifications`;
  private readonly MAX_RETURN_DAYS = 7;

  constructor(private http: HttpClient) {
    console.log('BorrowService initialized');
  }

  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'An error occurred';

    if (error.error instanceof ErrorEvent) {
      errorMessage = `Error: ${error.error.message}`;
    } else {
      switch (error.status) {
        case 401:
          errorMessage = 'Unauthorized access, please login';
          break;
        case 403:
          errorMessage = 'You do not have permission to perform this action';
          break;
        case 400:
          errorMessage = error.error?.message || 'Invalid request';
          break;
        case 404:
          errorMessage = 'Book not found or unavailable';
          break;
        case 500:
          errorMessage = 'Internal server error';
          break;
      }
    }

    return throwError(() => new Error(errorMessage));
  }

  private validateBorrowRecord(record: any): boolean {
    return (
      record && record.user && record.user.id && record.book && record.book.id
    );
  }

  borrowBook(
    data: BorrowRequest
  ): Observable<{ success: boolean; message: string }> {
    return this.http
      .post<{ success: boolean; message: string }>(
        `${this.apiUrl}/Borrow`,
        data
      )
      .pipe(
        catchError(this.handleError),
        map(
          (response) =>
            response || { success: true, message: 'Book borrowed successfully' }
        )
      );
  }

  returnBook(
    bookId: number,
    userId: string,
    borrowDate: string
  ): Observable<{ success: boolean; message: string }> {
    console.log('Return Book Request:', { bookId, userId, borrowDate });

    const today = new Date();
    const borrowDateTime = new Date(borrowDate);
    const diffDays = Math.floor(
      (today.getTime() - borrowDateTime.getTime()) / (1000 * 60 * 60 * 24)
    );

    console.log('Days since borrowing:', diffDays);

    if (diffDays > this.MAX_RETURN_DAYS) {
      console.error('Book return period exceeded:', diffDays, 'days');
      return of({
        success: false,
        message: `Cannot return the book after the return period has ended (${this.MAX_RETURN_DAYS} days)`, 
      });
    }

    if (!bookId || !userId) {
      console.error('Missing required parameters:', { bookId, userId });
      return throwError(() => new Error('Book ID and user ID are required'));
    }

    const url = `${this.apiUrl}/ReturnBook`;
    const params = new HttpParams()
      .set('BookId', bookId.toString())
      .set('userId', userId);

    console.log('Calling return book API:', {
      url,
      params: params.toString(),
      fullUrl: `${url}?${params.toString()}`,
    });

    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    return this.http
      .put<any>(
        url,
        {},
        {
          headers,
          params,
          observe: 'response',
        }
      )
      .pipe(
        map((response) => {
          console.log('Full API Response:', {
            status: response.status,
            statusText: response.statusText,
            headers: response.headers,
            body: response.body,
          });

          return {
            success: true,
            message: response.body?.message || 'Book returned successfully',
          };
        }),
        catchError((error: HttpErrorResponse) => {
          console.error('Return Book API Error:', {
            status: error.status,
            statusText: error.statusText,
            error: error.error,
            message: error.message,
            url: error.url,
          });

          const errorMessage =
            error.error?.message ||
            error.error?.detail ||
            error.message ||
            'An error occurred while returning the book';

          return throwError(() => new Error(errorMessage));
        })
      );
  }

  sendOverdueNotification(borrowId: number): Observable<any> {
    if (!borrowId) {
      console.error('Missing borrowId:', { borrowId });
      return throwError(() => new Error('Borrow ID is required'));
    }

    return this.http
      .post(`${this.notificationsUrl}/SendOverdueNotification/${borrowId}`, {})
      .pipe(
        catchError((error) => {
          console.error('Error sending overdue notification:', error);
          return throwError(() => new Error('Failed to send overdue notification'));
        }),
        map((response) => {
          console.log('Overdue notification sent successfully:', response);
          return response;
        })
      );
  }

  sendReminderEmail(userEmail: string, bookName: string): Observable<any> {
    if (!userEmail || !bookName) {
      console.error('Missing required parameters:', { userEmail, bookName });
      return throwError(() => new Error('Email and book name are required'));
    }

    const emailRequest: EmailRequest = {
      to: userEmail,
      subject: 'Book Return Reminder',
      body: `Please return the book ${bookName} as soon as possible`, 
    };

    console.log('Sending reminder email:', emailRequest);

    return this.http
      .post(`${this.notificationsUrl}/SendEmail`, emailRequest)
      .pipe(
        catchError((error) => {
          console.error('Error sending reminder email:', error);
          return throwError(() => new Error('Failed to send email'));
        }),
        map((response) => {
          console.log('Email sent successfully:', response);
          return response;
        })
      );
  }

  getAllBorrowedBooks(
    params?: PaginationParams
  ): Observable<ApiResponse<BorrowRecord>> {
    let httpParams = new HttpParams();
    if (params) {
      httpParams = httpParams
        .set('pageNumber', params.pageNumber.toString())
        .set('pageSize', params.pageSize.toString());
    }

    return this.http
      .get<any>(`${this.apiUrl}/DisplayAll`, {
        params: httpParams,
      })
      .pipe(
        catchError(this.handleError),
        map((response) => {
          console.log('API Response for DisplayAll:', response);

          let items: any[] = [];
          let totalCount = 0;

          if (Array.isArray(response)) {
            items = response;
            totalCount = response.length;
          } else if (response && response.items) {
            items = response.items;
            totalCount = response.totalCount || response.items.length;
          } else if (response && Array.isArray(response.data)) {
            items = response.data;
            totalCount = response.totalCount || response.data.length;
          }

          const processedItems = items.map((item, index) => ({
            id: item.id || index + 1,
            borrowId: item.borrowId || item.id || index + 1,
            bookId: item.bookId,
            bookName: item.bookName,
            userName: item.userName,
            statusBook: item.statusBook,
            borrowDate: item.borrowDate,
            dueDate: item.dueDate || this.calculateDueDate(item.borrowDate),
            returnDate: item.returnDate,
            author: item.author,
            isbn: item.isbn,
            publishedYear: item.publishedYear,
            description: item.description,
            coverImageUrl: item.coverImageUrl,
            isReturned: item.statusBook === 'Returned',
            isOverdue:
              item.statusBook === 'Not Returned' &&
              this.isOverdue(
                item.dueDate || this.calculateDueDate(item.borrowDate)
              ),
          }));

          return {
            items: processedItems,
            totalCount: totalCount,
            pageNumber: params?.pageNumber || 1,
            pageSize: params?.pageSize || 10,
          };
        })
      );
  }

  getOverdueBooks(
    params?: PaginationParams
  ): Observable<ApiResponse<BorrowRecord>> {
    let httpParams = new HttpParams();
    if (params) {
      httpParams = httpParams
        .set('pageNumber', params.pageNumber.toString())
        .set('pageSize', params.pageSize.toString());
    }

    return this.http
      .get<any>(`${this.apiUrl}/DisplaybooksOverDue`, {
        params: httpParams,
      })
      .pipe(
        catchError(this.handleError),
        map((response) => {
          console.log('API Response for Overdue:', response);

          let items: any[] = [];
          let totalCount = 0;

          if (Array.isArray(response)) {
            items = response;
            totalCount = response.length;
          } else if (response && response.items) {
            items = response.items;
            totalCount = response.totalCount || response.items.length;
          }

          const processedItems = items.map((item, index) => ({
            id: item.id || index + 1,
            borrowId: item.borrowId || item.id || index + 1,
            bookId: item.bookId,
            bookName: item.bookName,
            userName: item.userName,
            statusBook: item.statusBook,
            borrowDate: item.borrowDate,
            dueDate: item.dueDate || this.calculateDueDate(item.borrowDate),
            returnDate: item.returnDate,
            author: item.author,
            isbn: item.isbn,
            publishedYear: item.publishedYear,
            description: item.description,
            coverImageUrl: item.coverImageUrl,
            isReturned: item.statusBook === 'Returned',
            isOverdue: true,
          }));

          return {
            items: processedItems,
            totalCount: totalCount,
            pageNumber: params?.pageNumber || 1,
            pageSize: params?.pageSize || 10,
          };
        })
      );
  }

  getBorrowingMember(bookId: number): Observable<any> {
    const params = new HttpParams().set('bookID', bookId.toString());
    return this.http
      .get(`${this.apiUrl}/DisplayBororrwingMember`, { params })
      .pipe(catchError(this.handleError));
  }

  getMemberBorrowedBooks(userId: string): Observable<BorrowRecord[]> {
    const params = new HttpParams().set('userId', userId);
    return this.http
      .get<BorrowRecord[]>(`${this.apiUrl}/DisplaybooksforOneMember`, {
        params,
      })
      .pipe(
        catchError(this.handleError),
        map(
          (records) =>
            records?.filter((record) => this.validateBorrowRecord(record)) || []
        )
      );
  }
 getMemberNotReturnedBooks(userId: string): Observable<BorrowRecord[]> {
    if (!userId) {
      console.error('No userId provided');
      return throwError(() => new Error('User ID must be specified'));
    }

    const params = new HttpParams().set('userId', userId);
    return this.http
      .get<any>(`${this.apiUrl}/DisplaybooksforOneMember`, { params })
      .pipe(
        catchError(this.handleError),
        map((response) => {
          console.log('API Response:', {
            url: `${this.apiUrl}/DisplaybooksforOneMember`,
            userId,
            response,
          });

          if (!response) {
            console.warn('No response from API');
            return [];
          }

          const items = Array.isArray(response)
            ? response
            : response.items || [];

          // تصفية الكتب التي لم يتم إرجاعها فقط
          const notReturnedBooks = items.filter((item: any) => 
            item.statusBook !== 'Returned' && !item.isReturned
          );

          return notReturnedBooks.map((item: any) => ({
            id: item.id,
            bookId: item.bookId,
            bookName: item.bookName || item.book?.name,
            userName: item.userName || item.user?.username,
            statusBook: item.statusBook || 'Not Returned',
            borrowDate: item.borrowDate,
            dueDate: item.dueDate || this.calculateDueDate(item.borrowDate), // التأكد من وجود dueDate
            returnDate: item.returnDate,
            author: item.author || item.book?.author,
            isbn: item.isbn,
            publishedYear: item.publishedYear,
            description: item.description,
            coverImageUrl: item.coverImageUrl || item.book?.coverImageUrl,
            isReturned: item.isReturned || false,
            isOverdue: item.isOverdue || false,
            book: item.book,
            user: item.user,
          }));
        })
      );
  }

  // Helper function to calculate dueDate
  private calculateDueDate(borrowDate: string): string {
    if (!borrowDate) {
      // إذا لم يكن هناك borrowDate، نعيد تاريخ بعد 7 أيام من اليوم
      const date = new Date();
      date.setDate(date.getDate() + 7);
      return date.toISOString().split('T')[0];
    }
    
    try {
      const date = new Date(borrowDate);
      date.setDate(date.getDate() + 7);
      return date.toISOString().split('T')[0];
    } catch (error) {
      console.error('Error calculating due date:', error, borrowDate);
      // تاريخ افتراضي إذا كان هناك خطأ
      const date = new Date();
      date.setDate(date.getDate() + 7);
      return date.toISOString().split('T')[0];
    }
  }

  // Helper function to check for overdue
  private isOverdue(dueDate: string): boolean {
    if (!dueDate) return false;
    
    try {
      const due = new Date(dueDate);
      const today = new Date();
      return due < today;
    } catch (error) {
      console.error('Error checking overdue:', error, dueDate);
      return false;
    }
  }
}
