import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { BookService } from '../../../core/services/book.service';
import { Book, BookRequest } from '../../../core/models/book.model';

import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-admin-books',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, ReactiveFormsModule],
  templateUrl: './books.component.html',
  styleUrls: ['./books.component.scss']
})
export class BooksComponent implements OnInit, OnDestroy {
  books: Book[] = [];
  filteredBooks: Book[] = [];
  isLoading = true;
  isAdding = false;
  isEditing = false;
  currentBook: Book | null = null;
  searchTerm = '';
  
  bookForm: FormGroup;
  
  private destroy$ = new Subject<void>();

  constructor(
    private bookService: BookService,
      private route: ActivatedRoute,  
    private fb: FormBuilder
  ) {
    this.bookForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      author: ['', [Validators.required]],
      isbn: ['', [Validators.required]],
      publishedYear: ['', [Validators.required, Validators.min(1000), Validators.max(new Date().getFullYear())]],
      quantity: ['', [Validators.required, Validators.min(0)]],
      description: [''],
      coverImageUrl: ['']
    });
  }

   ngOnInit(): void {
    this.loadBooks();

    // لو جاي من الداشبورد نفتح فورم الإضافة تلقائي
    this.route.queryParams.subscribe(params => {
      if (params['action'] === 'add') {
        this.openAddForm();
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadBooks(): void {
    this.isLoading = true;
    this.bookService.getBooks({ pageNumber: 1, pageSize: 50 })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.books = response.items;
          this.filteredBooks = response.items;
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
        book.isbn.toLowerCase().includes(this.searchTerm.toLowerCase())
      );
    } else {
      this.filteredBooks = this.books;
    }
  }

  openAddForm(): void {
    this.isAdding = true;
    this.isEditing = false;
    this.currentBook = null;
    this.bookForm.reset();
  }

  openEditForm(book: Book): void {
    this.isEditing = true;
    this.isAdding = false;
    this.currentBook = book;
    
    this.bookForm.patchValue({
      name: book.name,
      author: book.author,
      isbn: book.isbn,
      publishedYear: book.publishedYear,
      quantity: book.quantity,
      description: book.description,
      coverImageUrl: book.coverImageUrl
    });
  }

  closeForm(): void {
    this.isAdding = false;
    this.isEditing = false;
    this.currentBook = null;
    this.bookForm.reset();
  }

  onSubmit(): void {
    if (this.bookForm.valid) {
      const bookData: BookRequest = this.bookForm.value;
      
      if (this.isEditing && this.currentBook) {
        this.updateBook(this.currentBook.id, bookData);
      } else {
        this.addBook(bookData);
      }
    }
  }

  private addBook(bookData: BookRequest): void {
    this.bookService.createBook(bookData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.closeForm();
          this.loadBooks();
          alert('Book added successfully');
        },
        error: (error) => {
          console.error('Error adding book:', error);
          alert('Error adding book');
        }
      });
  }

  private updateBook(bookId: number, bookData: BookRequest): void {
    this.bookService.updateBook(bookId, bookData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.closeForm();
          this.loadBooks();
          alert('Book updated successfully');
        },
        error: (error) => {
          console.error('Error updating book:', error);
          alert('An error occurred while updating the book');
        }
      });
  }

  deleteBook(book: Book): void {
    if (confirm(`Are you sure you want to delete the book "${book.name}"?`)) {
      this.bookService.deleteBook(book.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.loadBooks();
            alert('Book deleted successfully');
          },
          error: (error) => {
            console.error('Error deleting book:', error);
            alert('An error occurred while deleting the book');
          }
        });
    }
  }

  toggleBookStatus(book: Book): void {
    const updateData: BookRequest = {
      name: book.name,
      author: book.author,
      isbn: book.isbn,
      publishedYear: book.publishedYear,
      quantity: book.quantity,
      description: book.description,
      coverImageUrl: book.coverImageUrl
    };

    this.bookService.updateBook(book.id, updateData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadBooks();
          alert('Book status updated successfully');
        },
        error: (error) => {
          console.error('Error toggling book status:', error);
          alert('An error occurred while updating the book status');
        }
      });
  }
  get currentYear(): number {
  return new Date().getFullYear();
}
}