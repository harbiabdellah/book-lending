import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subject, takeUntil, forkJoin } from 'rxjs';
import { BookService } from '../../../core/services/book.service';
import { BorrowService } from '../../../core/services/borrow.service';
import { Book } from '../../../core/models/book.model';
import { BorrowRecord } from '../../../core/models/borrow.model';
import { PaginationParams } from '../../../core/models/api-response.model';

interface BookBorrowStats {
  bookId: number;
  bookTitle: string;
  totalBorrows: number;
  currentBorrows: Array<{
    userName: string;
    borrowDate: Date;
  }>;
  hasOverdue: boolean;
  allReturned: boolean;
}

interface MonthlyStats {
  month: string;
  borrowCount: number;
  overdueCount: number;
}

interface MostBorrowedBook {
  bookTitle: string;
  borrowCount: number;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent implements OnInit, OnDestroy {
  // إحصائيات عامة
  totalBooks = 0;
  availableBooks = 0;
  borrowedBooks = 0;
  overdueBooks = 0;
  totalMembers = 0;
  activeMembers = 0;
  activeBorrows = 0;

  // القوائم الرئيسية
  groupedBorrows: BookBorrowStats[] = [];
  overdueBooksList: BorrowRecord[] = [];
  mostBorrowedBooks: MostBorrowedBook[] = [];
  monthlyStats: MonthlyStats[] = [];

  // حالة التحميل
  isLoading = false;
  isLoadingBorrowed = false;
  isLoadingOverdue = false;
  isLoadingStats = false;

  // التاب النشط
  activeTab = 'all';
  private destroy$ = new Subject<void>();
  private refreshTimer: any;

  constructor(
    private bookService: BookService,
    private borrowService: BorrowService
  ) {}

  ngOnInit(): void {
    this.loadDashboardData();
    this.refreshTimer = setInterval(() => {
      this.loadDashboardData();
    }, 30000);
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) clearInterval(this.refreshTimer);
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadDashboardData(): void {
    this.isLoading = true;
    forkJoin({
      allBorrows: this.loadAllBorrowedBooks(),
      overdue: this.loadOverdueBooks(),
      stats: this.loadStatistics(),
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading dashboard data:', error);
          this.isLoading = false;
        },
      });
  }

  private loadAllBorrowedBooks(): Promise<void> {
    this.isLoadingBorrowed = true;

    return new Promise((resolve, reject) => {
      this.borrowService
        .getAllBorrowedBooks({ pageNumber: 1, pageSize: 1000 })
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (response) => {
            console.log('Borrowed books loaded:', response.items);
            this.groupBorrowsByBook(response.items);
            this.activeBorrows = response.items.filter(
              (r) => r.statusBook === 'Not Returned'
            ).length;
            this.isLoadingBorrowed = false;
            resolve();
          },
          error: (error) => {
            console.error('Error loading borrowed books:', error);
            this.isLoadingBorrowed = false;
            reject(error);
          },
        });
    });
  }

  private groupBorrowsByBook(records: BorrowRecord[]): void {
    console.log('Grouping records:', records);
    const bookGroups = new Map<number, BookBorrowStats>();

    records.forEach((record) => {
      const bookId = record.bookId;
      const group = bookGroups.get(bookId);
      const isCurrentlyBorrowed = record.statusBook === 'Not Returned';
      const isOverdue = this.isOverdueRecord(record);

      if (group) {
        group.totalBorrows++;
        if (isCurrentlyBorrowed) {
          group.currentBorrows.push({
            userName: record.userName,
            borrowDate: new Date(record.borrowDate),
          });
          if (isOverdue) group.hasOverdue = true;
        }
        group.allReturned = group.currentBorrows.length === 0;
      } else {
        bookGroups.set(bookId, {
          bookId: bookId,
          bookTitle: record.bookName,
          totalBorrows: 1,
          currentBorrows: isCurrentlyBorrowed
            ? [
                {
                  userName: record.userName,
                  borrowDate: new Date(record.borrowDate),
                },
              ]
            : [],
          hasOverdue: isOverdue,
          allReturned: !isCurrentlyBorrowed,
        });
      }
    });

    this.groupedBorrows = Array.from(bookGroups.values()).sort(
      (a, b) => b.totalBorrows - a.totalBorrows
    );

    console.log('Grouped borrows:', this.groupedBorrows);

    this.mostBorrowedBooks = this.groupedBorrows.slice(0, 5).map((group) => ({
      bookTitle: group.bookTitle,
      borrowCount: group.totalBorrows,
    }));
  }

  private loadOverdueBooks(): Promise<void> {
    this.isLoadingOverdue = true;

    return new Promise((resolve, reject) => {
      this.borrowService
        .getOverdueBooks({ pageNumber: 1, pageSize: 100 })
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (response) => {
            console.log('Overdue books loaded:', response.items);
            this.overdueBooksList = response.items;
            this.overdueBooks = response.items.length;
            this.isLoadingOverdue = false;
            resolve();
          },
          error: (error) => {
            console.error('Error loading overdue books:', error);
            this.isLoadingOverdue = false;
            reject(error);
          },
        });
    });
  }

  private loadStatistics(): Promise<void> {
    this.isLoadingStats = true;

    return new Promise((resolve, reject) => {
      forkJoin({
        books: this.bookService.getBooks({ pageNumber: 1, pageSize: 1 }),
        borrows: this.borrowService.getAllBorrowedBooks({
          pageNumber: 1,
          pageSize: 1,
        }),
      })
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (results) => {
            this.totalBooks = results.books.totalCount;
            this.borrowedBooks = results.borrows.totalCount;
            this.availableBooks = this.totalBooks - this.borrowedBooks;
            this.updateMonthlyStats();
            this.isLoadingStats = false;
            resolve();
          },
          error: (error) => {
            console.error('Error loading statistics:', error);
            this.isLoadingStats = false;
            reject(error);
          },
        });
    });
  }

  private updateMonthlyStats(): void {
    const months = new Map<string, MonthlyStats>();
    const today = new Date();

    for (let i = 0; i < 6; i++) {
      const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthKey = date.toLocaleDateString('ar-SA', {
        year: 'numeric',
        month: 'long',
      });
      months.set(monthKey, {
        month: monthKey,
        borrowCount: 0,
        overdueCount: 0,
      });
    }

    this.groupedBorrows.forEach((group) => {
      group.currentBorrows.forEach((borrow) => {
        const borrowMonth = borrow.borrowDate.toLocaleDateString('ar-SA', {
          year: 'numeric',
          month: 'long',
        });
        const monthStat = months.get(borrowMonth);
        if (monthStat) monthStat.borrowCount++;
      });
    });

    this.overdueBooksList.forEach((book) => {
      const overdueMonth = new Date(book.borrowDate).toLocaleDateString(
        'ar-SA',
        { year: 'numeric', month: 'long' }
      );
      const monthStat = months.get(overdueMonth);
      if (monthStat) monthStat.overdueCount++;
    });

    this.monthlyStats = Array.from(months.values());
  }

  isOverdueRecord(record: BorrowRecord): boolean {
    if (record.statusBook === 'Returned') return false;
    const dueDate = new Date(record.dueDate);
    return dueDate < new Date();
  }

  calculateOverdueDays(dueDate: string): number {
    const due = new Date(dueDate);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - due.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  onTabChange(tab: string): void {
    this.activeTab = tab;
    switch (tab) {
      case 'all':
        this.loadAllBorrowedBooks();
        break;
      case 'overdue':
        this.loadOverdueBooks();
        break;
      case 'statistics':
        this.loadStatistics();
        break;
    }
  }

  sendReminder(bookId: number): void {
    const book = this.groupedBorrows.find((group) => group.bookId === bookId);
    if (!book || book.currentBorrows.length === 0) {
      alert('لا يمكن إرسال التذكير: لا توجد استعارات حالية');
      return;
    }

    let sentCount = 0;
    let errorCount = 0;

    book.currentBorrows.forEach((borrow) => {
      this.borrowService
        .sendReminderEmail(borrow.userName, book.bookTitle)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            sentCount++;
            if (sentCount + errorCount === book.currentBorrows.length) {
              alert(`تم إرسال ${sentCount} تذكير بنجاح`);
            }
          },
          error: () => {
            errorCount++;
            if (sentCount + errorCount === book.currentBorrows.length) {
              alert(
                `تم إرسال ${sentCount} تذكير، فشل إرسال ${errorCount} تذكير`
              );
            }
          },
        });
    });
  }

  sendOverdueNotification(borrowId: number): void {
    const book = this.overdueBooksList.find((b) => b.id === borrowId);
    if (!book) {
      alert('لا يمكن إرسال الإشعار: الكتاب غير موجود');
      return;
    }

    this.borrowService
      .sendOverdueNotification(borrowId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => alert('تم إرسال إشعار التأخير بنجاح'),
        error: (error) => {
          console.error('Failed to send overdue notification:', error);
          alert(error.message || 'حدث خطأ أثناء إرسال الإشعار');
        },
      });
  }

  getStatsCardClass(stat: string): string {
    const classes: { [key: string]: string } = {
      total: 'bg-primary',
      available: 'bg-success',
      borrowed: 'bg-warning',
      overdue: 'bg-danger',
      members: 'bg-info',
    };
    return classes[stat] || 'bg-secondary';
  }

  getStatsIcon(stat: string): string {
    const icons: { [key: string]: string } = {
      total: 'fa-books',
      available: 'fa-check-circle',
      borrowed: 'fa-book-reader',
      overdue: 'fa-clock',
      members: 'fa-users',
    };
    return icons[stat] || 'fa-chart-bar';
  }
}