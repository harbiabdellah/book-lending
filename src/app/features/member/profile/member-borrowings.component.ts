import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { BorrowService } from '../../../core/services/borrow.service';
import { BorrowRecord } from '../../../core/models/borrow.model';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-member-borrowings',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="container py-4">
      <div class="row">
        <div class="col-12">
          <h2 class="mb-4">
            <i class="fas fa-book-reader me-2"></i>
            Borrowed Books
          </h2>

          <!-- Loading State -->
          @if (isLoading) {
          <div class="text-center py-5">
            <div class="spinner-border text-primary" role="status">
              <span class="visually-hidden">Loading...</span>
            </div>
            <p class="mt-3 text-muted">Loading book list...</p>
          </div>
          }

          <!-- Error State -->
          @if (error) {
          <div class="alert alert-danger">
            <i class="fas fa-exclamation-circle me-2"></i>
            {{ error }}
            <button
              class="btn btn-sm btn-outline-danger float-end"
              (click)="loadBooks()"
            >
              Retry
            </button>
          </div>
          }

          <!-- Books List -->
          @if (!isLoading && !error) { @if (borrowedBooks.length > 0) {
          <div class="row g-4">
            @for (book of borrowedBooks; track book.id) {
            <div class="col-md-6 col-lg-4">
              <div class="card h-100">
                <div class="position-relative">
                  <img
                    [src]="book.coverImageUrl"
                    class="card-img-top"
                    [alt]="book.bookName"
                    style="height: 300px; object-fit: cover;"
                    (error)="
                      $any($event.target).src =
                        'assets/images/book-placeholder.jpg'
                    "
                  />
                  <div
                    [class]="
                      'badge position-absolute top-0 end-0 m-2 ' +
                      (book.statusBook === 'Returned'
                        ? 'bg-success'
                        : 'bg-warning')
                    "
                  >
                    {{
                      book.statusBook === 'Returned' ? 'Returned' : 'Borrowed'
                    }}
                  </div>
                </div>
                <div class="card-body">
                  <h5 class="card-title">{{ book.bookName }}</h5>
                  <p class="card-text text-muted">
                    <small>
                      <i class="fas fa-user-edit me-1"></i>
                      {{ book.author }}
                    </small>
                  </p>
                  <p class="card-text">
                    <small class="text-muted">
                      <i class="fas fa-calendar me-1"></i>
                      Borrow Date:
                      {{ book.borrowDate | date : 'shortDate' }}
                    </small>
                  </p>
                  @if (book.statusBook !== 'Returned') {
                  <p class="card-text">
                    <small class="text-muted">
                      <i class="fas fa-clock me-1"></i>
                      Due Date:
                      {{ book.dueDate | date : 'shortDate' }}
                    </small>
                  </p>
                  } @if (book.returnDate) {
                  <p class="card-text">
                    <small class="text-success">
                      <i class="fas fa-check-circle me-1"></i>
                      Returned: {{ book.returnDate | date : 'shortDate' }}
                    </small>
                  </p>
                  }
                </div>
                <div class="card-footer bg-transparent">
                  <div
                    class="d-flex justify-content-between align-items-center"
                  >
                    <small class="text-muted">
                      <i class="fas fa-barcode me-1"></i>
                      {{ book.isbn }}
                    </small>
                    <button
                      class="btn btn-sm btn-outline-primary"
                      [routerLink]="['/books', book.bookId]"
                    >
                      Details
                    </button>
                  </div>
                </div>
              </div>
            </div>
            }
          </div>
          } @else {
          <div class="text-center py-5">
            <i class="fas fa-books fa-3x text-muted mb-3"></i>
            <h4>No books borrowed</h4>
            <p class="text-muted">You haven't borrowed any books yet</p>
            <a routerLink="/books" class="btn btn-primary">
              <i class="fas fa-search me-2"></i>
              Browse Available Books
            </a>
          </div>
          } }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .card {
        transition: transform 0.2s;
      }
      .card:hover {
        transform: translateY(-5px);
      }
    `,
  ],
})
export class MemberBorrowingsComponent implements OnInit, OnDestroy {
  borrowedBooks: BorrowRecord[] = [];
  isLoading = true;
  error = '';
  private destroy$ = new Subject<void>();

  constructor(
    private borrowService: BorrowService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadBooks();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadBooks(): void {
    this.isLoading = true;
    this.error = '';

    const userId = this.authService.getCurrentUser()?.id;
    if (!userId) {
      this.error = 'User data not found';
      this.isLoading = false;
      return;
    }

    this.borrowService
      .getMemberNotReturnedBooks(userId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (books) => {
          this.borrowedBooks = books;
          this.isLoading = false;
        },
        error: (err) => {
          console.error('Error loading borrowed books:', err);
          this.error = err.message || 'Error loading borrowed books';
          this.isLoading = false;
        },
      });
  }
}
