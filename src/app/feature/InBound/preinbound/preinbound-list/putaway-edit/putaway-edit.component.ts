import { CommonModule } from '@angular/common';
import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ConnectedPosition, Overlay, OverlayModule, ScrollStrategy } from '@angular/cdk/overlay';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subject, of, catchError, debounceTime, distinctUntilChanged, switchMap, takeUntil } from 'rxjs';
import { PreinboundService } from 'src/app/core/services/auth/preinbound.service';
import { Location, LocationService, LocationStatus } from 'src/app/core/services/auth/locations.service';
import { InboundStep } from '../../preinbound.model';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';

@Component({
  selector: 'app-putaway-edit',
  standalone: true,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule, OverlayModule, MatProgressSpinnerModule,
    MatSnackBarModule, MatTooltipModule, BreadcrumbHeaderComponent,
  ],
  templateUrl: './putaway-edit.component.html',
  styleUrls: ['../../preinbound-edit/preinbound-edit.component.scss'],
})
export class PutawayEditComponent implements OnInit, OnDestroy {
  form!: FormGroup;
  record: any;
  loading = true;
  saving = false;
  deletedIds: number[] = [];
  initialRows = new Map<number, any>();
  initialRemarks = '';
  initialLocationId: number | null = null;
  locations: Location[] = [];
  locationSearch = '';
  locationDropdownOpen = false;
  locationLoading = false;
  locationPanelWidth = 260;
  LocationStatus = LocationStatus;
  scrollStrategy: ScrollStrategy;
  overlayPositions: ConnectedPosition[] = [
    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
    { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
  ];
  private locationSearch$ = new Subject<string>();
  private destroy$ = new Subject<void>();
  @ViewChild('locationDropdownRef') locationDropdownRef?: ElementRef<HTMLElement>;
  @ViewChild('locationOrigin', { read: ElementRef }) locationOriginEl?: ElementRef<HTMLElement>;

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.locationDropdownOpen) return;
    const el = this.locationDropdownRef?.nativeElement;
    if (el && !el.contains(event.target as Node)) {
      this.locationDropdownOpen = false;
    }
  }

  constructor(
    private fb: FormBuilder,
    private svc: PreinboundService,
    private locationSvc: LocationService,
    private overlay: Overlay,
    private route: ActivatedRoute,
    public router: Router,
    private snack: MatSnackBar,
  ) {
    this.scrollStrategy = this.overlay.scrollStrategies.reposition();
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.form = this.fb.group({
      locationId: [null],
      remarks: [''],
      details: this.fb.array([]),
    });

    this.locationSearch$
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        switchMap((term) => {
          const q = term.trim();
          if (!q) {
            this.locationLoading = false;
            return of({ data: [] as Location[] });
          }
          this.locationLoading = true;
          return this.locationSvc.getLocations({ locationCode: q }, 1, 25).pipe(
            catchError(() => of({ data: [] as Location[] })),
          );
        }),
        takeUntil(this.destroy$),
      )
      .subscribe((res) => {
        this.locationLoading = false;
        this.locations = res.data || [];
      });

    this.svc.getPutawayOverviewDetails(id).pipe(takeUntil(this.destroy$)).subscribe({
      next: (record) => {
        this.record = record;
        this.initialRemarks = record.remarks || '';
        this.initialLocationId = record.locationId ? Number(record.locationId) : null;
        this.locationSearch = record.storageLocation || '';
        this.form.patchValue({
          locationId: this.initialLocationId,
          remarks: this.initialRemarks,
        });
        for (const detail of record.inboundDetails || []) {
          this.initialRows.set(detail.inboundDetailId, {
            batchNo: detail.batchNo || '',
            quantity: Number(detail.quantity),
          });
          this.details.push(this.createRow(detail));
        }
        this.loading = false;
      },
      error: () => this.cancel(),
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get details(): FormArray {
    return this.form.get('details') as FormArray;
  }

  createRow(detail: any): FormGroup {
    return this.fb.group({
      inboundDetailId: [detail.inboundDetailId],
      preinboundDetailId: [detail.preinboundDetailId],
      matId: [detail.matId],
      inboundDelivery: [detail.inboundDelivery],
      desc: [detail.matData?.desc || '—'],
      uom: [detail.matData?.uom || '—'],
      batchNo: [detail.batchNo || ''],
      quantity: [Number(detail.quantity), [Validators.required, Validators.min(0.001)]],
    });
  }

  deleteRow(index: number): void {
    this.deletedIds.push(this.details.at(index).get('inboundDetailId')?.value);
    this.details.removeAt(index);
  }

  isDirty(index: number, field: string): boolean {
    const row = this.details.at(index);
    const initial = this.initialRows.get(row.get('inboundDetailId')?.value);
    if (!initial) return true;
    return field === 'quantity'
      ? Number(row.get(field)?.value) !== Number(initial[field])
      : String(row.get(field)?.value || '') !== String(initial[field] || '');
  }

  onLocationSearchInput(value: string): void {
    this.locationSearch = value;
    this.updatePanelWidth();
    this.locationDropdownOpen = true;
    this.locationSearch$.next(value);
  }

  onLocationSearchFocus(): void {
    this.updatePanelWidth();
    this.locationDropdownOpen = true;
    if (this.locationSearch.trim() && this.locations.length === 0) {
      this.locationSearch$.next(this.locationSearch);
    }
  }

  private updatePanelWidth(): void {
    const w =
      this.locationOriginEl?.nativeElement?.getBoundingClientRect().width ||
      this.locationDropdownRef?.nativeElement?.getBoundingClientRect().width;
    if (w && w > 0) this.locationPanelWidth = w;
  }

  selectLocation(loc: Location): void {
    if (this.isLocationDisabled(loc)) return;
    this.form.patchValue({ locationId: loc.locationId });
    this.locationSearch = loc.locationCode;
    this.locationDropdownOpen = false;
  }

  clearLocation(event: MouseEvent): void {
    event.stopPropagation();
    this.form.patchValue({ locationId: null });
    this.locationSearch = '';
    this.locations = [];
    this.locationDropdownOpen = false;
  }

  isLocationDisabled(loc: Location): boolean {
    return (
      (loc.locationStatus === LocationStatus.BLOCKED ||
        loc.locationStatus === LocationStatus.MAINTENANCE) &&
      loc.locationId !== this.initialLocationId
    );
  }

  private isLocationDirty(): boolean {
    const raw = this.form.get('locationId')?.value;
    const current = raw === null || raw === '' || raw === undefined ? null : Number(raw);
    return current !== this.initialLocationId;
  }

  get hasChanges(): boolean {
    if (this.isLocationDirty()) return true;
    if (String(this.form.get('remarks')?.value || '') !== this.initialRemarks) return true;
    if (this.deletedIds.length) return true;
    return this.details.controls.some((_row, index) =>
      this.isDirty(index, 'batchNo') || this.isDirty(index, 'quantity'),
    );
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const update: any[] = [];
    this.details.controls.forEach((row, index) => {
      const change: any = { id: row.get('inboundDetailId')?.value };
      if (this.isDirty(index, 'batchNo')) change.batchNo = row.get('batchNo')?.value || '';
      if (this.isDirty(index, 'quantity')) change.quantity = Number(row.get('quantity')?.value);
      if (Object.keys(change).length > 1) update.push(change);
    });
    const payload: any = {};
    if (this.isLocationDirty()) {
      const rawLoc = this.form.get('locationId')?.value;
      payload.locationId = rawLoc === null || rawLoc === '' || rawLoc === undefined ? null : Number(rawLoc);
    }
    if (String(this.form.get('remarks')?.value || '') !== this.initialRemarks) {
      payload.remarks = this.form.get('remarks')?.value || '';
    }
    payload.breakdown = { update, delete: this.deletedIds };
    this.saving = true;
    this.svc.updatePutaway(this.record.inboundId, payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.snack.open('Putaway updated successfully.', 'Close', { duration: 2500 });
          this.cancel();
        },
        error: (error) => {
          this.saving = false;
          const msg = error?.error?.message ?? error?.message?.message ?? (typeof error?.message === 'string' ? error.message : '') ?? 'Putaway update failed.';
          this.snack.open(Array.isArray(msg) ? msg.join(' ') : msg, 'Close', { duration: 4000 });
        },
      });
  }

  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', route: '/dashboard' },
    { label: 'Inbound', route: '/inbound/preinbound', queryParams: { step: InboundStep.PREINBOUND } },
    { label: 'Preinbound', route: '/inbound/preinbound', queryParams: { step: InboundStep.PREINBOUND } },
    { label: 'Putaway', route: '/inbound/preinbound', queryParams: { step: InboundStep.PUTAWAY } },
    { label: 'Edit Putaway', active: true },
  ];

  cancel(): void {
    this.router.navigate(['/inbound/preinbound']);
  }
}
