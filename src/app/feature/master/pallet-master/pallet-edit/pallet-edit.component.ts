import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { Subject, takeUntil } from 'rxjs';
import {
  PalletsService, Pallet, PalletStatus,
  CreatePalletPayload, UpdatePalletPayload,
} from '@core/services/auth/pallets.service';
import { Title } from '@angular/platform-browser';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';
type FormModel = CreatePalletPayload & UpdatePalletPayload;

@Component({
  selector: 'app-pallet-edit',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatButtonModule, MatIconModule, MatInputModule,
    MatSelectModule, MatFormFieldModule, MatSnackBarModule,
    MatProgressSpinnerModule, MatCardModule, MatChipsModule,
    BreadcrumbHeaderComponent,
  ],
  templateUrl: './pallet-edit.component.html',
  styleUrls: ['./pallet-edit.component.scss'],
})
export class PalletEditComponent implements OnInit, OnDestroy {
  get breadcrumbs(): BreadcrumbItem[] {
    return [
      { label: 'Home', icon: 'home', onClick: () => this.goBack() },
      { label: 'Pallets', onClick: () => this.goBack() },
      { label: this.isEditMode ? 'Edit' : 'Add', active: true },
    ];
  }

  palletId!: number;
  pallet: Pallet | null = null;
  isEditMode = false;
  isLoading  = false;
  isSaving   = false;

  form: FormModel = {
    palletCode:        '',
    palletType:        '',
    palletStatus:      PalletStatus.EMPTY,
    currentLocationId: null,
    currentWeight:     0,
    maxWeight:         0,
  };

  private originalValues: Partial<FormModel> = {};
  private destroy$ = new Subject<void>();

  palletStatusOptions = [
    { label: 'Empty',      value: PalletStatus.EMPTY      },
    { label: 'Loaded',     value: PalletStatus.LOADED     },
    { label: 'Damaged',    value: PalletStatus.DAMAGED    },
    { label: 'In Transit', value: PalletStatus.IN_TRANSIT },
  ];

  palletTypeOptions = [
    { label: 'Standard', value: 'STANDARD' },
    { label: 'Euro',     value: 'EURO'     },
    { label: 'Block',    value: 'BLOCK'    },
    { label: 'Double',   value: 'DOUBLE'   },
    { label: 'Custom',   value: 'CUSTOM'   },
  ];

  constructor(
    private route:   ActivatedRoute,
    private router:  Router,
    private service: PalletsService,
    private snack:   MatSnackBar,
    private title:   Title,
  ) {}

  ngOnInit(): void {
    
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.isEditMode = true;
      this.palletId   = Number(idParam);
      if (!this.palletId || isNaN(this.palletId)) {
        this.snack.open('Invalid pallet ID', 'Close', { duration: 3000 });
        this.goBack();
        return;
      }
      this.loadData();
    }
    // Add mode: nothing to load
      this.title.setTitle(this.isEditMode ? 'Edit Pallet' : 'Add Pallet');
  }

  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  loadData(): void {
    this.isLoading = true;
    this.service.getPalletById(this.palletId).pipe(takeUntil(this.destroy$)).subscribe({
      next: (p) => {
        this.pallet = p;
        this.form = {
          palletCode:        p.palletCode,
          palletType:        p.palletType,
          palletStatus:      p.palletStatus,
          currentLocationId: p.currentLocationId,
          currentWeight:     p.currentWeight,
          maxWeight:         p.maxWeight,
        };
        this.originalValues = { ...this.form };
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.snack.open('Failed to load pallet', 'Close', { duration: 3000 });
      },
    });
  }

  get hasChanges(): boolean {
    if (!this.isEditMode) return true; // add mode — always "has changes"
    return (
      this.form.palletType        !== this.originalValues.palletType        ||
      this.form.palletStatus      !== this.originalValues.palletStatus      ||
      this.form.currentLocationId !== this.originalValues.currentLocationId ||
      this.form.currentWeight     !== this.originalValues.currentWeight     ||
      this.form.maxWeight         !== this.originalValues.maxWeight
    );
  }

  get isFormValid(): boolean {
    if (this.isEditMode) return true;
    return !!(
      this.form.palletCode?.trim() &&
      this.form.palletType?.trim() &&
      this.form.maxWeight! > 0
    );
  }

  get canSave(): boolean { return !this.isSaving && !this.isLoading && this.hasChanges && this.isFormValid; }

  isFieldChanged(field: keyof FormModel): boolean {
    return this.form[field] !== this.originalValues[field];
  }

  onSave(): void {
    if (!this.canSave) return;
    this.isSaving = true;

    if (this.isEditMode) {
      const payload: UpdatePalletPayload = {};
      if (this.form.palletType        !== this.originalValues.palletType)        payload.palletType        = this.form.palletType;
      if (this.form.palletStatus      !== this.originalValues.palletStatus)      payload.palletStatus      = this.form.palletStatus;
      if (this.form.currentLocationId !== this.originalValues.currentLocationId) payload.currentLocationId = this.form.currentLocationId ? Number(this.form.currentLocationId) : null;
      if (this.form.currentWeight     !== this.originalValues.currentWeight)     payload.currentWeight     = Number(this.form.currentWeight);
      if (this.form.maxWeight         !== this.originalValues.maxWeight)         payload.maxWeight         = Number(this.form.maxWeight);

      this.service.updatePallet(this.palletId, payload).subscribe({
        next: () => {
          this.isSaving = false;
          this.snack.open('Pallet updated successfully', 'Close', { duration: 3000 });
          this.goBack();
        },
        error: () => {
          this.isSaving = false;
          this.snack.open('Failed to update pallet', 'Close', { duration: 3000 });
        },
      });
    } else {
      const payload: CreatePalletPayload = {
        palletCode:        this.form.palletCode!.trim(),
        palletType:        this.form.palletType!.trim(),
        palletStatus:      this.form.palletStatus,
        currentLocationId: this.form.currentLocationId ? Number(this.form.currentLocationId) : null,
        currentWeight:     Number(this.form.currentWeight) || 0,
        maxWeight:         Number(this.form.maxWeight),
      };

      this.service.createPallet(payload).subscribe({
        next: () => {
          this.isSaving = false;
          this.snack.open('Pallet created successfully', 'Close', { duration: 3000 });
          this.goBack();
        },
        error: () => {
          this.isSaving = false;
          this.snack.open('Failed to create pallet', 'Close', { duration: 3000 });
        },
      });
    }
  }

  getWeightPct(): number {
    const max = Number(this.form.maxWeight) || 0;
    const cur = Number(this.form.currentWeight) || 0;
    if (!max) return 0;
    return Math.min((cur / max) * 100, 100);
  }

  getWeightBarClass(): string {
    const pct = this.getWeightPct();
    if (pct >= 90) return 'bar-danger';
    if (pct >= 70) return 'bar-warn';
    return '';
  }

  goBack(): void { this.router.navigate(['/master/pallets']); }
}