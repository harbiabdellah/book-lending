import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { BorrowRecord } from '../../models/borrow.model';
import { ApiResponse } from '../../models/api-response.model';

@Injectable({
  providedIn: 'root',
})
export class AdminBorrowService {
  private apiUrl = `${environment.apiUrl}/admin/borrowing`;

  constructor(private http: HttpClient) {}

  getAllBorrowings(
    page: number = 1,
    pageSize: number = 10
  ): Observable<ApiResponse<BorrowRecord>> {
    const params = new HttpParams()
      .set('pageNumber', page.toString())
      .set('pageSize', pageSize.toString());

    return this.http.get<ApiResponse<BorrowRecord>>(`${this.apiUrl}`, {
      params,
    });
  }

  getBorrowingById(id: number): Observable<BorrowRecord> {
    return this.http.get<BorrowRecord>(`${this.apiUrl}/${id}`);
  }

  approveBorrowing(id: number): Observable<BorrowRecord> {
    return this.http.post<BorrowRecord>(`${this.apiUrl}/${id}/approve`, {});
  }

  rejectBorrowing(id: number, reason: string): Observable<BorrowRecord> {
    return this.http.post<BorrowRecord>(`${this.apiUrl}/${id}/reject`, {
      reason,
    });
  }

  forceBorrowingReturn(id: number): Observable<BorrowRecord> {
    return this.http.post<BorrowRecord>(
      `${this.apiUrl}/${id}/force-return`,
      {}
    );
  }

  getBorrowingStatistics(): Observable<{
    totalBorrowings: number;
    activeBorrowings: number;
    overdueBorrowings: number;
  }> {
    return this.http.get<any>(`${this.apiUrl}/statistics`);
  }
}
