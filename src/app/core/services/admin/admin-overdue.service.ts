import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { BorrowRecord } from '../../models/borrow.model';
import { ApiResponse } from '../../models/api-response.model';

@Injectable({
  providedIn: 'root',
})
export class AdminOverdueService {
  private apiUrl = `${environment.apiUrl}/admin/overdue`;

  constructor(private http: HttpClient) {}

  getOverdueBooks(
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

  sendOverdueReminder(
    borrowId: number
  ): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(
      `${this.apiUrl}/${borrowId}/send-reminder`,
      {}
    );
  }

  sendBulkOverdueReminders(): Observable<{
    success: boolean;
    message: string;
    remindersSent: number;
  }> {
    return this.http.post<any>(`${this.apiUrl}/send-bulk-reminders`, {});
  }

  getOverdueStatistics(): Observable<{
    totalOverdue: number;
    averageDaysOverdue: number;
    mostOverdueDays: number;
  }> {
    return this.http.get<any>(`${this.apiUrl}/statistics`);
  }
}
