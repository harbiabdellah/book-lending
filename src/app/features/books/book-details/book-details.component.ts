import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { BookService } from '../../../core/services/book.service';
import { BorrowService } from '../../../core/services/borrow.service';
import { AuthService } from '../../../core/services/auth.service';
import { Book } from '../../../core/models/book.model';

@Component({
  selector: 'app-book-details',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './book-details.component.html',
  styleUrls: ['./book-details.component.scss']
})
export class BookDetailsComponent implements OnInit, OnDestroy {
  book: Book | null = null;
  isLoading = true;
  isBorrowing = false;
  errorMessage = '';
  successMessage = '';

  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private bookService: BookService,
    private borrowService: BorrowService,
    public authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadBookDetails();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadBookDetails(): void {
    const bookId = this.route.snapshot.paramMap.get('id');
    
    if (!bookId) {
      this.router.navigate(['/books']);
      return;
    }

    this.isLoading = true;
    this.bookService.getBook(+bookId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (book) => {
          this.book = book;
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading book:', error);
          this.errorMessage = 'An error occurred while loading book details';
          this.isLoading = false;
        }
      });
  }

  // ✅ استعارة الكتاب للأعضاء فقط
  borrowBook(): void {
    if (!this.book || !this.authService.isLoggedIn()) {
      this.router.navigate(['/auth/login']);
      return;
    }

    if (!this.authService.isMember()) {
      this.errorMessage = 'Only members can borrow books';
      return;
    }

    this.isBorrowing = true;
    this.errorMessage = '';
    this.successMessage = '';

    const currentUser = this.authService.getCurrentUser();
    if (!currentUser?.id) {
      this.errorMessage = 'Unable to identify user';
      this.isBorrowing = false;
      return;
    }

    const borrowRequest = {
      userId: currentUser.id,
      bookId: this.book.id
    };

    this.borrowService.borrowBook(borrowRequest)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.isBorrowing = false;
          this.successMessage = res.message || 'Book borrowed successfully!';
          if (this.book) this.book.quantity -= 1;

          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (err) => {
          this.isBorrowing = false;
          this.errorMessage = err.message || 'An error occurred while borrowing the book';
          console.error('Borrow error:', err);
        }
      });
  }

  goBack(): void {
    this.router.navigate(['/books']);
  }

  get isAvailable(): boolean {
    return this.book ? this.book.quantity > 0 : false;
  }

  get canBorrow(): boolean {
    return this.isAvailable && this.authService.isLoggedIn() && this.authService.isMember();
  }

  // ✅ Admin-only management functions
  openEditForm(book: Book): void {
    this.router.navigate(['/admin/books/edit', book.id]);
  }

  deleteBook(book: Book): void {
    if (confirm(`Are you sure you want to delete the book "${book.name}"?`)) {
      this.bookService.deleteBook(book.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            alert('The book has been deleted successfully');
            this.router.navigate(['/books']);
          },
          error: (err) => {
            console.error(err);
            alert('An error occurred while deleting the book');
          }
        });
    }
  }
}
