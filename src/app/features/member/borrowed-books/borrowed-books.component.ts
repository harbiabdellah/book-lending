import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MemberBorrowService } from '../../../core/services/member/member-borrow.service';
import { BorrowRecord } from '../../../core/models/borrow.model';

@Component({
  selector: 'app-borrowed-books',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="container py-4">
      <h2>My Borrowed Books</h2>

      <div class="row mt-4">
        <div class="col">
          <div class="table-responsive">
            <table class="table table-striped">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Borrow Date</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let borrow of borrowings">
                  <td>
                    <div class="d-flex align-items-center">
                      <img
                        [src]="borrow.book?.coverImageUrl"
                        [alt]="borrow.book?.name"
                        class="me-2"
                        style="width: 50px; height: 75px; object-fit: cover;"
                      />
                      <div>
                        <strong>{{ borrow.book?.name }}</strong
                        ><br />
                        <small class="text-muted">{{
                          borrow.book?.author
                        }}</small>
                      </div>
                    </div>
                  </td>
                  <td>{{ borrow.borrowDate | date : 'mediumDate' }}</td>
                  <td>
                    {{ borrow.dueDate | date : 'mediumDate' }}<br />
                    <small class="text-muted" *ngIf="!borrow.isReturned">
                      {{ getRemainingDays(borrow.borrowDate) }} days remaining
                    </small>
                  </td>
                  <td>
                    <span [class]="getStatusBadgeClass(borrow)">
                      {{ getStatusText(borrow) }}
                    </span>
                  </td>
                  <td>
                    <button
                      class="btn btn-warning btn-sm"
                      *ngIf="!borrow.isReturned"
                      (click)="returnBook(borrow.id)"
                    >
                      Return Book
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Pagination -->
      <div class="d-flex justify-content-between align-items-center mt-4">
        <div>
          <select
            class="form-select"
            [(ngModel)]="pageSize"
            (change)="onPageSizeChange()"
          >
            <option [value]="10">10 per page</option>
            <option [value]="25">25 per page</option>
            <option [value]="50">50 per page</option>
          </select>
        </div>
        <nav>
          <ul class="pagination mb-0">
            <li class="page-item" [class.disabled]="currentPage === 1">
              <button class="page-link" (click)="goToPage(currentPage - 1)">
                Previous
              </button>
            </li>
            <li class="page-item">
              <span class="page-link">Page {{ currentPage }}</span>
            </li>
            <li class="page-item">
              <button class="page-link" (click)="goToPage(currentPage + 1)">
                Next
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  `,
})
export class BorrowedBooksComponent implements OnInit {
  borrowings: BorrowRecord[] = [];
  currentPage = 1;
  pageSize = 10;
  totalItems = 0;

  constructor(private memberBorrowService: MemberBorrowService) {}

  ngOnInit(): void {
    this.loadBorrowings();
  }

  loadBorrowings(): void {
    this.memberBorrowService
      .getMyBorrowings(this.currentPage, this.pageSize)
      .subscribe((response) => {
        this.borrowings = response.items;
        this.totalItems = response.totalCount;
      });
  }

  getStatusBadgeClass(borrow: BorrowRecord): string {
    if (borrow.isReturned) return 'badge bg-success';
    return this.memberBorrowService.isOverdue(borrow.borrowDate)
      ? 'badge bg-danger'
      : 'badge bg-primary';
  }

  getStatusText(borrow: BorrowRecord): string {
    if (borrow.isReturned) return 'Returned';
    return this.memberBorrowService.isOverdue(borrow.borrowDate)
      ? 'Overdue'
      : 'Active';
  }

  getRemainingDays(borrowDate: string): number {
    return this.memberBorrowService.getRemainingDays(borrowDate);
  }

  returnBook(borrowId: number): void {
    if (confirm('Are you sure you want to return this book?')) {
      this.memberBorrowService.returnBook(borrowId).subscribe(() => {
        this.loadBorrowings();
      });
    }
  }

  goToPage(page: number): void {
    if (page > 0) {
      this.currentPage = page;
      this.loadBorrowings();
    }
  }

  onPageSizeChange(): void {
    this.currentPage = 1;
    this.loadBorrowings();
  }
}
