import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { BookService } from '../../../core/services/book.service';
import { User } from '../../../core/models/user.model';
import { Book } from '../../../core/models/book.model';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent implements OnInit, OnDestroy {
  currentUser: User | null = null;
  searchTerm: string = '';
  searchResults: Book[] = [];
  showSearchResults: boolean = false;
  isSearching: boolean = false;
  private destroy$ = new Subject<void>();
  private searchSubject = new Subject<string>();
  private isBrowser: boolean;

  constructor(
    private authService: AuthService,
    private bookService: BookService,
    private router: Router,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngOnInit(): void {
    if (this.isBrowser) {
      this.authService.currentUser$
        .pipe(takeUntil(this.destroy$))
        .subscribe(user => {
          this.currentUser = user;
        });

      this.searchSubject
        .pipe(
          debounceTime(300),
          distinctUntilChanged(),
          takeUntil(this.destroy$)
        )
        .subscribe(searchTerm => {
          this.handleSearch(searchTerm);
        });
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSearchInput(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const value = inputElement.value;
    this.searchTerm = value;
    this.searchSubject.next(value);
  }

  onSearchChange(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const value = inputElement.value;
    this.searchTerm = value;
    this.searchSubject.next(value);
  }

  private handleSearch(term: string): void {
    if (term.trim().length === 0) {
      this.searchResults = [];
      this.showSearchResults = false;
      this.isSearching = false;
      return;
    }

    this.isSearching = true;
    this.showSearchResults = true;

    // استخدام خدمة البحث المباشرة
    this.bookService.getBooks({ pageNumber: 1, pageSize: 50 })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          const searchTerm = term.toLowerCase();
          this.searchResults = response.items.filter(book => 
            book.name.toLowerCase().includes(searchTerm) ||
            book.author.toLowerCase().includes(searchTerm) ||
            (book.isbn && book.isbn.toLowerCase().includes(searchTerm))
          ).slice(0, 5);
          
          this.isSearching = false;
        },
        error: (error) => {
          console.error('Search error:', error);
          this.isSearching = false;
          this.searchResults = [];
        }
      });
  }

  selectBook(book: Book): void {
    this.router.navigate(['/books', book.id]);
    this.searchTerm = '';
    this.searchResults = [];
    this.showSearchResults = false;
  }

  hideSearchResults(): void {
    setTimeout(() => {
      this.showSearchResults = false;
    }, 200);
  }

  navigateToLogin(): void {
    this.router.navigate(['/auth/login']);
  }

  navigateToRegister(): void {
    this.router.navigate(['/auth/register']);
  }

  navigateToProfile(): void {
    if (this.currentUser) {
      if (this.authService.isAdmin()) {
        this.router.navigate(['/admin/dashboard']);
      } else {
        this.router.navigate(['/member/profile']);
      }
    }
  }

  logout(): void {
    this.authService.logout();
  }

  get isLoggedIn(): boolean {
    return this.authService.isLoggedIn();
  }

  get isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  get isMember(): boolean {
    return this.authService.isMember();
  }
}