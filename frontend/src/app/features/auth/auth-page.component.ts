/**
 * FindSpot — Auth Page (Login/Register/OTP Verification)
 */

import { Component, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

import { ApiService } from '../../core/services/api.service';
import { ButtonComponent, InputComponent } from '../../shared/components';

type AuthMode = 'login' | 'register' | 'verify-otp';

@Component({
  selector: 'fs-auth-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, ButtonComponent, InputComponent],
  template: `
    <div class="auth-page">
      <div class="auth-container">
        <!-- Brand Header -->
        <header class="auth-header">
          <div class="auth-logo" aria-hidden="true">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              <circle cx="24" cy="24" r="20" fill="var(--color-brand)"/>
              <path d="M24 10c-7.7 0-14 6.3-14 14s6.3 14 14 14 14-6.3 14-14S31.7 10 24 10z" fill="white"/>
              <path d="M24 14v10M19 19h10" stroke="var(--color-brand)" stroke-width="2.5" stroke-linecap="round"/>
            </svg>
          </div>
          <h1 class="auth-title">{{ getTitle() }}</h1>
          <p class="auth-subtitle">{{ getSubtitle() }}</p>
        </header>

        <!-- Form -->
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="auth-form">
          <div class="form-section">
            @if (mode() === 'register') {
              <fs-input
                label="Username"
                placeholder="local_explorer"
                formControlName="username"
                [required]="true"
                [error]="usernameError()"
                [hint]="'3–30 characters, letters/numbers/underscore'"
              />

              <fs-input
                label="Phone (optional)"
                placeholder="+91 98765 43210"
                formControlName="phone"
                [hint]="'With country code, e.g., +91 98765 43210'"
              />
            }

            <fs-input
              label="Email"
              type="email"
              placeholder="you@example.com"
              formControlName="email"
              [required]="true"
              [error]="emailError()"
            />

            @if (mode() !== 'verify-otp') {
              <fs-input
                label="Password"
                type="password"
                placeholder="••••••••"
                formControlName="password"
                [required]="true"
                [error]="passwordError()"
                [hint]="mode() === 'register' ? 'At least 8 characters' : ''"
              />

              @if (mode() === 'register') {
                <fs-input
                  label="Confirm Password"
                  type="password"
                  placeholder="••••••••"
                  formControlName="confirmPassword"
                  [required]="true"
                  [error]="confirmPasswordError()"
                />
              }
            } @else {
              <fs-input
                label="OTP Code"
                type="text"
                placeholder="123456"
                formControlName="otpCode"
                [required]="true"
                [error]="otpCodeError()"
                [hint]="'Enter the 6-digit code sent to your email'"
              />
            }
          </div>

          @if (authError()) {
            <div class="auth-error" role="alert">{{ authError() }}</div>
          }

          <fs-button
            variant="primary"
            type="submit"
            [fullWidth]="true"
            size="lg"
            [loading]="submitting()"
            [disabled]="form.invalid || submitting()"
          >
            {{ getSubmitButtonText() }}
          </fs-button>

          @if (mode() === 'verify-otp') {
            <div class="resend-section">
              <p>Didn't receive the code?</p>
              <button
                type="button"
                class="btn-link"
                (click)="resendOtp()"
                [disabled]="resendingOtp()"
              >
                {{ resendingOtp() ? 'Sending...' : 'Resend OTP' }}
              </button>
            </div>
          }
        </form>

        <!-- Switch Mode -->
        @if (mode() !== 'verify-otp') {
          <div class="auth-switch">
            <span>{{ mode() === 'login' ? "Don't have an account?" : 'Already have an account?' }}</span>
            <button
              type="button"
              class="btn-link"
              (click)="toggleMode()"
            >
              {{ mode() === 'login' ? 'Sign Up' : 'Sign In' }}
            </button>
          </div>
        }

        <!-- Demo Credentials Hint -->
        @if (!authService.isAuthenticated()) {
          <details class="demo-hint">
            <summary>Demo Credentials</summary>
            <div class="demo-creds">
              <div class="demo-user">
                <strong>Admin:</strong> admin@findspot.local / Admin@FindSpot2026!
              </div>
              <div class="demo-user">
                <strong>User:</strong> demo@findspot.local / Demo@FindSpot2026!
              </div>
            </div>
          </details>
        }
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background: var(--color-neutral-50);
    }

    .auth-container {
      width: 100%;
      max-width: 420px;
      background: white;
      border-radius: 24px;
      padding: 40px;
      box-shadow: var(--shadow-lg);
      border: 1px solid var(--color-neutral-200);
    }

    .auth-header { text-align: center; margin-bottom: 32px; }

    .auth-logo { margin-bottom: 16px; }

    .auth-title {
      font-size: 1.75rem;
      font-weight: 700;
      margin: 0 0 8px;
      color: var(--color-neutral-950);
    }

    .auth-subtitle {
      color: var(--color-neutral-500);
      margin: 0;
      font-size: 1rem;
    }

    .auth-form { display: flex; flex-direction: column; gap: 20px; }

    .form-section { display: flex; flex-direction: column; gap: 16px; }

    .auth-error {
      padding: 12px 16px;
      background: var(--color-error-light);
      color: var(--color-error);
      border-radius: 10px;
      font-size: 0.875rem;
      text-align: center;
    }

    .resend-section {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-top: 16px;
      color: var(--color-neutral-600);
      font-size: 0.875rem;
    }

    .auth-switch {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-top: 8px;
      color: var(--color-neutral-600);
      font-size: 0.9375rem;
    }

    .btn-link {
      background: none;
      border: none;
      color: var(--color-brand);
      font-weight: 600;
      cursor: pointer;
      padding: 0;
      font-size: inherit;
      font-family: inherit;
      &:hover { text-decoration: underline; }
    }

    .demo-hint {
      margin-top: 24px;
      padding: 16px;
      background: var(--color-neutral-50);
      border-radius: 12px;
      border: 1px solid var(--color-neutral-200);
      font-size: 0.8125rem;
    }

    .demo-hint summary {
      cursor: pointer;
      font-weight: 600;
      color: var(--color-neutral-700);
      margin-bottom: 8px;
    }

    .demo-creds { display: flex; flex-direction: column; gap: 8px; }
    .demo-user { font-family: monospace; font-size: 0.75rem; color: var(--color-neutral-600); }
    .demo-user strong { color: var(--color-neutral-900); }

    @media (max-width: 480px) {
      .auth-container { padding: 24px; border-radius: 16px; }
    }
  `],
})
export class AuthPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  public readonly authService = this.api; // expose for template

  mode = signal<AuthMode>('login');
  form!: FormGroup;
  submitting = signal(false);
  resendingOtp = signal(false);
  authError = signal<string>('');

  ngOnInit(): void {
    this.initForm();
    this.updateValidators();
  }

  private initForm(): void {
    this.form = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30), Validators.pattern(/^[a-zA-Z0-9_]+$/)]],
      email: ['', [Validators.required, Validators.email]],
      phone: [''],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirmPassword: ['', Validators.required],
      otpCode: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    }, { validators: this.passwordsMatch });
  }

  private passwordsMatch(group: FormGroup) {
    const pass = group.get('password')?.value;
    const confirm = group.get('confirmPassword')?.value;
    return pass === confirm ? null : { mismatch: true };
  }

  toggleMode(): void {
    this.mode.update(m => m === 'login' ? 'register' : 'login');
    this.authError.set('');
    this.form.reset();
    this.updateValidators();
  }

  private updateValidators(): void {
    const mode = this.mode();

    // Username - only required in register mode
    const usernameCtrl = this.form.get('username');
    if (mode === 'register') {
      usernameCtrl?.setValidators([Validators.required, Validators.minLength(3), Validators.maxLength(30), Validators.pattern(/^[a-zA-Z0-9_]+$/)]);
    } else {
      usernameCtrl?.clearValidators();
    }
    usernameCtrl?.updateValueAndValidity({ emitEvent: false });

    // Password - minLength only for register
    const passwordCtrl = this.form.get('password');
    if (mode === 'register') {
      passwordCtrl?.setValidators([Validators.required, Validators.minLength(8), Validators.maxLength(72)]);
    } else {
      passwordCtrl?.setValidators([Validators.required]);
    }
    passwordCtrl?.updateValueAndValidity({ emitEvent: false });

    // Confirm password - only in register
    const confirmCtrl = this.form.get('confirmPassword');
    if (mode === 'register') {
      confirmCtrl?.setValidators([Validators.required]);
    } else {
      confirmCtrl?.clearValidators();
    }
    confirmCtrl?.updateValueAndValidity({ emitEvent: false });

    // OTP code - only in verify-otp mode
    const otpCtrl = this.form.get('otpCode');
    if (mode === 'verify-otp') {
      otpCtrl?.setValidators([Validators.required, Validators.pattern(/^\d{6}$/)]);
    } else {
      otpCtrl?.clearValidators();
    }
    otpCtrl?.updateValueAndValidity({ emitEvent: false });

    // Update form-level validator
    this.form.updateValueAndValidity({ emitEvent: false });
  }

  getTitle(): string {
    switch (this.mode()) {
      case 'login': return 'Welcome back';
      case 'register': return 'Join FindSpot';
      case 'verify-otp': return 'Verify your email';
    }
  }

  getSubtitle(): string {
    switch (this.mode()) {
      case 'login': return 'Sign in to discover local places';
      case 'register': return 'Create an account to start exploring';
      case 'verify-otp': return 'We\'ve sent a 6-digit code to your email';
    }
  }

  getSubmitButtonText(): string {
    switch (this.mode()) {
      case 'login': return 'Sign In';
      case 'register': return 'Create Account';
      case 'verify-otp': return 'Verify & Continue';
    }
  }

  onSubmit(): void {
    if (this.form.invalid || this.submitting()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.submitting.set(true);
    this.authError.set('');

    const { confirmPassword, ...data } = this.form.value;

    let request: any;
    switch (this.mode()) {
      case 'login':
        request = this.api.login({ email: data.email, password: data.password });
        break;
      case 'register':
        request = this.api.register({
          email: data.email,
          username: data.username,
          phone: data.phone,
          password: data.password,
        });
        break;
      case 'verify-otp':
        request = this.api.verifyOtp({ email: data.email, otpCode: data.otpCode });
        break;
    }

    request.subscribe({
      next: (response: any) => {
        this.submitting.set(false);
        if (this.mode() === 'register') {
          // After registration, switch to OTP verification mode
          this.mode.set('verify-otp');
          this.form.patchValue({ email: data.email });
          this.authError.set('');
          this.updateValidators();
        } else {
          this.router.navigate(['/']);
        }
      },
      error: (err: any) => {
        this.submitting.set(false);
        this.authError.set(err.message || 'Authentication failed');
      },
    });
  }

  resendOtp(): void {
    const email = this.form.get('email')?.value;
    if (!email) return;

    this.resendingOtp.set(true);
    this.api.resendOtp({ email }).subscribe({
      next: () => {
        this.resendingOtp.set(false);
        this.authError.set('OTP resent! Check your email.');
      },
      error: err => {
        this.resendingOtp.set(false);
        this.authError.set(err.message || 'Failed to resend OTP');
      },
    });
  }

  // Validation helpers
  usernameError = computed(() => {
    const c = this.form.get('username');
    if (c?.touched && c?.errors) {
      if (c.errors['required']) return 'Username is required';
      if (c.errors['minlength']) return 'At least 3 characters';
      if (c.errors['maxlength']) return 'Max 30 characters';
      if (c.errors['pattern']) return 'Letters, numbers, underscore only';
    }
    return '';
  });

  emailError = computed(() => {
    const c = this.form.get('email');
    if (c?.touched && c?.errors) {
      if (c.errors['required']) return 'Email is required';
      if (c.errors['email']) return 'Invalid email format';
    }
    return '';
  });

  passwordError = computed(() => {
    const c = this.form.get('password');
    if (c?.touched && c?.errors) {
      if (c.errors['required']) return 'Password is required';
      if (c.errors['minlength']) return 'At least 8 characters';
      if (c.errors['maxlength']) return 'Max 72 characters';
    }
    return '';
  });

  confirmPasswordError = computed(() => {
    const c = this.form.get('confirmPassword');
    if (c?.touched && c?.errors) {
      if (c.errors['required']) return 'Please confirm password';
    }
    if (this.form.errors?.['mismatch'] && this.form.get('confirmPassword')?.touched) {
      return 'Passwords do not match';
    }
    return '';
  });

  otpCodeError = computed(() => {
    const c = this.form.get('otpCode');
    if (c?.touched && c?.errors) {
      if (c.errors['required']) return 'OTP code is required';
      if (c.errors['pattern']) return 'Enter a valid 6-digit code';
    }
    return '';
  });
}