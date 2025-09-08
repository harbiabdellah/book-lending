import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { BorrowService } from '../../../core/services/borrow.service';
import { User } from '../../../core/models/user.model';
import { BorrowRecord } from '../../../core/models/borrow.model';

@Component({
  selector: 'app-member-profile',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'],
})
export class ProfileComponent implements OnInit, OnDestroy {
  user: User | null = null;
  borrowedBooks: BorrowRecord[] = [];
  borrowingHistory: BorrowRecord[] = [];
  isLoading = true;
  isLoadingHistory = false;
  activeTab = 'borrowed';
  returningRecords: Set<number> = new Set(); // To track books being returned

  private destroy$ = new Subject<void>();

  constructor(
    private authService: AuthService,
    private borrowService: BorrowService
  ) {}

  ngOnInit(): void {
    this.authService.currentUser$
      .pipe(takeUntil(this.destroy$))
      .subscribe((user) => {
        this.user = user;
        if (user && user.id) {
          this.loadBorrowedBooks();
          // Load borrowing history when its tab is selected
          if (this.activeTab === 'history') {
            this.loadBorrowingHistory();
          }
        } else {
          this.isLoading = false;
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadBorrowedBooks(): void {
    if (!this.user?.id) {
      console.warn('loadBorrowedBooks: No user ID available');
      return;
    }

    console.log('Loading borrowed books for user:', this.user.id);
    this.isLoading = true;

    this.borrowService
      .getMemberNotReturnedBooks(this.user.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (records) => {
          console.log('Received borrowed books:', records);

          // Filter only non-returned books
          this.borrowedBooks = records.filter(
            (record) => record.statusBook === 'Not Returned'
          );

          console.log('Active borrowed books:', this.borrowedBooks);
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading borrowed books:', error);
          this.isLoading = false;
        },
      });
  }

  returnBook(record: BorrowRecord): void {
    if (!this.user?.id || !record.borrowDate) {
      console.error('returnBook: Missing required data:', {
        userId: this.user?.id,
        borrowDate: record.borrowDate,
        record: record,
      });
      alert('Cannot return book: Missing required data');
      return;
    }

    console.log('Attempting to return book:', {
      bookId: record.bookId,
      userId: this.user.id,
      borrowDate: record.borrowDate,
    });

    this.returningRecords.add(record.id);

    this.borrowService
      .returnBook(record.bookId, this.user.id, record.borrowDate)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          console.log('Book return successful:', response);

          // Immediately remove the returned book from the list
          this.borrowedBooks = this.borrowedBooks.filter(
            (b) => b.id !== record.id
          );
          this.returningRecords.delete(record.id);

          // Show success message
          alert(response.message || 'Book returned successfully');

          // Reload the full list to ensure sync with server
          console.log('Reloading borrowed books list...');
          this.loadBorrowedBooks();
        },
        error: (error) => {
          console.error('Error returning book:', {
            error: error,
            record: record,
          });
          this.returningRecords.delete(record.id);
          alert(error.message || 'Error returning book');
        },
      });
  }

  isReturning(record: BorrowRecord): boolean {
    return this.returningRecords.has(record.id);
  }

  getDaysRemaining(dueDate: string | null | undefined): number {
    if (!dueDate) {
      return 0; // إذا لم يكن هناك dueDate، نعود بـ 0
    }

    try {
      const due = new Date(dueDate);
      const today = new Date();
      
      // تنظيف التواريخ للتأكد من المقارنة الصحيحة
      today.setHours(0, 0, 0, 0);
      due.setHours(0, 0, 0, 0);
      
      const diffTime = due.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      return diffDays;
    } catch (error) {
      console.error('Error calculating days remaining:', error, dueDate);
      return 0;
    }
  }

  isOverdue(record: BorrowRecord): boolean {
    return this.getDaysRemaining(record.dueDate) < 0;
  }

  getStatusClass(record: BorrowRecord): string {
    if (this.isOverdue(record)) {
      return 'text-danger';
    } else if (this.getDaysRemaining(record.dueDate) <= 2) {
      return 'text-warning';
    }
    return 'text-success';
  }

  getStatusText(record: BorrowRecord): string {
    const days = this.getDaysRemaining(record.dueDate);
    
    if (isNaN(days)) {
      return 'Date not available';
    } else if (days < 0) {
      return `${Math.abs(days)} days overdue`;
    } else if (days === 0) {
      return 'Last day to return';
    } else {
      return `${days} days remaining`;
    }
  }

  onTabChange(tab: string): void {
    this.activeTab = tab;
    if (tab === 'history' && !this.isLoadingHistory) {
      this.loadBorrowingHistory();
    } else if (tab === 'borrowed') {
      this.loadBorrowedBooks();
    }
  }

  private loadBorrowingHistory(): void {
    if (!this.user?.id) {
      console.warn('loadBorrowingHistory: No user ID available');
      return;
    }

    console.log('Loading borrowing history for user:', this.user.id);
    this.isLoadingHistory = true;

    this.borrowService
      .getMemberNotReturnedBooks(this.user.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (records) => {
          console.log('Received full borrowing history:', records);
          this.borrowingHistory = records; // Save all records without filtering
          this.isLoadingHistory = false;
        },
        error: (error) => {
          console.error('Error loading borrowing history:', error);
          this.isLoadingHistory = false;
        },
      });
  }
}