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
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subject, takeUntil } from 'rxjs';
import {
  LocationService, Location, LocationStatus,
  UpdateLocationPayload,
} from '@core/services/auth/locations.service';
import { Title } from '@angular/platform-browser';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';
@Component({
  selector: 'app-location-edit',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatButtonModule, MatIconModule, MatInputModule,
    MatSelectModule, MatFormFieldModule, MatSnackBarModule,
    MatProgressSpinnerModule, MatCardModule, MatChipsModule, MatTooltipModule,
    BreadcrumbHeaderComponent,
  ],
  templateUrl: './location-edit.component.html',
  styleUrls: ['./location-edit.component.scss'],
})
export class LocationEditComponent implements OnInit, OnDestroy {
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', onClick: () => this.goBack() },
    { label: 'Locations', onClick: () => this.goBack() },
    { label: 'Edit', active: true },
  ];
  locationId!: number;
  location: Location | null = null;
  isLoading = false;
  isSaving  = false;

  // Editable fields only
  form: UpdateLocationPayload = {
    locationStatus:  undefined,
    palletPresent:   undefined,
    materialPresent: undefined,
    palletId:        undefined,
  };

  private originalValues: UpdateLocationPayload = {};
  private destroy$ = new Subject<void>();

  locationStatusOptions = [
    { label: 'Empty',        value: LocationStatus.EMPTY        },
    { label: 'Empty Pallet', value: LocationStatus.EMPTY_PALLET },
    { label: 'Occupied',     value: LocationStatus.OCCUPIED     },
    { label: 'Reserved',     value: LocationStatus.RESERVED     },
    { label: 'Blocked',      value: LocationStatus.BLOCKED      },
    { label: 'Maintenance',  value: LocationStatus.MAINTENANCE  },
  ];

  constructor(
    private route:   ActivatedRoute,
    private router:  Router,
    private service: LocationService,
    private snack:   MatSnackBar,
    private title:   Title
  ) {}

  ngOnInit(): void {
    this.title.setTitle('Edit Location');
    this.locationId = Number(this.route.snapshot.paramMap.get('id'));
    if (!this.locationId || isNaN(this.locationId)) {
      this.snack.open('Invalid location ID', 'Close', { duration: 3000 });
      this.goBack();
      return;
    }
    this.loadData();
  }

  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  loadData(): void {
    this.isLoading = true;
    this.service.getLocationById(this.locationId).pipe(takeUntil(this.destroy$)).subscribe({
      next: (loc) => {
        this.location = loc;
        this.form = {
          locationStatus:  loc.locationStatus,
          palletPresent:   loc.palletPresent,
          materialPresent: loc.materialPresent,
          palletId:        loc.palletId,
        };
        this.originalValues = { ...this.form };
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.snack.open('Failed to load location', 'Close', { duration: 3000 });
      },
    });
  }

  get hasChanges(): boolean {
    return (
      this.form.locationStatus  !== this.originalValues.locationStatus  ||
      this.form.palletPresent   !== this.originalValues.palletPresent   ||
      this.form.materialPresent !== this.originalValues.materialPresent ||
      this.form.palletId        !== this.originalValues.palletId
    );
  }

  get canSave(): boolean { return !this.isSaving && !this.isLoading && this.hasChanges; }

  isFieldChanged(field: keyof UpdateLocationPayload): boolean {
    return this.form[field] !== this.originalValues[field];
  }

  onSave(): void {
    if (!this.canSave) return;

    const payload: UpdateLocationPayload = {};
    if (this.form.locationStatus  !== this.originalValues.locationStatus)  payload.locationStatus  = this.form.locationStatus;
    if (this.form.palletPresent   !== this.originalValues.palletPresent)   payload.palletPresent   = this.form.palletPresent;
    if (this.form.materialPresent !== this.originalValues.materialPresent) payload.materialPresent = this.form.materialPresent;
    if (this.form.palletId        !== this.originalValues.palletId)        payload.palletId        = Number(this.form.palletId);

    this.isSaving = true;
    this.service.updateLocation(this.locationId, payload).subscribe({
      next: () => {
        this.isSaving = false;
        this.snack.open('Location updated successfully', 'Close', { duration: 3000 });
        this.goBack();
      },
      error: () => {
        this.isSaving = false;
        this.snack.open('Failed to update location', 'Close', { duration: 3000 });
      },
    });
  }

  goBack(): void { this.router.navigate(['/master/locations']); }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      EMPTY: 'status-empty', EMPTY_PALLET: 'status-empty-pallet',
      OCCUPIED: 'status-occupied', RESERVED: 'status-reserved',
      BLOCKED: 'status-blocked', MAINTENANCE: 'status-maintenance',
    };
    return map[status] ?? '';
  }
}