import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth.service';
import { BookService } from '../services/book.service';
import { BorrowService } from '../services/borrow.service';

@NgModule({
  declarations: [],
  imports: [
    CommonModule
  ],
  providers: [
    AuthService,
    BookService,
    BorrowService
    // ❌ Don't put interceptor here
  ]
})
export class CoreModule { }
