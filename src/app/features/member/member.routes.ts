import { Routes } from '@angular/router';

export const MEMBER_ROUTES: Routes = [
  { path: '', redirectTo: 'profile', pathMatch: 'full' },
  {
    path: 'profile',
    loadComponent: () =>
      import('./profile/profile.component').then((m) => m.ProfileComponent),
  },
  {
    path: 'borrowings',
    loadComponent: () =>
      import('./profile/member-borrowings.component').then(
        (m) => m.MemberBorrowingsComponent
      ),
  },
];
