// src/app/core/models/notification.model.ts
export interface NotificationRequest {
  userId: string;
  subject: string;
  message: string;
  email: string;
}
