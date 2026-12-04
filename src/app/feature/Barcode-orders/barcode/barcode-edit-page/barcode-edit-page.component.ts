import {
  Component, OnDestroy, OnInit, AfterViewInit, HostListener,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import {
  ReactiveFormsModule, FormBuilder, FormGroup, FormArray,
  Validators, AbstractControl, FormControl,
} from '@angular/forms';
import { Subject, takeUntil, debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';
import { OverlayModule } from '@angular/cdk/overlay';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { ConnectedPosition } from '@angular/cdk/overlay';
import {
  BarcodeService, Barcode, BarcodeStatus, BarcodeStockStatus,
  UpdateBarcodePayload, UpdateBreakdownCreatePayload, UpdateBreakdownItemPayload,
} from '@core/services/auth/barcode.service';
import { Material } from '@core/services/auth/material.service';
import { MatInfoDialogComponent } from './mat-info-dialog/mat-info-dialog.component';
import { Title } from '@angular/platform-browser';
type BreakdownRowForm = FormGroup<{
  id: any; matId: any; quantity: any; quantityDispatched: any;
  isNew: any; isDeleted: any; showDropdown: any; isSearching: any; matData: any;
}>;

@Component({
  selector: 'app-barcode-edit-page',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterModule,
    MatButtonModule, MatIconModule, MatInputModule,
    MatSnackBarModule, MatProgressSpinnerModule, MatTooltipModule,
    MatSelectModule, MatFormFieldModule, MatChipsModule,
    MatDialogModule, MatDividerModule, OverlayModule,
  ],
  templateUrl: './barcode-edit-page.component.html',
  styleUrls: ['./barcode-edit-page.component.scss'],
})
export class BarcodeEditPageComponent implements OnInit, AfterViewInit, OnDestroy {
  barcodeId!: number;
  barcode: Barcode | null = null;
  isLoading = false;
  isSaving  = false;

  focusedField: string | null = null;
  private openSelectName: string | null = null;
  private originalMasterValues: Record<string, any> = {};
  private matSearchControls = new Map<AbstractControl, FormControl<string>>();
  private searchResultsMap  = new Map<AbstractControl, Material[]>();
  private searchSubjects    = new Map<AbstractControl, Subject<string>>();

  visibleRows: BreakdownRowForm[] = [];

  // ── Dropdown options ──────────────────────────────────────────
  stackerOptions = [
    { label: 'S1 – Stacker 1', value: 'S1' },
    { label: 'S2 – Stacker 2', value: 'S2' },
    { label: 'S3 – Stacker 3', value: 'S3' },
    { label: 'S4 – Stacker 4', value: 'S4' },
  ];

  columnOptions: string[] = Array.from({ length: 37 }, (_, i) => `C${i + 1}`);
  rowOptions: string[]    = Array.from({ length: 5 }, (_, i) => `R${i + 1}`);

  directionOptions = [
    { label: 'L0 – Left',  value: 'L0' },
    { label: 'R1 – Right', value: 'R1' },
  ];

  dipOptions = [
    { label: 'D1 – Dip 1', value: 'D1' },
    { label: 'D2 – Dip 2', value: 'D2' },
  ];

  barcodeStatusOptions = [
    { label: 'Inbound',   value: BarcodeStatus.INBOUND   },
    { label: 'Outbound',  value: BarcodeStatus.OUTBOUND  },
    { label: 'Pending',   value: BarcodeStatus.PENDING   },
    { label: 'Completed', value: BarcodeStatus.COMPLETED },
  ];

  stockStatusOptions = [
    { label: 'Available', value: BarcodeStockStatus.AVAILABLE },
    { label: 'Consumed',  value: BarcodeStockStatus.CONSUMED  },
  ];

  // ── Form ──────────────────────────────────────────────────────
  form = this.fb.group({
    stackerNumber:  this.fb.control<string | null>(null, Validators.required),
    columnNumber:   this.fb.control<string | null>(null, Validators.required),
    rowNumber:      this.fb.control<string | null>(null, Validators.required),
    direction:      this.fb.control<string | null>(null, Validators.required),
    dipNumber:      this.fb.control<string | null>(null, Validators.required),
    barcodeStatus:  this.fb.control<BarcodeStatus | null>(BarcodeStatus.PENDING, Validators.required),
    stockStatus:    this.fb.control<BarcodeStockStatus | null>(BarcodeStockStatus.AVAILABLE, Validators.required),
    breakdown:      this.fb.array([]),
  });

  private destroy$ = new Subject<void>();

  constructor(
    private route:   ActivatedRoute,
    private fb:      FormBuilder,
    private service: BarcodeService,
    private snack:   MatSnackBar,
    private router:  Router,
    private dialog:  MatDialog,
    private title:   Title,
  ) {}

  @HostListener('document:click')
  onDocumentClick(): void {
    this.breakdownArray.controls.forEach((ctrl) => ctrl.patchValue({ showDropdown: false }));
  }

  ngOnInit(): void {
    this.title.setTitle('Edit Barcode');
    this.barcodeId = Number(this.route.snapshot.paramMap.get('barcodeId'));
    if (!this.barcodeId || isNaN(this.barcodeId)) {
      this.snack.open('Invalid barcode ID', 'Close', { duration: 3000 });
      this.router.navigate(['/barcodes/barcode-orders']);
      return;
    }
    // this.loadData();
  }

  ngAfterViewInit(): void {}

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.searchSubjects.forEach((s) => s.complete());
  }

  onSelectOpenedChange(isOpen: boolean, fieldName: string): void {
    if (isOpen) {
      this.focusedField = fieldName;
    } else {
      const control = this.form.get(fieldName);
      if (!control?.value) this.focusedField = null;
      this.openSelectName = null;
    }
  }

  // ── Storage location ──────────────────────────────────────────
  // Format: S1-C1-R1-L0-D1  →  stacker-column-row-direction-dip
  get storageLocationPreview(): string {
    const { stackerNumber, columnNumber, rowNumber, direction, dipNumber } = this.form.value;
    if (!stackerNumber && !columnNumber && !rowNumber && !direction && !dipNumber) return '';
    return [stackerNumber, columnNumber, rowNumber, direction, dipNumber]
      .filter(v => v !== null && v !== undefined && v !== '')
      .join('-');
  }

  private buildStorageLocation(): string { return this.storageLocationPreview; }

  // Format: S1-C1-R1-L0-D1
  private parseStorageLocation(loc: string): void {
    if (!loc) return;
    const [stackerNumber, columnNumber, rowNumber, direction, dipNumber] = loc.split('-');
    this.form.patchValue({
      stackerNumber: stackerNumber ?? null,
      columnNumber:  columnNumber  ?? null,
      rowNumber:     rowNumber     ?? null,
      direction:     direction     ?? null,
      dipNumber:     dipNumber     ?? null,
    });
  }

  get breakdownArray(): FormArray { return this.form.get('breakdown') as FormArray; }

  get canSave(): boolean {
    if (this.isSaving || this.isLoading) return false;

    const { stackerNumber, columnNumber, rowNumber, direction, dipNumber } = this.form.value;
    const anyFilled = stackerNumber || columnNumber || rowNumber || direction || dipNumber;
    const allFilled = stackerNumber && columnNumber && rowNumber && direction && dipNumber;
    if (anyFilled && !allFilled) return false;

    const hasAnyChange =
      this.hasBreakdownChanges() ||
      this.hasValidStorageChange() ||
      this.hasOtherFieldChanges();
    if (!hasAnyChange) return false;

    const hasInvalidBreakdown = this.visibleRows.some(row => {
      const matId    = row.get('matId')?.value;
      const qty      = Number(row.get('quantity')?.value || 0);
      const dispatch = Number(row.get('quantityDispatched')?.value || 0);
      return !matId || qty <= 0 || dispatch > qty;
    });

    return !hasInvalidBreakdown;
  }

  hasValidStorageChange(): boolean {
    if (!this.barcode) return false;
    const { stackerNumber, columnNumber, rowNumber, direction, dipNumber } = this.form.value;
    if (!(stackerNumber && columnNumber && rowNumber && direction && dipNumber)) return false;
    return this.buildStorageLocation() !== (this.barcode.storageLocation || '');
  }

  hasBreakdownChanges(): boolean {
    if (!this.barcode) return false;
    const original = this.barcode.breakdowns || [];
    for (const rowCtrl of this.breakdownArray.controls) {
      const row = rowCtrl.value;
      if (row.isNew && !row.isDeleted) return true;
      if (row.isDeleted) return true;
      const orig = original.find(b => Number(b.id) === Number(row.id));
      if (!orig) continue;
      if (
        Number(row.matId)              !== Number(orig.matId)              ||
        Number(row.quantity)           !== Number(orig.quantity)           ||
        Number(row.quantityDispatched) !== Number(orig.quantityDispatched)
      ) return true;
    }
    return false;
  }

  hasOtherFieldChanges(): boolean {
    if (!this.barcode) return false;
    return (
      this.form.value.barcodeStatus !== this.barcode.barcodeStatus ||
      this.form.value.stockStatus   !== this.barcode.stockStatus
    );
  }

  // // ── Load ──────────────────────────────────────────────────────
  // loadData(): void {
  //   this.isLoading = true;
  //   this.service.getBarcodeForEdit(this.barcodeId).pipe(takeUntil(this.destroy$)).subscribe({
  //     next: (res) => {
  //       this.barcode = res;
  //       this.parseStorageLocation(res.storageLocation || '');
  //       this.form.patchValue({
  //         barcodeStatus: res.barcodeStatus ?? BarcodeStatus.PENDING,
  //         stockStatus:   res.stockStatus   ?? BarcodeStockStatus.AVAILABLE,
  //       });
  //       this.originalMasterValues = {
  //         stackerNumber:  this.form.value.stackerNumber,
  //         columnNumber:   this.form.value.columnNumber,
  //         rowNumber:      this.form.value.rowNumber,
  //         direction:      this.form.value.direction,
  //         dipNumber:      this.form.value.dipNumber,
  //         barcodeStatus:  this.form.value.barcodeStatus,
  //         stockStatus:    this.form.value.stockStatus,
  //       };
  //       this.breakdownArray.clear();
  //       (res.breakdowns || []).forEach((b) => this.breakdownArray.push(this.createBreakdownRow(b)));
  //       this.refreshRows();
  //       this.isLoading = false;
  //     },
  //     error: () => {
  //       this.isLoading = false;
  //       this.snack.open('Failed to load barcode details', 'Close', { duration: 3000 });
  //     },
  //   });
  // }

  // // ── Create row ────────────────────────────────────────────────
  // createBreakdownRow(item?: any): BreakdownRowForm {
  //   const group = this.fb.group({
  //     id:                 [item?.id ?? null],
  //     matId:              [item?.matId ?? null, Validators.required],
  //     quantity:           [item?.quantity ?? null, [Validators.required, Validators.min(0.01)]],
  //     quantityDispatched: [item?.quantityDispatched ?? 0, [Validators.min(0)]],
  //     isNew:              [!item?.id],
  //     isDeleted:          [false],
  //     showDropdown:       [false],
  //     isSearching:        [false],
  //     matData:            [item?.matData ?? null],
  //   }) as BreakdownRowForm;

  //   const searchCtrl = new FormControl<string>(
  //     item?.matId ? String(item.matId) : '', { nonNullable: true },
  //   );
  //   this.matSearchControls.set(group, searchCtrl);
  //   this.searchResultsMap.set(group, []);

  //   const subject = new Subject<string>();
  //   this.searchSubjects.set(group, subject);

  //   subject.pipe(
  //     debounceTime(200),
  //     distinctUntilChanged(),
  //     takeUntil(this.destroy$),
  //     switchMap((term) => {
  //       const cleaned = (term ?? '').trim();
  //       if (cleaned.length < 4) {
  //         this.searchResultsMap.set(group, []);
  //         group.patchValue({ showDropdown: false, isSearching: false });
  //         return of([]);
  //       }
  //       group.patchValue({ isSearching: true, showDropdown: false });
  //       return this.service.searchMaterialOptions(cleaned);
  //     }),
  //   ).subscribe({
  //     next: (results: any[]) => {
  //       const mapped: Material[] = (results ?? []).map((r: any) => ({
  //         matId: r.matId, desc: r.desc ?? r.shortDesc ?? r.matDesc ?? '',
  //         matType: r.matType ?? '', uom: r.uom ?? '', isActive: r.isActive ?? true,
  //       }));
  //       this.searchResultsMap.set(group, mapped);
  //       group.patchValue({ isSearching: false, showDropdown: mapped.length > 0 });
  //     },
  //     error: () => {
  //       this.searchResultsMap.set(group, []);
  //       group.patchValue({ isSearching: false, showDropdown: false });
  //     },
  //   });

  //   searchCtrl.valueChanges.pipe(takeUntil(this.destroy$)).subscribe((val) => {
  //     if (!val) group.patchValue({ matId: null, matData: null });
  //     subject.next(val ?? '');
  //   });

  //   return group;
  // }

  isMasterFieldChanged(fieldName: string): boolean {
    if (!this.originalMasterValues) return false;
    return this.form.get(fieldName)?.value !== this.originalMasterValues[fieldName];
  }

  refreshRows(): void {
    this.visibleRows = this.breakdownArray.controls.filter(
      (ctrl) => !ctrl.get('isDeleted')?.value,
    ) as BreakdownRowForm[];
  }

  // addRow(): void {
  //   this.breakdownArray.push(this.createBreakdownRow());
  //   this.refreshRows();
  // }

  removeRow(index: number): void {
    const row = this.visibleRows[index];
    if (!row) return;
    const realIndex = this.breakdownArray.controls.indexOf(row);
    if (row.get('isNew')?.value) {
      this.breakdownArray.removeAt(realIndex);
    } else {
      row.patchValue({ isDeleted: true });
    }
    this.refreshRows();
  }

  getMatSearchControl(row: AbstractControl): FormControl<string> {
    return this.matSearchControls.get(row)!;
  }

  onMatSearchBlur(row: AbstractControl): void {
    setTimeout(() => row.patchValue({ showDropdown: false }), 200);
  }

  selectMaterial(row: AbstractControl, mat: Material): void {
    row.patchValue({ matId: mat.matId, matData: mat, showDropdown: false, isSearching: false });
    const ctrl = this.matSearchControls.get(row);
    if (ctrl) ctrl.setValue(String(mat.matId), { emitEvent: false });
    this.searchResultsMap.set(row, []);
  }

  clearMatSelection(row: AbstractControl): void {
    row.patchValue({ matId: null, matData: null, showDropdown: false });
    const ctrl = this.matSearchControls.get(row);
    if (ctrl) ctrl.setValue('', { emitEvent: false });
    this.searchResultsMap.set(row, []);
  }

  getSearchResults(row: AbstractControl): Material[]  { return this.searchResultsMap.get(row) ?? []; }

  getMatData(row: AbstractControl): Material | null {
    const inForm = row.get('matData')?.value;
    if (inForm) return inForm as Material;
    const rowId = row.get('id')?.value;
    if (rowId && this.barcode?.breakdowns?.length) {
      const b = this.barcode.breakdowns.find((bd) => Number(bd.id) === Number(rowId));
      return (b?.matData as Material) ?? null;
    }
    return null;
  }

  getMatShortDesc(row: AbstractControl): string { return this.getMatData(row)?.desc || '—'; }
  getMatType(row: AbstractControl): string      { return this.getMatData(row)?.matType   || '—'; }

  openMatInfoDialog(row: AbstractControl): void {
    const mat = this.getMatData(row);
    if (!mat) return;
    this.dialog.open(MatInfoDialogComponent, {
      data: { material: mat }, width: '420px', maxWidth: '85vw',
      panelClass: 'mat-info-dialog-panel', autoFocus: false, restoreFocus: false,
    });
  }

  overlayPositions: ConnectedPosition[] = [
    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top'    },
    { originX: 'start', originY: 'top',    overlayX: 'start', overlayY: 'bottom' },
  ];

  isChanged(row: AbstractControl, field: string): boolean {
    const rowId = row.get('id')?.value;
    if (!rowId || !this.barcode?.breakdowns) return false;
    const original = this.barcode.breakdowns.find((b) => Number(b.id) === Number(rowId));
    if (!original) return false;
    return Number(row.get(field)?.value) !== Number((original as any)[field]);
  }

  getRemaining(row: AbstractControl): number {
    return Number(row.get('quantity')?.value || 0) - Number(row.get('quantityDispatched')?.value || 0);
  }

  isNew(row: AbstractControl): boolean { return !!row.get('isNew')?.value; }

  goBack(): void        { this.router.navigate(['/barcodes/barcode-orders']); }
  goToBreakdown(): void { this.router.navigate(['/barcodes/barcode-orders', this.barcodeId, 'breakdown']); }

  onSave(): void {
    if (!this.canSave || !this.barcode) return;
    const currentUserId = Number(localStorage.getItem('decodedId'));
    if (!currentUserId) {
      this.snack.open('User not found. Please login again.', 'Close', { duration: 3000 }); return;
    }

    const payload: UpdateBarcodePayload = { updatedBy: currentUserId };
    const newLoc = this.buildStorageLocation();

    if (newLoc !== (this.barcode.storageLocation || ''))              payload.storageLocation = newLoc;
    if (this.form.value.barcodeStatus !== this.barcode.barcodeStatus) payload.barcodeStatus   = this.form.value.barcodeStatus as BarcodeStatus;
    if (this.form.value.stockStatus   !== this.barcode.stockStatus)   payload.stockStatus     = this.form.value.stockStatus   as BarcodeStockStatus;

    const create: UpdateBreakdownCreatePayload[] = [];
    const update: UpdateBreakdownItemPayload[]   = [];
    const del:    number[]                       = [];

    try {
      this.breakdownArray.controls.forEach((rowCtrl) => {
        const row        = rowCtrl.value;
        const qty        = Number(row.quantity || 0);
        const dispatched = Number(row.quantityDispatched || 0);

        if (row.isDeleted && row.id) { del.push(Number(row.id)); return; }
        if (row.isDeleted) return;

        if (dispatched > qty) {
          this.snack.open(`Dispatched cannot exceed quantity for Mat ID ${row.matId || '-'}`, 'Close', { duration: 3000 });
          throw new Error('validation');
        }

        if (row.isNew) { create.push({ matId: Number(row.matId), quantity: qty }); return; }

        const original = (this.barcode?.breakdowns || []).find((b) => Number(b.id) === Number(row.id));
        if (!original) return;

        const updateItem: UpdateBreakdownItemPayload = { id: Number(row.id) };
        let changed = false;
        if (Number(row.matId)              !== Number(original.matId))              { updateItem.matId              = Number(row.matId); changed = true; }
        if (Number(row.quantity)           !== Number(original.quantity))           { updateItem.quantity           = qty;               changed = true; }
        if (Number(row.quantityDispatched) !== Number(original.quantityDispatched)) { updateItem.quantityDispatched = dispatched;        changed = true; }
        if (changed) update.push(updateItem);
      });
    } catch { return; }

    if (create.length || update.length || del.length) {
      payload.breakdown = {};
      if (create.length) payload.breakdown.create = create;
      if (update.length) payload.breakdown.update = update;
      if (del.length)    payload.breakdown.delete = del;
    }

    if (!payload.storageLocation && !payload.barcodeStatus && !payload.stockStatus && !payload.breakdown) {
      this.snack.open('No changes detected', 'Close', { duration: 2500 }); return;
    }

    this.isSaving = true;
    this.service.updateBarcode(this.barcodeId, payload).subscribe({
      next: () => {
        this.isSaving = false;
        this.snack.open('Barcode updated successfully', 'Close', { duration: 3000 });
        this.router.navigate(['/barcodes/barcode-orders']);
      },
      error: () => {
        this.isSaving = false;
        this.snack.open('Failed to update barcode', 'Close', { duration: 3000 });
      },
    });
  }
}