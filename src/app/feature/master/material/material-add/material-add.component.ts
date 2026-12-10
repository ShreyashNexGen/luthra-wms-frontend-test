import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

// Angular Material Imports
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSelectModule } from '@angular/material/select';

// Service & DTOs
import {
  MaterialService,
  CreateMaterialDto,
  CurrencyOption,
  CURRENCY_OPTIONS,
  MaterialCategory,
  MaterialCategoryOption,
  MATERIAL_CATEGORY_OPTIONS,
} from '@core/services/auth/material.service';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';

@Component({
  selector: 'app-material-add',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatSelectModule,
    BreadcrumbHeaderComponent,
  ],
  templateUrl: './material-add.component.html',
  styleUrls: ['./material-add.component.scss']
})
export class MaterialAddComponent implements OnInit {
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', onClick: () => this.onCancel() },
    { label: 'Material', onClick: () => this.onCancel() },
    { label: 'Add', active: true },
  ];
  form!: FormGroup;
  saving = false;

  // Populated from the logged-in user's session — never hardcoded.
  currentUserName = '';
  currentUserId: number | undefined;

  currencyOptions: CurrencyOption[] = CURRENCY_OPTIONS;
  matCategoryOptions: MaterialCategoryOption[] = MATERIAL_CATEGORY_OPTIONS;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private materialService: MaterialService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadCurrentUser();
  }

  private initForm(): void {
    this.form = this.fb.group({
      plant: ['', [Validators.required, Validators.maxLength(20)]],
      matType: ['', [Validators.required, Validators.maxLength(20)]],
      uom: ['', [Validators.required, Validators.maxLength(10)]],
      desc: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(200)]],
      matNo: ['', [Validators.maxLength(30)]],
      // Mat Category is now a closed Solid/Liquid choice, not free text.
      matCategory: [null as MaterialCategory | null, [Validators.required]],
      valuationType: ['', [Validators.maxLength(20)]],
      matGroup: ['', [Validators.maxLength(20)]],
      purchasingGroup: ['', [Validators.maxLength(20)]],
      abcIndicator: ['', [Validators.maxLength(5)]],
      mrpType: ['', [Validators.maxLength(10)]],
      valuationClass: ['', [Validators.maxLength(20)]],
      priceControl: ['', [Validators.maxLength(5)]],
      unitrate: [null, [Validators.min(0)]],
      currency: ['', [Validators.maxLength(10)]],
      priceUnit: [null, [Validators.min(0)]],
      // Only min(0) — a strict integer pattern here would permanently
      // invalidate the form for any legacy record with a decimal quantity.
      qty: [null, [Validators.min(0)]]
    });
  }

  /** Reads the logged-in user from the session (same pattern used across the app). */
  private loadCurrentUser(): void {
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    this.currentUserName = user?.name || user?.username || 'Admin';
    const rawId = user?.id ?? user?.userId;
    this.currentUserId = rawId !== undefined && rawId !== null ? +rawId : undefined;
  }

  /** Builds a payload with trimmed strings and null (not undefined/'') for cleared numerics. */
  private buildPayload(): Record<string, any> {
    const raw = this.form.value;
    const payload: Record<string, any> = {};

    Object.keys(raw).forEach((key) => {
      const value = raw[key];
      if (key === 'unitrate' || key === 'priceUnit' || key === 'qty') {
        payload[key] = value !== null && value !== '' ? +value : null;
      } else if (key === 'currency') {
        payload[key] = typeof value === 'string' ? value.trim().toUpperCase() : value;
      } else if (key === 'matCategory') {
        // already a MaterialCategory enum value from the <mat-select>, nothing to trim
        payload[key] = value;
      } else if (typeof value === 'string') {
        payload[key] = value.trim();
      } else {
        payload[key] = value;
      }
    });

    return payload;
  }

  /** Validates the form, then shows a plain confirm alert before anything is actually saved. */
  onSave(): void {
    if (this.saving) return; // guard against double-submit

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const confirmed = window.confirm('Are you sure you want to add this material?');
    if (!confirmed) return;

    this.submitMaterial();
  }

  /** Actually creates the material — only called after the user confirms the alert. */
  private submitMaterial(): void {
    this.saving = true;
    const payload = this.buildPayload();

    const dto: CreateMaterialDto = { ...payload } as CreateMaterialDto;
    if (this.currentUserId) {
      dto.createdBy = this.currentUserId;
    }

    this.materialService.addMaterial(dto).subscribe({
      next: () => {
        this.saving = false;
        this.snackBar.open('Material created successfully!', 'Close', { duration: 3000 });
        this.router.navigate(['/master/material']);
      },
      error: (err) => {
        console.error('Error creating material:', err);
        this.snackBar.open('Failed to create material', 'Close', { duration: 3000 });
        this.saving = false;
      }
    });
  }

  onCancel(): void {
    this.router.navigate(['/master/material']);
  }
}