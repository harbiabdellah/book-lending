import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Book, BookRequest, BookUpdateRequest } from '../models/book.model';
import { ApiResponse, PaginationParams } from '../models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class BookService {
  private apiUrl = `${environment.apiUrl}/Book`;

  constructor(private http: HttpClient) {}

  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'An error occurred while loading data';
    
    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = `Error: ${error.error.message}`;
    } else {
      // Server-side error
      if (error.status === 401) {
        errorMessage = 'Unauthorized access, please log in';
      } else if (error.status === 404) {
        errorMessage = 'Book not found';
      } else if (error.status === 500) {
        errorMessage = 'Internal server error';
      }
    }
    
    return throwError(() => new Error(errorMessage));
  }

  getBooks(params?: PaginationParams): Observable<ApiResponse<Book>> {
    let httpParams = new HttpParams();
    if (params) {
      httpParams = httpParams.set('pageNumber', params.pageNumber.toString());
      httpParams = httpParams.set('pageSize', params.pageSize.toString());
    }
    
    return this.http.get<ApiResponse<Book>>(`${this.apiUrl}/GetBooks`, { params: httpParams })
      .pipe(catchError(this.handleError));
  }

  getBook(bookId: number): Observable<Book> {
    const params = new HttpParams().set('bookId', bookId.toString());
    return this.http.get<Book>(`${this.apiUrl}/GetBook`, { params })
      .pipe(catchError(this.handleError));
  }

  createBook(book: BookRequest): Observable<any> {
    return this.http.post(this.apiUrl, book)
      .pipe(catchError(this.handleError));
  }

  updateBook(bookId: number, book: BookUpdateRequest): Observable<any> {
    const params = new HttpParams().set('bookId', bookId.toString());
    return this.http.put(this.apiUrl, book, { params })
      .pipe(catchError(this.handleError));
  }

  deleteBook(bookId: number): Observable<any> {
    const params = new HttpParams().set('bookId', bookId.toString());
    return this.http.delete(this.apiUrl, { params })
      .pipe(catchError(this.handleError));
  }
}