import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MemberBookService } from '../../../core/services/member/member-book.service';
import { MemberBorrowService } from '../../../core/services/member/member-borrow.service';
import { Book } from '../../../core/models/book.model';

@Component({
  selector: 'app-borrow-book',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="container py-4">
      <h2>Borrow a Book</h2>

      <!-- Search -->
      <div class="row mb-4">
        <div class="col-md-6">
          <div class="input-group">
            <input
              type="text"
              class="form-control"
              placeholder="Search books..."
              [(ngModel)]="searchQuery"
              (keyup.enter)="onSearch()"
            />
            <button class="btn btn-primary" (click)="onSearch()">
              <i class="fas fa-search"></i> Search
            </button>
          </div>
        </div>
      </div>

      <!-- Books Grid -->
      <div class="row row-cols-1 row-cols-md-3 g-4">
        <div class="col" *ngFor="let book of books">
          <div class="card h-100">
            <img
              [src]="book.coverImageUrl"
              [alt]="book.name"
              class="card-img-top"
              style="height: 300px; object-fit: cover;"
            />
            <div class="card-body">
              <h5 class="card-title">{{ book.name }}</h5>
              <p class="card-text">
                <small class="text-muted">By {{ book.author }}</small>
              </p>
              <p class="card-text">
                {{ book.description | slice : 0 : 150 }}...
              </p>
            </div>
            <div class="card-footer bg-transparent border-top-0">
              <button
                class="btn btn-primary w-100"
                (click)="borrowBook(book.id)"
                [disabled]="!book.isAvailable"
              >
                {{ book.isAvailable ? 'Borrow Now' : 'Not Available' }}
              </button>
            </div>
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
export class BorrowBookComponent implements OnInit {
  books: Book[] = [];
  currentPage = 1;
  pageSize = 10;
  totalItems = 0;
  searchQuery = '';

  constructor(
    private memberBookService: MemberBookService,
    private memberBorrowService: MemberBorrowService
  ) {}

  ngOnInit(): void {
    this.loadBooks();
  }

  loadBooks(): void {
    this.memberBookService
      .getAvailableBooks(this.currentPage, this.pageSize, this.searchQuery)
      .subscribe((response) => {
        this.books = response.items;
        this.totalItems = response.totalCount;
      });
  }

  onSearch(): void {
    this.currentPage = 1;
    this.loadBooks();
  }

  borrowBook(bookId: number): void {
    if (
      confirm(
        'Are you sure you want to borrow this book? You will need to return it within 7 days.'
      )
    ) {
      this.memberBorrowService.borrowBook(bookId).subscribe(() => {
        alert('Book borrowed successfully!');
        this.loadBooks();
      });
    }
  }

  goToPage(page: number): void {
    if (page > 0) {
      this.currentPage = page;
      this.loadBooks();
    }
  }

  onPageSizeChange(): void {
    this.currentPage = 1;
    this.loadBooks();
  }
}
