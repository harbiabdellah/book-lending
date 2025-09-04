// src/app/core/models/user.model.ts
export interface User {
  id?: string;
  username: string;
  email: string;
  phoneNumber?: string;
  role?: string;
  isActive?: boolean;
  avatarUrl?: string;
  createdAt?: Date;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  phoneNumber: string;
}

export interface AuthResponse {
  token: string;
  user: User;
  expiration?: string;
}
