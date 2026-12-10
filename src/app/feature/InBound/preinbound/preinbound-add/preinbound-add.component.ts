import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators,
} from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { MatButtonModule }            from '@angular/material/button';
import { MatIconModule }              from '@angular/material/icon';
import { MatInputModule }             from '@angular/material/input';
import { MatSelectModule }            from '@angular/material/select';
import { MatFormFieldModule }         from '@angular/material/form-field';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatCardModule }              from '@angular/material/card';
import { MatProgressSpinnerModule }   from '@angular/material/progress-spinner';
import { MatTooltipModule }            from '@angular/material/tooltip';

import { Subject, takeUntil } from 'rxjs';

import { PreinboundService, CreatePreinboundDto } from '@core/services/auth/preinbound.service';
import { PreinboundEntry } from '../preinbound.model';
import { MaterialAutocompleteComponent } from 'src/app/shared/material-autocomplete/material-autocomplete.component';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';

import { AuthService } from '@core/services/auth/auth.service';
import { GlobalDataService } from '@core/services/common';
import { PROFILE } from '@models/auth';
import { Material } from '@core/services/auth/material.service';

@Component({
  selector: 'app-preinbound-add',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterModule,
    MatButtonModule, MatIconModule, MatInputModule,
    MatSelectModule, MatFormFieldModule, MatSnackBarModule,
    MatCardModule, MatProgressSpinnerModule, MatTooltipModule, BreadcrumbHeaderComponent,
    MaterialAutocompleteComponent,
  ],
  templateUrl: './preinbound-add.component.html',
  styleUrls:   ['./preinbound-add.component.scss'],
})
export class PreinboundAddComponent implements OnInit, OnDestroy {

  form!: FormGroup;
  saving = false;

  currentUser: PROFILE | null = null;

  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', route: '/dashboard' },
    { label: 'Inbound', route: '/inbound/preinbound' },
    { label: 'Preinbound', route: '/inbound/preinbound' },
    { label: 'New Order', active: true },
  ];

  private destroy$ = new Subject<void>();

  constructor(
    private fb:         FormBuilder,
    private svc:        PreinboundService,
    private auth:       AuthService,
    private globalData: GlobalDataService,
    private snackBar:   MatSnackBar,
    private router:     Router,
    private title:      Title
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      manifestQuotation: ['', [Validators.required]],
      monthlyQuotation:  ['', [Validators.required]],
      salesDocument:     ['', [Validators.required]],
      materialDocument:  ['', [Validators.required]],
      inboundDelivery:   ['', [Validators.required]],
      supplier:          ['', [Validators.required]],
      materialDetails:   this.fb.array([]),
    });
    
    this.addDetailRow();
    this.title.setTitle('Add Preinbound Order');
    this.globalData.currentUser$
      .pipe(takeUntil(this.destroy$))
      .subscribe((user) => {
        this.currentUser = user;
      });

    if (!this.currentUser) {
      this.auth.userProfile();
    }
  }

  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  get f() { return this.form.controls; }
  get details(): FormArray { return this.form.get('materialDetails') as FormArray; }

  private getNextItemNo(): string {
    const maxNum = this.details.controls.reduce((max, row) => {
      const parsed = Number.parseInt(String(row.get('itemNo')?.value || '0'), 10);
      return Number.isFinite(parsed) && parsed > max ? parsed : max;
    }, 0);
    return String(maxNum + 10).padStart(6, '0');
  }

  createDetailGroup(itemNo?: string): FormGroup {
    const defaultItemNo = itemNo ?? this.getNextItemNo();
    return this.fb.group({
      itemNo:           [defaultItemNo, [Validators.required]],
      materialCode:     ['', [Validators.required]],
      matId:            [null],
      matCategory:      [''],
      matDesc:          [''],
      quantity:         [0, [Validators.required, Validators.min(0.001)]],
      unit:             ['KG', [Validators.required]],
      batch:            ['', [Validators.required]],
    });
  }

  addDetailRow(): void {
    this.details.push(this.createDetailGroup());
  }

  deleteDetailRow(index: number): void {
    if (this.details.length === 1) {
      this.details.at(0).reset({
        itemNo: '000010',
        materialCode: '',
        matId: null,
        matCategory: '',
        matDesc: '',
        quantity: 0,
        unit: 'KG',
        batch: '',
      });
      return;
    }
    this.details.removeAt(index);
  }

  get hasValidDetails(): boolean {
    return this.details.controls.some(row =>
      (row.get('materialCode')?.value?.trim() || row.get('matId')?.value != null) &&
      Number(row.get('quantity')?.value) > 0
    );
  }

  get canSubmit(): boolean {
    return this.form.get('manifestQuotation')!.valid &&
           this.form.get('monthlyQuotation')!.valid &&
           this.form.get('salesDocument')!.valid &&
           this.form.get('materialDocument')!.valid &&
           this.form.get('inboundDelivery')!.valid &&
           this.form.get('supplier')!.valid &&
           this.hasValidDetails &&
           !this.saving;
  }

  submit(): void {
    if (!this.canSubmit) {
      this.form.markAllAsTouched();
      return;
    }

    const validRows = this.details.controls
      .filter(row =>
        (row.get('materialCode')?.value?.trim() || row.get('matId')?.value != null) &&
        Number(row.get('quantity')?.value) > 0
      )
      .map((row, idx) => ({
        itemNo: (row.get('itemNo')?.value || String((idx + 1) * 10).padStart(6, '0')).trim(),
        materialCode: (row.get('materialCode')?.value || String(row.get('matId')?.value)).trim(),
        quantity: Number(row.get('quantity')?.value),
        unit: (row.get('unit')?.value || 'KG').trim(),
        batch: (row.get('batch')?.value || '').trim(),
      }));

    if (!validRows.length) {
      this.snackBar.open('Please add at least one material line.', 'Close', { duration: 3000 });
      return;
    }

    this.saving = true;
    const formVal = this.form.value;

    const dto: CreatePreinboundDto = {
      manifestQuotation: formVal.manifestQuotation?.trim(),
      monthlyQuotation:  formVal.monthlyQuotation?.trim(),
      salesDocument:     formVal.salesDocument?.trim(),
      materialDocument:  formVal.materialDocument?.trim(),
      inboundDelivery:   formVal.inboundDelivery?.trim(),
      supplier:          formVal.supplier?.trim(),
      entry:             PreinboundEntry.SYSTEM_GEN,
      materialDetails:   validRows,
    };

    this.svc.create(dto)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.snackBar.open('Preinbound order created successfully', 'Close', { duration: 3000 });
          this.router.navigate(['/inbound/preinbound']);
        },
        error: (err) => {
          this.saving = false;
          const raw = err?.error?.message ?? err?.message?.message ?? err?.message;
          const msg = Array.isArray(raw) ? raw.join(' ') : (typeof raw === 'string' && raw.trim() ? raw : 'Failed to create order');
          this.snackBar.open(msg, 'Close', { duration: 4000 });
        },
      });
  }

  cancel(): void { this.router.navigate(['/inbound/preinbound']); }

  onMaterialSelected(index: number, material: Material | null): void {
    const row = this.details.at(index);
    if (material) {
      row.patchValue({
        materialCode: material.matNo || material.matId.toString(),
        matCategory:  material.matCategory || '',
        matDesc:      material.desc || '',
        unit:         material.uom || 'KG',
      }, { emitEvent: false });
    } else {
      row.patchValue({
        materialCode: '',
        matCategory:  '',
        matDesc:      '',
        unit:         'KG',
      }, { emitEvent: false });
    }
  }
}
