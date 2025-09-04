import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminBorrowService } from '../../../core/services/admin/admin-borrow.service';
import { BorrowRecord } from '../../../core/models/borrow.model';

@Component({
  selector: 'app-manage-borrowing',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="container py-4">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <h2>Manage Borrowing</h2>
        <div class="d-flex gap-2">
          <button class="btn btn-outline-primary" (click)="loadBorrowings()">
            <i class="fas fa-sync-alt"></i> Refresh
          </button>
          <button class="btn btn-primary" (click)="exportData()">
            <i class="fas fa-file-export"></i> Export
          </button>
        </div>
      </div>

      <!-- Statistics -->
      <div class="row mb-4">
        <div class="col-md-4">
          <div class="card bg-primary text-white">
            <div class="card-body">
              <h5>Total Borrowings</h5>
              <h3>{{ statistics?.totalBorrowings || 0 }}</h3>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="card bg-success text-white">
            <div class="card-body">
              <h5>Active Borrowings</h5>
              <h3>{{ statistics?.activeBorrowings || 0 }}</h3>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="card bg-danger text-white">
            <div class="card-body">
              <h5>Overdue Borrowings</h5>
              <h3>{{ statistics?.overdueBorrowings || 0 }}</h3>
            </div>
          </div>
        </div>
      </div>

      <!-- Borrowings Table -->
      <div class="card">
        <div class="card-body">
          <div class="table-responsive">
            <table class="table table-striped">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Member</th>
                  <th>Borrow Date</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let record of borrowings">
                  <td>
                    <div class="d-flex align-items-center gap-2">
                      <img
                        [src]="record.book?.coverImageUrl"
                        [alt]="record.book?.name"
                        class="img-thumbnail"
                        style="width: 50px; height: 75px; object-fit: cover;"
                      />
                      <div>
                        <strong>{{ record.book?.name }}</strong
                        ><br />
                        <small class="text-muted">{{
                          record.book?.author
                        }}</small>
                      </div>
                    </div>
                  </td>
                  <td>{{ record.user?.username }}</td>
                  <td>{{ record.borrowDate | date : 'medium' }}</td>
                  <td>{{ record.dueDate | date : 'medium' }}</td>
                  <td>
                    <span [class]="getStatusBadgeClass(record)">
                      {{ getStatusText(record) }}
                    </span>
                  </td>
                  <td>
                    <div class="btn-group">
                      <button
                        class="btn btn-sm btn-success"
                        *ngIf="!record.isApproved"
                        (click)="approveBorrowing(record.id)"
                      >
                        <i class="fas fa-check"></i>
                      </button>
                      <button
                        class="btn btn-sm btn-danger"
                        *ngIf="!record.isApproved"
                        (click)="rejectBorrowing(record.id)"
                      >
                        <i class="fas fa-times"></i>
                      </button>
                      <button
                        class="btn btn-sm btn-warning"
                        *ngIf="record.isApproved && !record.isReturned"
                        (click)="forceReturn(record.id)"
                      >
                        Force Return
                      </button>
                    </div>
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
  styles: [
    `
      .status-badge {
        padding: 0.25rem 0.5rem;
        border-radius: 0.25rem;
        font-size: 0.875rem;
      }
    `,
  ],
})
export class ManageBorrowingComponent implements OnInit {
  borrowings: BorrowRecord[] = [];
  statistics: any = {};
  currentPage = 1;
  pageSize = 10;
  totalItems = 0;

  constructor(private adminBorrowService: AdminBorrowService) {}

  ngOnInit(): void {
    this.loadBorrowings();
    this.loadStatistics();
  }

  loadBorrowings(): void {
    this.adminBorrowService
      .getAllBorrowings(this.currentPage, this.pageSize)
      .subscribe((response) => {
        this.borrowings = response.items;
        this.totalItems = response.totalCount;
      });
  }

  loadStatistics(): void {
    this.adminBorrowService.getBorrowingStatistics().subscribe((stats) => {
      this.statistics = stats;
    });
  }

  getStatusBadgeClass(record: BorrowRecord): string {
    if (!record.isApproved) return 'badge bg-warning';
    if (record.isReturned) return 'badge bg-success';
    if (new Date(record.dueDate) < new Date()) return 'badge bg-danger';
    return 'badge bg-info';
  }

  getStatusText(record: BorrowRecord): string {
    if (!record.isApproved) return 'Pending';
    if (record.isReturned) return 'Returned';
    if (new Date(record.dueDate) < new Date()) return 'Overdue';
    return 'Active';
  }

  approveBorrowing(id: number): void {
    this.adminBorrowService.approveBorrowing(id).subscribe(() => {
      this.loadBorrowings();
    });
  }

  rejectBorrowing(id: number): void {
    const reason = prompt('Enter rejection reason:');
    if (reason) {
      this.adminBorrowService.rejectBorrowing(id, reason).subscribe(() => {
        this.loadBorrowings();
      });
    }
  }

  forceReturn(id: number): void {
    if (confirm('Are you sure you want to force return this book?')) {
      this.adminBorrowService.forceBorrowingReturn(id).subscribe(() => {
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

  exportData(): void {
    // Implement export functionality
  }
}
