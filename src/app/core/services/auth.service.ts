import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, BehaviorSubject, tap, catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../../environments/environment';
import {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  User,
} from '../models/user.model';
import { jwtDecode } from 'jwt-decode';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiUrl = environment.apiUrl;
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();
  private isBrowser: boolean;

  constructor(
    private http: HttpClient,
    private router: Router,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
    this.loadCurrentUser();
  }

  register(data: RegisterRequest): Observable<any> {
    return this.http.post(`${this.apiUrl}/Account/register`, data, { 
      observe: 'response' 
    }).pipe(
      catchError((error: HttpErrorResponse) => {
        return throwError(() => error);
      }),
      tap(response => {
        if (response.status === 200 && 
            Array.isArray(response.body) && 
            response.body.some(item => typeof item === 'string' && item.includes('already registered'))) {
          throw new HttpErrorResponse({
            error: response.body,
            status: 400,
            statusText: 'Bad Request',
            url: response.url || ''
          });
        }
        return response;
      })
    );
  }

  login(data: LoginRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/Account/login`, data)
      .pipe(
        tap((response) => {
          if (response.token) {
            this.setToken(response.token);

            const decodedToken: any = jwtDecode(response.token);
            const user: User = {
              id: decodedToken[
                'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'
              ],
              username:
                decodedToken[
                  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'
                ],
              email: decodedToken.email,
              role: decodedToken[
                'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'
              ],
            };

            this.setUser(user);
            this.currentUserSubject.next(user);
          }
        }),
        catchError((error: HttpErrorResponse) => {
          // معالجة خاصة لخطأ 400 مع رسالة "enter valid data"
          if (error.status === 400 && error.error === "enter valid data ") {
            return throwError(() => new HttpErrorResponse({
              error: "Invalid email or password",
              status: 400,
              statusText: "Bad Request",
              url: error.url || ''}));
          }
          return throwError(() => error);
        })
      );
  }

  logout(): void {
    this.removeToken();
    this.removeUser();
    this.currentUserSubject.next(null);
    if (this.isBrowser) {
      this.router.navigate(['/']);
    }
  }

  getToken(): string | null {
    if (this.isBrowser) {
      return localStorage.getItem('token');
    }
    return null;
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  isAdmin(): boolean {
    const user = this.getCurrentUser();
    return user?.role?.toLowerCase() === 'admin';
  }

  isMember(): boolean {
    const user = this.getCurrentUser();
    return user?.role?.toLowerCase() === 'member';
  }

  private setToken(token: string): void {
    if (this.isBrowser) {
      localStorage.setItem('token', token);
    }
  }

  private setUser(user: User): void {
    if (this.isBrowser) {
      try {
        localStorage.setItem('user', JSON.stringify(user));
      } catch (err) {
        console.error('Error saving user to localStorage:', err);
      }
    }
  }

  private removeToken(): void {
    if (this.isBrowser) {
      localStorage.removeItem('token');
    }
  }

  private removeUser(): void {
    if (this.isBrowser) {
      localStorage.removeItem('user');
    }
  }

  private loadCurrentUser(): void {
    if (!this.isBrowser) return;

    const userJson = localStorage.getItem('user');
    if (userJson && userJson !== 'undefined' && userJson !== 'null') {
      try {
        const user = JSON.parse(userJson);
        if (user && typeof user === 'object' && user.role) {
          this.currentUserSubject.next(user);
        } else {
          console.warn(
            'Invalid user object found in localStorage, clearing...'
          );
          this.logout();
        }
      } catch (error) {
        console.error(
          'Error parsing user from localStorage:',
          error,
          'value=',
          userJson
        );
        this.logout();
      }
    } else {
      this.currentUserSubject.next(null);
    }
  }
}