import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { BookService } from '../../core/services/book.service';
import { AuthService } from '../../core/services/auth.service';
import { Book } from '../../core/models/book.model';
import { User } from '../../core/models/user.model';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit, OnDestroy {
  books: Book[] = [];
  featuredBooks: Book[] = [];
  currentUser: User | null = null;
  isLoading = true;
  currentPage = 1;
  totalBooks = 0;
  booksPerPage = 12;
  
  // For the carousel
  currentSlide = 0;
  autoSlideInterval: any;
  private isBrowser: boolean;
  private destroy$ = new Subject<void>();

  constructor(
    private bookService: BookService,
    public authService: AuthService,
    private router: Router,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngOnInit(): void {
    this.loadCurrentUser();
    this.loadBooks();
    if (this.isBrowser) {
      this.startAutoSlide();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.autoSlideInterval) {
      clearInterval(this.autoSlideInterval);
    }
  }

  private loadCurrentUser(): void {
    if (this.isBrowser) {
      this.authService.currentUser$
        .pipe(takeUntil(this.destroy$))
        .subscribe(user => {
          this.currentUser = user;
        });
    }
  }

  private loadBooks(): void {
    this.isLoading = true;
    this.bookService.getBooks({ pageNumber: this.currentPage, pageSize: this.booksPerPage })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.books = response.items;
          this.totalBooks = response.totalCount;
          this.featuredBooks = this.books.slice(0, 3);
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading books:', error);
          this.isLoading = false;
        }
      });
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadBooks();
    if (this.isBrowser) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  viewBookDetails(bookId: number): void {
    this.router.navigate(['/books', bookId]);
  }

  borrowBook(book: Book): void {
    if (!this.currentUser) {
      this.router.navigate(['/auth/login']);
      return;
    }
    
    this.viewBookDetails(book.id);
  }

  // Featured books carousel
  nextSlide(): void {
    this.currentSlide = (this.currentSlide + 1) % this.featuredBooks.length;
  }

  prevSlide(): void {
    this.currentSlide = this.currentSlide === 0 
      ? this.featuredBooks.length - 1 
      : this.currentSlide - 1;
  }

  goToSlide(index: number): void {
    this.currentSlide = index;
  }

  private startAutoSlide(): void {
    this.autoSlideInterval = setInterval(() => {
      this.nextSlide();
    }, 5000);
  }

  // Navigation functions for profile and dashboard
  navigateToProfile(): void {
    if (this.isMember) {
      this.router.navigate(['/member/profile']);
    }
  }

  navigateToDashboard(): void {
    if (this.isAdmin) {
      this.router.navigate(['/admin/dashboard']);
    }
  }

  get isLoggedIn(): boolean {
    return this.authService.isLoggedIn();
  }

  get isMember(): boolean {
    return this.authService.isMember();
  }

  get isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  get totalPages(): number {
    return Math.ceil(this.totalBooks / this.booksPerPage);
  }
}