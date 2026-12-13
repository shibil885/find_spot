/**
 * FindSpot — Add Place Form Component
 */

import { Component, input, output, signal, computed, effect, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';

import { ApiService } from '../../../core/services/api.service';
import { Category, Subcategory } from '../../../core/types';
import { ButtonComponent, InputComponent, ChipComponent } from '../../../shared/components';

@Component({
  selector: 'fs-add-place-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ButtonComponent, InputComponent, ChipComponent],
  template: `
    <form [formGroup]="form" (ngSubmit)="onSubmit()" class="add-place-form">
      <!-- Location Display -->
      <div class="form-section">
        <h3>Location</h3>
        <div class="location-display">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
          </svg>
          <div class="location-coords">
            <span>{{ location().lat.toFixed(6) }}, {{ location().lng.toFixed(6) }}</span>
            <small>Tap map to change</small>
          </div>
        </div>
      </div>

      <!-- Name & Description -->
      <div class="form-section">
        <fs-input
          label="Place Name"
          placeholder="e.g., Hidden Riverside Spot"
          formControlName="name"
          [required]="true"
          [error]="nameError()"
          [hint]="'3–100 characters'"
        />
        <fs-input
          label="Description"
          placeholder="Describe what makes this place special..."
          type="text"
          formControlName="description"
          [required]="true"
          [error]="descriptionError()"
          [hint]="'20–2000 characters. Mention vibe, best time to visit, etc.'"
        />
      </div>

      <!-- Category & Subcategory -->
      <div class="form-section">
        <label class="form-label">Category <span class="required">*</span></label>
        <div class="category-chips" role="group" aria-label="Select category">
          @for (cat of categories(); track cat.id) {
            <fs-chip
              variant="category"
              [selected]="form.value.categoryId === cat.id"
              [icon]="cat.icon || ''"
              [color]="cat.color || ''"
              (clicked)="selectCategory(cat)"
            >
              {{ cat.name }}
            </fs-chip>
          }
        </div>
        @if (form.value.categoryId && subcategories().length > 0) {
          <label class="form-label mt-3">Subcategory</label>
          <div class="subcategory-chips" role="group" aria-label="Select subcategory">
            @for (sub of subcategories(); track sub.id) {
              <fs-chip
                variant="filter"
                [selected]="form.value.subcategoryId === sub.id"
                (clicked)="selectSubcategory(sub)"
              >
                {{ sub.name }}
              </fs-chip>
            }
          </div>
        }
        @if (categoryError()) {
          <p class="form-error">{{ categoryError() }}</p>
        }
      </div>

      <!-- Region/District (optional) -->
      <div class="form-section">
        <fs-input
          label="Region"
          placeholder="e.g., kozhikode"
          formControlName="region"
          [hint]="'Used for grouping places geographically'"
        />
        <fs-input
          label="District"
          placeholder="e.g., Kozhikode"
          formControlName="district"
        />
      </div>

      <!-- Photo Upload -->
      <div class="form-section">
        <label class="form-label">Photos (optional)</label>
        <div class="photo-upload">
          <input
            type="file"
            #fileInput
            accept="image/jpeg,image/png,image/webp"
            multiple
            (change)="onFileSelect($event)"
            hidden
          />
          <button
            type="button"
            class="upload-btn"
            (click)="fileInput.click()"
            [disabled]="uploading()"
          >
            @if (uploading()) {
              <span class="btn-spinner"></span> Uploading...
            } @else {
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
              </svg>
              <span>Add Photos</span>
            }
          </button>
          @if (selectedFiles().length > 0) {
            <div class="file-preview">
              @for (file of selectedFiles(); track file.name) {
                <div class="file-item">
                  <span class="file-name">{{ file.name }}</span>
                  <span class="file-size">{{ formatFileSize(file.size) }}</span>
                  <button type="button" class="file-remove" (click)="removeFile(file)" aria-label="Remove">×</button>
                </div>
              }
            </div>
          }
        </div>
      </div>

      <!-- Submit Actions -->
      <div class="form-actions">
        <fs-button variant="ghost" (clicked)="cancel.emit()">Cancel</fs-button>
        <fs-button
          variant="primary"
          type="submit"
          [loading]="submitting()"
          [disabled]="form.invalid || submitting()"
        >
          Submit Place
        </fs-button>
      </div>
    </form>
  `,
  styles: [`
    .add-place-form {
      display: flex;
      flex-direction: column;
      gap: 24px;
      padding: 8px 0 24px;
      max-height: 70vh;
      overflow-y: auto;
    }

    .form-section { display: flex; flex-direction: column; gap: 8px; }

    .form-label {
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--color-neutral-700);
    }

    .required { color: var(--color-error); }

    .location-display {
      display: flex; align-items: center; gap: 12px;
      padding: 16px;
      background: var(--color-neutral-50);
      border-radius: 12px;
      border: 1px solid var(--color-neutral-200);
      color: var(--color-neutral-700);
    }

    .location-coords { display: flex; flex-direction: column; gap: 2px; }
    .location-coords small { color: var(--color-neutral-500); font-size: 0.75rem; }

    .category-chips,
    .subcategory-chips {
      display: flex; flex-wrap: wrap; gap: 8px;
    }

    .form-error {
      font-size: 0.8125rem;
      color: var(--color-error);
      margin: 4px 0 0;
    }

    .mt-3 { margin-top: 12px; }

    .photo-upload { display: flex; flex-direction: column; gap: 12px; }

    .upload-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      padding: 16px 24px;
      background: var(--color-neutral-50);
      border: 2px dashed var(--color-neutral-300);
      border-radius: 12px;
      color: var(--color-neutral-700);
      font-weight: 500;
      cursor: pointer;
      transition: all 120ms;

      &:hover { border-color: var(--color-brand); background: var(--color-brand-light); color: var(--color-brand); }
      &:disabled { opacity: 0.5; cursor: not-allowed; }
    }

    .file-preview { display: flex; flex-direction: column; gap: 8px; }
    .file-item {
      display: flex; align-items: center; justify-content: space-between;
      padding: 10px 12px;
      background: var(--color-neutral-50);
      border-radius: 8px;
      font-size: 0.875rem;
    }

    .file-name { max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .file-size { color: var(--color-neutral-500); font-size: 0.75rem; margin-left: 12px; }
    .file-remove {
      width: 28px; height: 28px;
      display: flex; align-items: center; justify-content: center;
      border-radius: 6px; color: var(--color-neutral-400);
      &:hover { background: var(--color-error-light); color: var(--color-error); }
    }

    .form-actions {
      display: flex; justify-content: flex-end; gap: 12px;
      padding-top: 8px;
      border-top: 1px solid var(--color-neutral-200);
      margin-top: 8px;
    }

    .btn-spinner {
      width: 16px; height: 16px;
      border: 2px solid currentColor;
      border-right-color: transparent;
      border-radius: 50%;
      animation: spin 0.6s linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }
  `],
})
export class AddPlaceFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);

  initialLocation = input<{ lat: number; lng: number } | null>(null);
  categories = input<Category[]>([]);

  submit = output<any>();
  cancel = output<void>();

  form!: FormGroup;
  location = signal({ lat: 0, lng: 0 });
  selectedFiles = signal<File[]>([]);
  uploading = signal(false);
  submitting = signal(false);

  // Computed subcategories
  subcategories = computed(() => {
    const catId = this.form?.value?.categoryId;
    return catId ? this.categories().find(c => c.id === catId)?.subcategories || [] : [];
  });

  ngOnInit(): void {
    this.initForm();
    if (this.initialLocation()) {
      this.location.set(this.initialLocation()!);
    }
  }

  private initForm(): void {
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
      description: ['', [Validators.required, Validators.minLength(20), Validators.maxLength(2000)]],
      latitude: [this.location().lat, [Validators.required, Validators.min(-90), Validators.max(90)]],
      longitude: [this.location().lng, [Validators.required, Validators.min(-180), Validators.max(180)]],
      categoryId: ['', Validators.required],
      subcategoryId: [''],
      region: ['kozhikode'],
      district: ['Kozhikode'],
    });
  }

  selectCategory(cat: Category): void {
    this.form.patchValue({ categoryId: cat.id, subcategoryId: '' });
  }

  selectSubcategory(sub: Subcategory): void {
    this.form.patchValue({ subcategoryId: sub.id });
  }

  onFileSelect(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      const files = Array.from(input.files);
      const validFiles = files.filter(f => {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) {
          alert(`${f.name}: Only JPEG, PNG, WebP allowed`);
          return false;
        }
        if (f.size > 10 * 1024 * 1024) {
          alert(`${f.name}: Max 10MB`);
          return false;
        }
        return true;
      });
      this.selectedFiles.update(current => [...current, ...validFiles].slice(0, 5));
    }
  }

  removeFile(file: File): void {
    this.selectedFiles.update(current => current.filter(f => f !== file));
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  }

  // Validation helpers
  nameError = computed(() => {
    const c = this.form.get('name');
    if (c?.touched && c?.errors) {
      if (c.errors['required']) return 'Name is required';
      if (c.errors['minlength']) return 'At least 3 characters';
      if (c.errors['maxlength']) return 'Max 100 characters';
    }
    return '';
  });

  descriptionError = computed(() => {
    const c = this.form.get('description');
    if (c?.touched && c?.errors) {
      if (c.errors['required']) return 'Description is required';
      if (c.errors['minlength']) return 'At least 20 characters';
      if (c.errors['maxlength']) return 'Max 2000 characters';
    }
    return '';
  });

  categoryError = computed(() => {
    const c = this.form.get('categoryId');
    if (c?.touched && c?.errors?.['required']) return 'Please select a category';
    return '';
  });

  onSubmit(): void {
    if (this.form.invalid || this.submitting()) return;

    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.submitting.set(true);

    const formValue = this.form.value;
    const submitData = {
      ...formValue,
      latitude: this.location().lat,
      longitude: this.location().lng,
      photos: this.selectedFiles(),
    };

    this.submit.emit(submitData);
    this.submitting.set(false);
  }
}