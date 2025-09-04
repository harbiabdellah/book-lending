import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { User } from '../../models/user.model';
import { ApiResponse } from '../../models/api-response.model';

interface UserStatistics {
  totalUsers: number;
  activeUsers: number;
  newUsersToday: number;
  suspendedUsers: number;
}

@Injectable({
  providedIn: 'root',
})
export class AdminUserService {
  private apiUrl = `${environment.apiUrl}/admin/users`;

  constructor(private http: HttpClient) {}

  getAllUsers(
    page: number = 1,
    pageSize: number = 10,
    filters?: { search?: string; role?: string; status?: string }
  ): Observable<ApiResponse<User>> {
    let params = new HttpParams()
      .set('pageNumber', page.toString())
      .set('pageSize', pageSize.toString());

    if (filters) {
      if (filters.search) params = params.set('search', filters.search);
      if (filters.role) params = params.set('role', filters.role);
      if (filters.status) params = params.set('status', filters.status);
    }

    return this.http.get<ApiResponse<User>>(`${this.apiUrl}`, { params });
  }

  getUserStatistics(): Observable<UserStatistics> {
    return this.http.get<UserStatistics>(`${this.apiUrl}/statistics`);
  }

  toggleUserStatus(userId: string): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/${userId}/toggle-status`, {});
  }

  deleteUser(userId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${userId}`);
  }
}
