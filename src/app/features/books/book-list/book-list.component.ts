import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { BookService } from '../../../core/services/book.service';
import { Book } from '../../../core/models/book.model';

@Component({
  selector: 'app-book-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './book-list.component.html',
  styleUrl: './book-list.component.scss'
})
export class BookListComponent implements OnInit, OnDestroy {
  books: Book[] = [];
  filteredBooks: Book[] = [];
  isLoading = true;
  currentPage = 1;
  totalBooks = 0;
  booksPerPage = 12;
  searchTerm = '';
  
  private destroy$ = new Subject<void>();

  constructor(private bookService: BookService) {}

  ngOnInit(): void {
    this.loadBooks();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadBooks(): void {
    this.isLoading = true;
    this.bookService.getBooks({ pageNumber: this.currentPage, pageSize: this.booksPerPage })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.books = response.items;
          this.filteredBooks = response.items;
          this.totalBooks = response.totalCount;
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading books:', error);
          this.isLoading = false;
        }
      });
  }

  onSearch(): void {
    if (this.searchTerm.trim()) {
      this.filteredBooks = this.books.filter(book =>
        book.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        book.author.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        book.description.toLowerCase().includes(this.searchTerm.toLowerCase())
      );
    } else {
      this.filteredBooks = this.books;
    }
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadBooks();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  get totalPages(): number {
    return Math.ceil(this.totalBooks / this.booksPerPage);
  }
}