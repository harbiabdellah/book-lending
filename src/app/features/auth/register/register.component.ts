import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss'
})
export class RegisterComponent implements OnInit {
  registerForm: FormGroup;
  isLoading = false;
  errorMessages: string[] = [];
  successMessage = '';
  showPassword = false;

  // متغيرات لتتبع الأخطاء المحددة
  emailError = '';
  phoneError = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.registerForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [
        Validators.required,
        Validators.minLength(6),
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      ]],
      phoneNumber: ['', [
        Validators.required,
        Validators.pattern(/^\+?[1-9]\d{1,14}$/)
      ]]
    });
  }

  ngOnInit(): void {
    if (this.authService.isLoggedIn()) {
      this.redirectBasedOnRole();
    }
  }

  onSubmit(): void {
    if (this.registerForm.valid) {
      this.isLoading = true;
      this.errorMessages = [];
      this.emailError = '';
      this.phoneError = '';
      this.successMessage = '';

      this.authService.register(this.registerForm.value).subscribe({
        next: (response) => {
          this.isLoading = false;
          this.successMessage = 'Account created successfully! You can now log in.';

          setTimeout(() => {
            this.router.navigate(['/auth/login']);
          }, 2000);
        },
        error: (error: HttpErrorResponse) => {
          this.isLoading = false;
          
          // معالجة الأخطاء من الخادم
          if (error.status === 200 && error.error && Array.isArray(error.error)) {
            // حالة خاصة: الخادم يعيد status 200 مع رسائل خطأ في body
            this.errorMessages = error.error;
            this.processSpecificErrors(error.error);
          } else if (error.error && Array.isArray(error.error)) {
            // حالة أخرى: الخادم يعيد رسائل خطأ في body
            this.errorMessages = error.error;
            this.processSpecificErrors(error.error);
          } else if (error.error && typeof error.error === 'object') {
            // معالجة أخطاء نموذجية من ASP.NET
            if (error.error.errors) {
              const allErrors: string[] = [];
              Object.keys(error.error.errors).forEach(key => {
                if (Array.isArray(error.error.errors[key])) {
                  allErrors.push(...error.error.errors[key]);
                }
              });
              this.errorMessages = allErrors;
              this.processSpecificErrors(allErrors);
            } else {
              this.errorMessages = ['An error occurred while creating the account'];
            }
          } else {
            this.errorMessages = ['An error occurred while creating the account'];
          }
        }
      });
    } else {
      // إذا كان النموذج غير صالح، نتحقق من جميع الحقول
      this.markFormGroupTouched();
    }
  }

  private processSpecificErrors(errors: string[]): void {
    errors.forEach(error => {
      const errorLower = error.toLowerCase();
      
      if (errorLower.includes('email') || errorLower.includes('بريد')) {
        this.emailError = error;
        this.registerForm.get('email')?.setErrors({ 'duplicate': true });
      }
      
      if (errorLower.includes('phone') || errorLower.includes('هاتف') || errorLower.includes('رقم')) {
        this.phoneError = error;
        this.registerForm.get('phoneNumber')?.setErrors({ 'duplicate': true });
      }
    });
  }

  private markFormGroupTouched(): void {
    Object.keys(this.registerForm.controls).forEach(key => {
      const control = this.registerForm.get(key);
      control?.markAsTouched();
    });
  }

  private redirectBasedOnRole(): void {
    if (this.authService.isAdmin()) {
      this.router.navigate(['/admin/dashboard']);
    } else {
      this.router.navigate(['/member/profile']);
    }
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  get passwordErrors(): string[] {
    const errors = [];
    const password = this.registerForm.get('password');

    if (password?.errors?.['minlength']) {
      errors.push('Password must be at least 6 characters long');
    }
    if (password?.errors?.['pattern']) {
      errors.push('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character');
    }

    return errors;
  }

  // دالة مساعدة للتحقق من وجود خطأ في حقل معين
  hasError(field: string, errorType: string): boolean {
    const control = this.registerForm.get(field);
    return control?.hasError(errorType) && (control?.touched || control?.dirty) || false;
  }

  // إعادة تعيين الأخطاء عند تغيير القيمة
  onFieldChange(field: string): void {
    const control = this.registerForm.get(field);
    if (control?.errors?.['duplicate']) {
      control.setErrors(null);
      this.emailError = '';
      this.phoneError = '';
    }
  }
}