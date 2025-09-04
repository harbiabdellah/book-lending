import { Routes } from '@angular/router';

export const ADMIN_ROUTES: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./dashboard/dashboard.component').then(
        (m) => m.DashboardComponent
      ),
  },
  {
    path: 'borrowings',
    loadComponent: () =>
      import('./manage-borrowing/manage-borrowing.component').then(
        (m) => m.ManageBorrowingComponent
      ),
  },
];
