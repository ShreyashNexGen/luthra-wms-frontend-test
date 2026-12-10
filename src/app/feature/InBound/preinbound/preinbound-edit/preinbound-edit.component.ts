import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormArray, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subject, takeUntil } from 'rxjs';
import {
  UpdateVoucherOverviewPayload,
  VoucherDetail,
  VoucherOverviewService,
} from 'src/app/core/services/auth/voucher-overview.service';
import { PreinboundService } from 'src/app/core/services/auth/preinbound.service';
import { AsrsStage, InboundStep, PreinboundDetail, PreinboundStatus } from '../preinbound.model';
import { MaterialAutocompleteComponent } from '@shared/material-autocomplete/material-autocomplete.component';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';
import { Material } from '@core/services/auth/material.service';
import { Title } from '@angular/platform-browser';

@Component({
  selector: 'app-preinbound-edit',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, FormsModule, RouterModule,
    MatProgressSpinnerModule, MatTooltipModule, MatSnackBarModule,
    MaterialAutocompleteComponent, BreadcrumbHeaderComponent,
  ],
  templateUrl: './preinbound-edit.component.html',
  styleUrls: ['./preinbound-edit.component.scss'],
})
export class PreinboundEditComponent implements OnInit, OnDestroy {
  form!: FormGroup;
  saving = false;
  loading = true;
  record!: VoucherDetail;
  deletedDetailIds: number[] = [];
  initialHeaderValues: any = {};
  initialDetailsMap = new Map<number, any>();

  statusOptions = [
    { label: 'Open',             value: PreinboundStatus.OPEN             },
    { label: 'In Progress',      value: PreinboundStatus.IN_PROGRESS      },
    { label: 'Partial Complete', value: PreinboundStatus.PARTIAL_COMPLETE },
    { label: 'Complete',         value: PreinboundStatus.COMPLETE         },
    { label: 'On Hold',          value: PreinboundStatus.ON_HOLD          },
    { label: 'Cancelled',        value: PreinboundStatus.CANCELLED        },
    { label: 'NG Quality',       value: PreinboundStatus.NG_QUALITY       },
  ];
  stepOptions: Array<{ label: string; value: number }> = [
    { label: 'Preinbound',    value: 1 },
    { label: 'Quality Check', value: 2 },
    { label: 'Palletization', value: 3 },
    { label: 'Putaway',       value: 4 },
    { label: 'Summary',       value: 5 },
  ];
  PreinboundStatus = PreinboundStatus;
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private svc: VoucherOverviewService,
    private preinboundSvc: PreinboundService,
    private snack: MatSnackBar,
    public router: Router,
    private route: ActivatedRoute,
    private title: Title,
  ) {}

  ngOnInit(): void {
    this.title.setTitle('Edit Preinbound Order');
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.preinboundSvc.getStages().pipe(takeUntil(this.destroy$)).subscribe({
      next: (stages: AsrsStage[]) => {
        if (Array.isArray(stages) && stages.length > 0) {
          this.stepOptions = stages.map((s) => ({ label: s.stageName, value: s.stageId }));
        }
      },
      error: () => {},
    });
    this.form = this.fb.group({
      status: ['', Validators.required],
      currentStep: [null, Validators.required],
      details: this.fb.array([]),
    });
    this.svc.getVoucherOverview(id).pipe(takeUntil(this.destroy$)).subscribe({
      next: (record) => {
        this.record = record;
        this.initialHeaderValues = { status: record.status, currentStep: record.currentStep };
        this.form.patchValue(this.initialHeaderValues);
        for (const detail of record.preinboundDetails || []) {
          this.initialDetailsMap.set(detail.preinboundDetailId, {
            itemNo: detail.itemNo || '',
            matId: Number(detail.matId),
            batchNo: detail.batchNo || '',
            receivedQuantity: detail.receivedQuantity,
          });
          this.details.push(this.createDetailGroup(detail));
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

  private getNextItemNo(): string {
    const maxNum = this.details.controls.reduce((max, row) => {
      const parsed = Number.parseInt(String(row.get('itemNo')?.value || '0'), 10);
      return Number.isFinite(parsed) && parsed > max ? parsed : max;
    }, 0);
    return String(maxNum + 10).padStart(6, '0');
  }

  createDetailGroup(detail?: PreinboundDetail): FormGroup {
    const defaultItemNo = detail?.itemNo || this.getNextItemNo();
    return this.fb.group({
      preinboundDetailId: [detail?.preinboundDetailId || null],
      itemNo: [defaultItemNo, [Validators.required]],
      materialCode: [detail?.materialCode || detail?.matData?.matNo || ''],
      // matId is always set via the Mat No/Description autocomplete —
      // a numeric id, never free-typed — so no digit-pattern validator needed.
      matId: [detail ? Number(detail.matId) : null, [Validators.required]],
      // Read-only, display-only material fields (never sent to the API).
      matNo: [detail?.matData?.matNo || ''],
      desc: [detail?.matData?.desc || '—'],
      matCategory: [detail?.matData?.matCategory || '—'],
      uom: [detail?.unit || detail?.matData?.uom || '—'],
      batchNo: [detail?.batchNo || ''],
      receivedQuantity: [detail?.receivedQuantity || 0, [Validators.required, Validators.min(0.001)]],
      qtyToASRS: [detail?.qtyToASRS || 0],
      qtyInASRS: [detail?.qtyInASRS || 0],
      barcodeValue: [detail?.barcodeValue || ''],
      isNew: [!detail],
    });
  }

  addDetailRow(): void {
    this.details.push(this.createDetailGroup());
  }

  deleteDetailRow(index: number): void {
    const id = this.details.at(index).get('preinboundDetailId')?.value;
    if (id) this.deletedDetailIds.push(id);
    this.details.removeAt(index);
  }

  /**
   * Fired by the material autocomplete when the user picks (or clears) a material,
   * so the read-only cells in that row update immediately instead of showing stale data.
   */
  onMaterialSelected(index: number, material: Material | null): void {
    this.details.at(index).patchValue(
      {
        materialCode: material?.matNo || '',
        matNo: material?.matNo || '',
        desc: material?.desc || '—',
        matCategory: material?.matCategory || '—',
        uom: material?.uom || '—',
      },
      { emitEvent: false },
    );
  }

  hasCategory(row: AbstractControl): boolean {
    const v = row.get('matCategory')?.value;
    return !!v && v !== '—';
  }

  isHeaderFieldDirty(name: string): boolean {
    return String(this.form.get(name)?.value) !== String(this.initialHeaderValues[name]);
  }

  isCellDirty(index: number, name: string): boolean {
    const row = this.details.at(index);
    if (row.get('isNew')?.value) return false;
    const initial = this.initialDetailsMap.get(row.get('preinboundDetailId')?.value);
    if (!initial) return true;
    const current = row.get(name)?.value;
    return name === 'receivedQuantity' || name === 'matId'
      ? Number(current) !== Number(initial[name])
      : String(current ?? '') !== String(initial[name] ?? '');
  }

  get hasChanges(): boolean {
    if (['status', 'currentStep'].some((name) => this.isHeaderFieldDirty(name))) return true;
    if (this.deletedDetailIds.length) return true;
    return this.details.controls.some((row, index) =>
      row.get('isNew')?.value ||
      ['itemNo', 'matId', 'batchNo', 'receivedQuantity'].some((name) => this.isCellDirty(index, name)),
    );
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    const payload: UpdateVoucherOverviewPayload = {};
    if (this.isHeaderFieldDirty('status')) payload.status = this.form.get('status')?.value;
    if (this.isHeaderFieldDirty('currentStep')) payload.currentStep = this.form.get('currentStep')?.value;

    const create: any[] = [];
    const update: any[] = [];
    this.details.controls.forEach((row, index) => {
      if (row.get('isNew')?.value) {
        const uom = row.get('uom')?.value;
        create.push({
          itemNo: String(row.get('itemNo')?.value || '').trim() || undefined,
          matId: Number(row.get('matId')?.value),
          materialCode: row.get('materialCode')?.value || undefined,
          unit: uom && uom !== '—' ? uom : undefined,
          batchNo: row.get('batchNo')?.value || undefined,
          receivedQuantity: Number(row.get('receivedQuantity')?.value),
        });
        return;
      }
      const change: any = { id: row.get('preinboundDetailId')?.value };
      if (this.isCellDirty(index, 'itemNo')) change.itemNo = String(row.get('itemNo')?.value || '').trim();
      if (this.isCellDirty(index, 'matId')) {
        change.matId = Number(row.get('matId')?.value);
        const matCode = row.get('materialCode')?.value;
        if (matCode) change.materialCode = matCode;
        const uom = row.get('uom')?.value;
        if (uom && uom !== '—') change.unit = uom;
      }
      if (this.isCellDirty(index, 'batchNo')) change.batchNo = row.get('batchNo')?.value || null;
      if (this.isCellDirty(index, 'receivedQuantity')) {
        change.receivedQuantity = Number(row.get('receivedQuantity')?.value);
      }
      if (Object.keys(change).length > 1) update.push(change);
    });
    const breakdown: any = {};
    if (create.length) breakdown.create = create;
    if (update.length) breakdown.update = update;
    if (this.deletedDetailIds.length) breakdown.delete = this.deletedDetailIds;
    if (Object.keys(breakdown).length) payload.breakdown = breakdown;

    this.svc.updateVoucherOverview(this.record.preinboundId, payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.snack.open('Changes saved successfully.', 'Close', { duration: 2500 });
          this.cancel();
        },
        error: (error) => {
          this.saving = false;
          const raw = error?.error?.message ?? error?.message?.message ?? error?.message;
          const msg = Array.isArray(raw) ? raw.join(' ') : (typeof raw === 'string' && raw.trim() ? raw : 'Save failed.');
          this.snack.open(msg, 'Close', { duration: 4000 });
        },
      });
  }

  getStatusClass(status: string): string {
    if (status === PreinboundStatus.COMPLETE) return 'bdg-done';
    if (status === PreinboundStatus.ON_HOLD) return 'bdg-hold';
    return 'bdg-inprog';
  }

  getTypeClass(_type?: string): string {
    return 'bdg-sto';
  }

  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', route: '/dashboard' },
    { label: 'Inbound', route: '/inbound/preinbound' },
    { label: 'Preinbound', route: '/inbound/preinbound' },
    { label: 'Edit Order', active: true },
  ];

  cancel(): void {
    this.router.navigate(['/inbound/preinbound']);
  }
}