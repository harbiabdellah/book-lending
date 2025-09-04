import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { BookListComponent } from './book-list/book-list.component';

import { BookDetailsComponent } from './book-details/book-details.component';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    RouterModule.forChild([
      { path: '', component: BookListComponent },
      { path: ':id', component: BookDetailsComponent }
    ]),
    BookListComponent,
    BookDetailsComponent
  ],
  declarations: [
    BookDetailsComponent
  ]
})
export class BooksModule { }