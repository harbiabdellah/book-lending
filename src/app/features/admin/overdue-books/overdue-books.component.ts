import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { BorrowService } from '../../../core/services/borrow.service';
import { BorrowRecord } from '../../../core/models/borrow.model';

@Component({
  selector: 'app-overdue-books',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './overdue-books.component.html',
  styleUrls: ['./overdue-books.component.scss'],
})
export class OverdueBooksComponent implements OnInit, OnDestroy {
  overdueBooks: BorrowRecord[] = [];
  isLoading = true;
  selectedRecord: BorrowRecord | null = null;

  private destroy$ = new Subject<void>();

  returningBook: BorrowRecord | null = null;
  errorMessage: string = '';

  constructor(private borrowService: BorrowService) {}

  ngOnInit(): void {
    this.loadOverdueBooks();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  returnBook(record: BorrowRecord): void {
    if (!record?.user?.id || !record.borrowDate) {
      console.error('Missing required data for return:', { record });
      alert('لا يمكن إرجاع الكتاب: بيانات غير مكتملة');
      return;
    }

    this.returningBook = record;

    console.log('Returning book:', {
      bookId: record.bookId,
      userId: record.user.id,
      borrowDate: record.borrowDate,
    });

    this.borrowService
      .returnBook(record.bookId, record.user.id, record.borrowDate)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          console.log('Return book response:', response);
          if (response.success) {
            this.overdueBooks = this.overdueBooks.filter(
              (b) => b.id !== record.id
            );
            alert(response.message || 'تم إرجاع الكتاب بنجاح');
          } else {
            alert(response.message || 'حدث خطأ أثناء إرجاع الكتاب');
          }
          this.returningBook = null;
        },
        error: (error) => {
          console.error('Error returning book:', error);
          alert(error.message || 'حدث خطأ أثناء إرجاع الكتاب');
          this.returningBook = null;
        },
      });
  }

  loadOverdueBooks(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.borrowService
      .getOverdueBooks({ pageNumber: 1, pageSize: 50 })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.overdueBooks = response.items;
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading overdue books:', error);
          this.isLoading = false;
          this.errorMessage =
            'حدث خطأ أثناء تحميل الكتب المتأخرة. يرجى المحاولة مرة أخرى.';
        },
      });
  }

  // ==== دوال السلامة للتأكد من وجود بيانات المستخدم والكتاب ====
  getValidRecords(): BorrowRecord[] {
    return this.overdueBooks.filter(
      (record) => record?.user?.id && record?.book?.name
    );
  }

  sendReminder(record: BorrowRecord): void {
    if (!record?.user?.email || !record?.book?.name) {
      console.error('Cannot send reminder: incomplete data', record);
      alert('لا يمكن إرسال تذكير: البيانات غير مكتملة');
      return;
    }

    this.selectedRecord = record;
    // محاكاة إرسال الإشعار
    setTimeout(() => {
      alert(
        `تم إرسال تذكير إلى: ${record.user?.email}\nالرسالة: يرجى إرجاع الكتاب "${record.book?.name}"`
      );
      this.selectedRecord = null;
    }, 1000);
  }

  sendRemindersToAll(): void {
    const validRecords = this.getValidRecords();
    if (validRecords.length === 0) return;

    if (confirm(`هل تريد إرسال تذكير لجميع ${validRecords.length} عضو؟`)) {
      validRecords.forEach((record) => {
        if (record.user?.email && record.book?.name) {
          this.sendReminder(record);
        }
      });
      alert('تم بدء إرسال التذكيرات لجميع الأعضاء');
    }
  }

  getDaysOverdue(dueDate: string): number {
    if (!dueDate) return 0;
    const due = new Date(dueDate);
    const today = new Date();
    const diffTime = today.getTime() - due.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  getOverdueSeverity(days: number): string {
    if (days <= 3) return 'warning';
    if (days <= 7) return 'danger';
    return 'critical';
  }

  getOverdueBadgeClass(days: number): string {
    const severity = this.getOverdueSeverity(days);
    const classes: { [key: string]: string } = {
      warning: 'bg-warning',
      danger: 'bg-danger',
      critical: 'bg-dark',
    };
    return classes[severity] || 'bg-secondary';
  }

  getCriticalOverdueCount(): number {
    return this.getValidRecords().filter(
      (record) => record.dueDate && this.getDaysOverdue(record.dueDate) > 7
    ).length;
  }

  getUniqueUsers(): { id: string; email?: string; username?: string }[] {
    const uniqueUsers = new Map<
      string,
      { id: string; email?: string; username?: string }
    >();
    this.getValidRecords().forEach((record) => {
      if (record.user?.id && !uniqueUsers.has(record.user.id)) {
        uniqueUsers.set(record.user.id, {
          id: record.user.id,
          email: record.user.email,
          username: record.user.username,
        });
      }
    });
    return Array.from(uniqueUsers.values());
  }

  getUsersWithMultipleOverdue(): {
    userId: string;
    count: number;
    user?: any;
  }[] {
    const userCounts = new Map<string, number>();
    this.getValidRecords().forEach((record) => {
      if (record.user?.id) {
        userCounts.set(
          record.user.id,
          (userCounts.get(record.user.id) || 0) + 1
        );
      }
    });

    return Array.from(userCounts.entries())
      .filter(([_, count]) => count > 1)
      .map(([userId, count]) => ({
        userId,
        count,
        user: this.getValidRecords().find((r) => r.user?.id === userId)?.user,
      }));
  }

  getAverageOverdueDays(): number {
    const validRecords = this.getValidRecords();
    if (validRecords.length === 0) return 0;
    const totalDays = validRecords.reduce(
      (sum, record) => sum + this.getDaysOverdue(record.dueDate),
      0
    );
    return Math.round(totalDays / validRecords.length);
  }

  getMaxOverdueDays(): number {
    const validRecords = this.getValidRecords();
    if (validRecords.length === 0) return 0;
    return Math.max(
      ...validRecords.map((record) => this.getDaysOverdue(record.dueDate))
    );
  }

  getTotalOverdueDays(): number {
    return this.getValidRecords().reduce(
      (sum, record) => sum + this.getDaysOverdue(record.dueDate),
      0
    );
  }
}
