import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Book } from '../../models/book.model';
import { ApiResponse } from '../../models/api-response.model';

@Injectable({
  providedIn: 'root',
})
export class AdminBookService {
  private apiUrl = `${environment.apiUrl}/admin/books`;

  constructor(private http: HttpClient) {}

  getBooks(
    page: number = 1,
    pageSize: number = 10
  ): Observable<ApiResponse<Book>> {
    const params = new HttpParams()
      .set('pageNumber', page.toString())
      .set('pageSize', pageSize.toString());

    return this.http.get<ApiResponse<Book>>(`${this.apiUrl}`, { params });
  }

  getBookById(id: number): Observable<Book> {
    return this.http.get<Book>(`${this.apiUrl}/${id}`);
  }

  createBook(book: Partial<Book>): Observable<Book> {
    return this.http.post<Book>(`${this.apiUrl}`, book);
  }

  updateBook(id: number, book: Partial<Book>): Observable<Book> {
    return this.http.put<Book>(`${this.apiUrl}/${id}`, book);
  }

  deleteBook(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  uploadBookImage(id: number, image: File): Observable<string> {
    const formData = new FormData();
    formData.append('image', image);

    return this.http.post<string>(`${this.apiUrl}/${id}/image`, formData);
  }
}
