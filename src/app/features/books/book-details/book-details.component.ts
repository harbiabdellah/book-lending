import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { BookService } from '../../../core/services/book.service';
import { BorrowService } from '../../../core/services/borrow.service';
import { AuthService } from '../../../core/services/auth.service';
import { Book } from '../../../core/models/book.model';
import { BorrowRecord } from '../../../core/models/borrow.model';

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
  isReturning = false;
  errorMessage = '';
  successMessage = '';
  userBorrowedBooks: BorrowRecord[] = [];
  isBookBorrowedByUser = false;
  currentBorrowRecord: BorrowRecord | null = null;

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
    if (this.authService.isLoggedIn() && this.authService.isMember()) {
      this.loadUserBorrowedBooks();
    }
    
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
          this.checkIfBookBorrowed();
        },
        error: (error) => {
          console.error('Error loading book:', error);
          this.errorMessage = 'An error occurred while loading book details';
          this.isLoading = false;
        }
      });
  }

  private loadUserBorrowedBooks(): void {
    const currentUser = this.authService.getCurrentUser();
    if (currentUser?.id) {
      this.borrowService.getMemberNotReturnedBooks(currentUser.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (books) => {
            this.userBorrowedBooks = books;
            this.checkIfBookBorrowed();
          },
          error: (error) => {
            console.error('Error loading user borrowed books:', error);
          }
        });
    }
  }

  private checkIfBookBorrowed(): void {
    if (this.book && this.userBorrowedBooks.length > 0) {
      const borrowedBook = this.userBorrowedBooks.find(
        book => book.bookId === this.book!.id
      );
      this.isBookBorrowedByUser = !!borrowedBook;
      this.currentBorrowRecord = borrowedBook || null;
    } else {
      this.isBookBorrowedByUser = false;
      this.currentBorrowRecord = null;
    }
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
          
          // تحديث حالة الكتاب والاستعارة
          if (this.book) {
            this.book.quantity -= 1;
          }
          
          // إعادة تحميل قائمة الكتب المستعارة وتحديث الحالة
          this.loadUserBorrowedBooks();
          this.isBookBorrowedByUser = true;

          setTimeout(() => {
            this.successMessage = '';
          }, 3000);
        },
        error: (err) => {
          this.isBorrowing = false;
          this.errorMessage = err.message || 'An error occurred while borrowing the book';
          console.error('Borrow error:', err);
        }
      });
  }

  // ✅ إعادة الكتاب
  returnBook(): void {
    if (!this.book || !this.authService.isLoggedIn()) {
      return;
    }

    const currentUser = this.authService.getCurrentUser();
    if (!currentUser?.id) {
      this.errorMessage = 'Unable to identify user';
      return;
    }

    // البحث عن سجل الاستعارة لهذا الكتاب
    const borrowedBook = this.userBorrowedBooks.find(
      book => book.bookId === this.book!.id
    );

    if (!borrowedBook) {
      this.errorMessage = 'Borrow record not found';
      return;
    }

    this.isReturning = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.borrowService.returnBook(
      this.book.id,
      currentUser.id,
      borrowedBook.borrowDate
    )
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.isReturning = false;
          this.successMessage = res.message || 'Book returned successfully!';
          
          // تحديث حالة الكتاب والاستعارة
          if (this.book) {
            this.book.quantity += 1;
          }
          
          // إعادة تحميل قائمة الكتب المستعارة وتحديث الحالة
          this.loadUserBorrowedBooks();
          this.isBookBorrowedByUser = false;
          this.currentBorrowRecord = null;

          setTimeout(() => {
            this.successMessage = '';
          }, 3000);
        },
        error: (err) => {
          this.isReturning = false;
          this.errorMessage = err.message || 'An error occurred while returning the book';
          console.error('Return error:', err);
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
    return this.isAvailable && 
           this.authService.isLoggedIn() && 
           this.authService.isMember() &&
           !this.isBookBorrowedByUser;
  }

  get canReturn(): boolean {
    return this.authService.isLoggedIn() && 
           this.authService.isMember() &&
           this.isBookBorrowedByUser;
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