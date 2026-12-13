/**
 * FindSpot — Report Form Component
 */

import { Component, input, output, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';

import { ReportTargetType, ReportReason } from '../../../core/types';
import { ButtonComponent, InputComponent, ChipComponent } from '../../../shared/components';

@Component({
  selector: 'fs-report-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ButtonComponent, InputComponent, ChipComponent],
  template: `
    <form [formGroup]="form" (ngSubmit)="onSubmit()" class="report-form">
      <div class="form-section">
        <label class="form-label">Reason <span class="required">*</span></label>
        <div class="reason-chips" role="radiogroup" aria-label="Select report reason">
          @for (reason of reasons; track reason.value) {
            <fs-chip
              variant="filter"
              [selected]="form.value.reason === reason.value"
              (clicked)="form.patchValue({ reason: reason.value })"
            >
              {{ reason.label }}
            </fs-chip>
          }
        </div>
        @if (form.get('reason')?.touched && form.get('reason')?.errors) {
          <p class="form-error">Please select a reason</p>
        }
      </div>

      <div class="form-section">
        <fs-input
          label="Additional Details (optional)"
          placeholder="Provide more context about the issue..."
          type="text"
          formControlName="description"
          [hint]="'Max 500 characters. Help us understand the problem.'"
        />
      </div>

      <div class="form-actions">
        <fs-button variant="ghost" (clicked)="cancel.emit()">Cancel</fs-button>
        <fs-button
          variant="danger"
          type="submit"
          [loading]="submitting()"
          [disabled]="form.invalid || submitting()"
        >
          Submit Report
        </fs-button>
      </div>
    </form>
  `,
  styles: [`
    .report-form {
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

    .reason-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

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
export class ReportFormComponent {
  private readonly fb = inject(FormBuilder);

  targetType = input.required<ReportTargetType>();
  targetId = input.required<string>();

  submit = output<{ reason: ReportReason; description?: string }>();
  cancel = output<void>();

  form!: FormGroup;
  submitting = signal(false);

  reasons = [
    { value: ReportReason.IRRELEVANT, label: 'Irrelevant' },
    { value: ReportReason.WRONG_LOCATION, label: 'Wrong location' },
    { value: ReportReason.INAPPROPRIATE, label: 'Inappropriate' },
    { value: ReportReason.SPAM, label: 'Spam' },
    { value: ReportReason.ADVERTISEMENT, label: 'Advertisement' },
    { value: ReportReason.DUPLICATE, label: 'Duplicate' },
    { value: ReportReason.MISLEADING, label: 'Misleading' },
    { value: ReportReason.OTHER, label: 'Other' },
  ];

  ngOnInit(): void {
    this.form = this.fb.group({
      targetType: [this.targetType(), Validators.required],
      reason: [null, Validators.required],
      description: ['', Validators.maxLength(500)],
    });
  }

  onSubmit(): void {
    if (this.form.invalid || this.submitting()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.submitting.set(true);
    this.submit.emit({
      ...this.form.value,
      [this.targetType().toLowerCase() + 'Id']: this.targetId(),
    });
    this.submitting.set(false);
  }
}