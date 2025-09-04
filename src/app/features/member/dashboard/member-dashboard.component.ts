import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-member-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="container py-4">
      <h2>Member Dashboard</h2>

      <div class="row mt-4">
        <div class="col-md-3">
          <div class="card bg-primary text-white mb-4">
            <div class="card-body">
              <h5>My Borrowed Books</h5>
              <a routerLink="/member/borrowed-books" class="btn btn-light mt-2"
                >View All</a
              >
            </div>
          </div>
        </div>

        <div class="col-md-3">
          <div class="card bg-success text-white mb-4">
            <div class="card-body">
              <h5>Borrow a Book</h5>
              <a routerLink="/member/borrow" class="btn btn-light mt-2"
                >Browse Books</a
              >
            </div>
          </div>
        </div>

        <div class="col-md-3">
          <div class="card bg-warning text-white mb-4">
            <div class="card-body">
              <h5>Return Books</h5>
              <a routerLink="/member/return" class="btn btn-light mt-2"
                >Return Books</a
              >
            </div>
          </div>
        </div>

        <div class="col-md-3">
          <div class="card bg-info text-white mb-4">
            <div class="card-body">
              <h5>My Profile</h5>
              <a routerLink="/member/profile" class="btn btn-light mt-2"
                >View Profile</a
              >
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class MemberDashboardComponent implements OnInit {
  constructor() {}

  ngOnInit(): void {}
}
