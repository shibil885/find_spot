/**
 * FindSpot — Review Form Component
 */

import { Component, input, output, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';

import { ButtonComponent, InputComponent } from '../../../shared/components';

@Component({
  selector: 'fs-review-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ButtonComponent, InputComponent],
  template: `
    <form [formGroup]="form" (ngSubmit)="onSubmit()" class="review-form">
      <div class="form-section">
        <label class="form-label">Your Rating <span class="required">*</span></label>
        <div class="star-rating" role="radiogroup" aria-label="Rating">
          @for (star of stars; track star) {
            <button
              type="button"
              class="star-btn"
              [class.filled]="form.value.rating >= star"
              [class.hovered]="hoveredStar() >= star"
              (click)="setRating(star)"
              (mouseenter)="hoveredStar.set(star)"
              (mouseleave)="hoveredStar.set(0)"
              [attr.aria-label]="'Rate ' + star + ' out of 5'"
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
            </button>
          }
        </div>
        @if (form.get('rating')?.touched && form.get('rating')?.errors) {
          <p class="form-error">Please select a rating</p>
        }
      </div>

      <div class="form-section">
        <fs-input
          label="Your Review (optional)"
          placeholder="What did you like? Any tips for others?"
          type="text"
          formControlName="comment"
          [hint]="'Max 1000 characters'"
        />
      </div>

      <div class="form-actions">
        <fs-button variant="ghost" (clicked)="cancel.emit()">Cancel</fs-button>
        <fs-button
          variant="primary"
          type="submit"
          [loading]="submitting()"
          [disabled]="form.invalid || submitting()"
        >
          Submit Review
        </fs-button>
      </div>
    </form>
  `,
  styles: [`
    .review-form {
      display: flex;
      flex-direction: column;
      gap: 20px;
      padding: 8px 0 16px;
    }

    .form-section { display: flex; flex-direction: column; gap: 8px; }

    .form-label {
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--color-neutral-700);
    }

    .required { color: var(--color-error); }

    .star-rating {
      display: flex;
      gap: 8px;
      direction: rtl;
      justify-content: flex-start;
    }

    .star-btn {
      width: 44px;
      height: 44px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: none;
      background: none;
      color: var(--color-neutral-300);
      cursor: pointer;
      transition: color 120ms, transform 120ms;
      flex-shrink: 0;
    }

    .star-btn.filled { color: #f59e0b; }
    .star-btn.hovered { color: #f59e0b; transform: scale(1.15); }
    .star-btn:focus-visible { outline: 2px solid var(--color-brand); outline-offset: 4px; border-radius: 4px; }

    .form-error {
      font-size: 0.8125rem;
      color: var(--color-error);
      margin: 4px 0 0;
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      padding-top: 8px;
      border-top: 1px solid var(--color-neutral-200);
      margin-top: 8px;
    }
  `],
})
export class ReviewFormComponent {
  private readonly fb = inject(FormBuilder);

  placeId = input.required<string>();

  submit = output<{ rating: number; comment?: string }>();
  cancel = output<void>();

  form!: FormGroup;
  stars = [1, 2, 3, 4, 5];
  hoveredStar = signal(0);
  submitting = signal(false);

  ngOnInit(): void {
    this.form = this.fb.group({
      rating: [0, [Validators.required, Validators.min(1), Validators.max(5)]],
      comment: ['', [Validators.maxLength(1000)]],
    });
  }

  setRating(value: number): void {
    this.form.patchValue({ rating: value });
    this.form.get('rating')?.markAsTouched();
  }

  onSubmit(): void {
    if (this.form.invalid || this.submitting()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.submitting.set(true);
    this.submit.emit(this.form.value);
    this.submitting.set(false);
  }
}