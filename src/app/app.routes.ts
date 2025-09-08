import { Routes } from '@angular/router';
import { AuthGuard } from './core/interceptors/auth.guard';
import { AdminGuard } from './core/interceptors/admin.guard';

import { NotFoundComponent } from './shared/components/not-found/not-found.component';


export const routes: Routes = [
  { 
    path: '', 
    loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent) 
  },
  { 
    path: 'auth/login', 
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent) 
  },
  { 
    path: 'auth/register', 
    loadComponent: () => import('./features/auth/register/register.component').then(m => m.RegisterComponent) 
  },
  { 
    path: 'books', 
    loadComponent: () => import('./features/books/book-list/book-list.component').then(m => m.BookListComponent),
    canActivate: [AuthGuard]
  },
  { 
    path: 'books/:id', 
    loadComponent: () => import('./features/books/book-details/book-details.component').then(m => m.BookDetailsComponent),
    canActivate: [AuthGuard]
  },
  { 
  path: 'admin/dashboard', 
      loadChildren: () => import('./features/admin/admin.routes').then(m => m.ADMIN_ROUTES),
    canActivate: [AuthGuard, AdminGuard]
  },
  { 
  path: 'admin/books', 
  loadComponent: () => import('./features/admin/books/books.component').then(m => m.BooksComponent),
  canActivate: [AuthGuard, AdminGuard]
},
{ 
  path: 'admin/overdue-books', 
  loadComponent: () => import('./features/admin/overdue-books/overdue-books.component').then(m => m.OverdueBooksComponent),
  canActivate: [AuthGuard, AdminGuard]
},
  { 
  path: 'member/profile', 
      loadChildren: () => import('./features/member/member.routes').then(m => m.MEMBER_ROUTES),
    canActivate: [AuthGuard]
  },
  {path: '**', component: NotFoundComponent }

];