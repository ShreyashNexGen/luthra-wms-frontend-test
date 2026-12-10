import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

// Material Components
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatSelectModule } from '@angular/material/select';

// Service & DTOs
import {
  MaterialService,
  Material,
  UpdateMaterialDto,
  CurrencyOption,
  CURRENCY_OPTIONS,
  MaterialCategory,
  MaterialCategoryOption,
  MATERIAL_CATEGORY_OPTIONS,
} from '@core/services/auth/material.service';

/** Fields that are numeric on the form (need +value parsing, min/step handling). */
const NUMERIC_FIELDS: (keyof Material)[] = ['unitrate', 'priceUnit', 'qty'];

/** All fields tracked for change-detection / patch payload. */
const TRACKED_FIELDS: (keyof Material)[] = [
  'plant', 'matType', 'uom', 'desc', 'isActive',
  'matNo', 'matCategory', 'valuationType', 'matGroup', 'purchasingGroup',
  'abcIndicator', 'mrpType', 'valuationClass', 'priceControl',
  'unitrate', 'currency', 'priceUnit', 'qty'
];

const EXTRA_FIELDS: (keyof Material)[] = [
  'matNo', 'matCategory', 'valuationType', 'matGroup', 'purchasingGroup',
  'abcIndicator', 'mrpType', 'valuationClass', 'priceControl',
  'unitrate', 'currency', 'priceUnit', 'qty'
];
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';


@Component({
  selector: 'app-material-edit',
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
    MatSlideToggleModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatSelectModule,
    BreadcrumbHeaderComponent,
  ],
  templateUrl: './material-edit.component.html',
  styleUrls: ['./material-edit.component.scss']
})
export class MaterialEditComponent implements OnInit {
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', onClick: () => this.onCancel() },
    { label: 'Material', onClick: () => this.onCancel() },
    { label: 'Edit', active: true },
  ];
  form!: FormGroup;
  matId: number | null = null;
  original: Material | null = null;

  loading = true;
  saving = false;
  showMore = false;

  currentUserName = '';
  currentUserId: number | undefined;
  createdByName = '';

  currencyOptions: CurrencyOption[] = CURRENCY_OPTIONS;
  matCategoryOptions: MaterialCategoryOption[] = MATERIAL_CATEGORY_OPTIONS;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private materialService: MaterialService,
    private snackBar: MatSnackBar,
    private cd: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadCurrentUser();

    this.route.paramMap.subscribe(params => {
      const idParam = params.get('id');
      if (idParam && !isNaN(+idParam)) {
        this.matId = +idParam;
        this.fetchMaterialData(this.matId);
      } else {
        this.snackBar.open('Invalid Material ID', 'Close', { duration: 3000 });
        this.onCancel();
      }
    });
  }

  private initForm(): void {
    this.form = this.fb.group({
      plant: ['', [Validators.required, Validators.maxLength(20)]],
      matType: ['', [Validators.required, Validators.maxLength(20)]],
      uom: ['', [Validators.required, Validators.maxLength(10)]],
      desc: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(200)]],
      isActive: [true],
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
      qty: [null, [Validators.min(0)]]
    });
  }

private loadCurrentUser(): void {
  const decodedId = localStorage.getItem('decodedId');
  const decodedName = localStorage.getItem('decodedName');

  this.currentUserName = decodedName || 'Admin';
  this.currentUserId = decodedId !== null && decodedId !== '' ? +decodedId : undefined;
}

  private fetchMaterialData(id: number): void {
    this.loading = true;

    this.materialService.getMaterialById(id).subscribe({
      next: (data: Material) => {
        this.original = { ...data };
        this.createdByName = data.createdBy ? `User ID: ${data.createdBy}` : 'System';

        const existingCurrency = (data.currency ?? '').trim().toUpperCase();
        if (existingCurrency && !this.currencyOptions.some(c => c.code === existingCurrency)) {
          this.currencyOptions = [
            ...this.currencyOptions,
            { code: existingCurrency, label: existingCurrency, symbol: '' }
          ];
        }

        // Defensive: if a legacy row still carries an old free-text
        // matCategory value that isn't Solid/Liquid, don't silently coerce
        // it — surface it as an extra selectable option so the record stays
        // editable/visible instead of showing a blank, invalid select.
        const existingCategory = (data.matCategory ?? '').toString().toUpperCase();
        if (existingCategory && !this.matCategoryOptions.some(c => c.code === existingCategory)) {
          this.matCategoryOptions = [
            ...this.matCategoryOptions,
            { code: existingCategory as MaterialCategory, label: existingCategory },
          ];
        }

        this.cd.detectChanges();

        this.form.patchValue({
          plant: data.plant ?? '',
          matType: data.matType ?? '',
          uom: data.uom ?? '',
          desc: data.desc ?? '',
          isActive: data.isActive ?? true,
          matNo: data.matNo ?? '',
          matCategory: existingCategory || null,
          valuationType: data.valuationType ?? '',
          matGroup: data.matGroup ?? '',
          purchasingGroup: data.purchasingGroup ?? '',
          abcIndicator: data.abcIndicator ?? '',
          mrpType: data.mrpType ?? '',
          valuationClass: data.valuationClass ?? '',
          priceControl: data.priceControl ?? '',
          unitrate: data.unitrate ?? null,
          currency: existingCurrency, 
          priceUnit: data.priceUnit ?? null,
          qty: data.qty ?? null
        });

        if (
          data.matNo ||
          data.matCategory ||
          data.valuationType ||
          data.matGroup ||
          data.purchasingGroup ||
          data.abcIndicator ||
          data.mrpType ||
          data.valuationClass ||
          data.priceControl ||
          data.unitrate !== undefined ||
          data.currency ||
          data.priceUnit !== undefined ||
          data.qty !== undefined
        ) {
          this.showMore = true;
        }

        this.loading = false;
      },
      error: (err) => {
        console.error('Error fetching material details:', err);
        this.snackBar.open('Failed to load material details', 'Close', { duration: 3000 });
        this.loading = false;
        this.onCancel();
      }
    });
  }

  categoryLabel(code?: string | null): string {
    if (!code) return '—';
    return this.matCategoryOptions.find(c => c.code === code)?.label || code;
  }

  isChanged(key: keyof Material): boolean {
    if (!this.original) return false;

    let currentVal: any = this.form.get(key as string)?.value;
    let originalVal: any = this.original[key] ?? (typeof currentVal === 'boolean' ? false : '');

    if (typeof currentVal === 'string') currentVal = currentVal.trim();
    if (typeof originalVal === 'string') originalVal = originalVal.trim();


    if (key === 'currency' || key === 'matCategory') {
      return (currentVal || '').toString().toUpperCase() !== (originalVal || '').toString().toUpperCase();
    }

   
    if (NUMERIC_FIELDS.includes(key) as boolean) {
      const curNum = currentVal === '' || currentVal === null || currentVal === undefined ? null : +currentVal;
      const origNum = originalVal === '' || originalVal === null || originalVal === undefined ? null : +originalVal;
      return curNum !== origNum;
    }

    return currentVal !== originalVal;
  }

  get canSave(): boolean {
    if (!this.original || this.form.invalid) return false;
    return TRACKED_FIELDS.some(field => this.isChanged(field));
  }

  get changedExtraCount(): number {
    return EXTRA_FIELDS.filter(f => this.isChanged(f)).length;
  }

  onSave(): void {
    if (this.saving) return; // guard against double-submit (fast double-click)
    if (!this.canSave || this.matId === null || !this.original) return;

    this.saving = true;

    
    const dto: UpdateMaterialDto = {};

    TRACKED_FIELDS.forEach(field => {
      if (!this.isChanged(field)) return;

      const rawValue = this.form.get(field as string)?.value;

      if (field === 'unitrate' || field === 'priceUnit' || field === 'qty') {
        (dto as any)[field] = rawValue !== null && rawValue !== '' ? +rawValue : null;
      } else if (field === 'currency') {
        (dto as any)[field] = typeof rawValue === 'string' ? rawValue.trim().toUpperCase() : rawValue;
      } else if (field === 'matCategory') {
        (dto as any)[field] = rawValue;
      } else if (typeof rawValue === 'string') {
        (dto as any)[field] = rawValue.trim();
      } else {
        (dto as any)[field] = rawValue;
      }
    });

  
    if (this.currentUserId !== undefined) {
     dto.updatedBy = this.currentUserId; 
}
    const mat_copy = this.matId;
    this.materialService.updateMaterial(this.matId, dto).subscribe({
      next: () => {
        this.saving = false;
        this.snackBar.open('Material updated successfully!', 'Close', { duration: 3000 });
        this.fetchMaterialData(mat_copy);
      },
      error: (err) => {
        console.error('Error updating material:', err);
        this.snackBar.open('Failed to update material', 'Close', { duration: 3000 });
        this.saving = false;
      }
    });
  }

  onCancel(): void {
    this.router.navigate(['/master/material']);
  }
}