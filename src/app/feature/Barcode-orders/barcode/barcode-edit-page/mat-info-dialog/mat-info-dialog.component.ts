import { Component, Inject, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { Subject, takeUntil } from 'rxjs';
import { CURRENCY_OPTIONS, Material, MaterialService } from '@core/services/auth/material.service';

/** Optional per-line figures (from a preinbound detail row) shown as a quantity summary. */
export interface MatInfoLineData {
  receivedQuantity?: number;
  acceptedQuantity?: number;
  rejectedQuantity?: number;
  qtyToASRS?: number;
  qtyInASRS?: number;
  qcStatus?: string;
  batchNo?: string;
  inboundDelivery?: string;
}

export interface MatInfoDialogData {
  /** At minimum { matId }. Anything else is used as a fallback until the full record loads. */
  material: Partial<Material> & { matId: number };
  expectedQuantity?: number;
  storageLocation?: string;
  putaways?: any[];
  line?: MatInfoLineData;
}

interface InfoField {
  label: string;
  value: string;
  mono?: boolean;
  kind?: 'type';
}

@Component({
  selector: 'app-mat-info-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule, MatDividerModule],
  template: `
    <div class="dialog-container">
      <!-- header -->
      <div class="dialog-header">
        <div class="header-left">
          <div class="header-icon"><mat-icon>inventory_2</mat-icon></div>
          <div class="header-text">
            <h2 class="dialog-title">Material Details</h2>
            <span class="dialog-subtitle">
              <ng-container *ngIf="material.matNo">Mat No {{ material.matNo }} · </ng-container>ID #{{ material.matId }}
            </span>
          </div>
        </div>
        <div class="header-right">
          <span class="status-pill" *ngIf="material.isActive !== undefined"
                [class.on]="material.isActive" [class.off]="!material.isActive">
            {{ material.isActive ? 'Active' : 'Inactive' }}
          </span>
          <button mat-icon-button class="close-btn" (click)="close()"><mat-icon>close</mat-icon></button>
        </div>
      </div>

      <mat-divider></mat-divider>

      <div class="dialog-body">
        <!-- description -->
        <div class="desc-banner">
          <p>{{ material.desc || '—' }}</p>
          <div class="banner-chips" *ngIf="material.matCategory || material.matType">
            <span class="chip chip-cat" *ngIf="material.matCategory">{{ material.matCategory }}</span>
            <span class="chip" *ngIf="material.matType" [ngClass]="'chip-type-' + material.matType.toLowerCase()">
              {{ material.matType }}
            </span>
          </div>
        </div>

        <!-- quantity summary (only when we were given a preinbound line) -->
        <div class="section" *ngIf="qtyTiles.length">
          <div class="section-head">
            <h4 class="section-title">Quantity on this line</h4>
            <span class="qc-pill" *ngIf="data.line?.qcStatus" [ngClass]="'qc-' + data.line!.qcStatus!.toLowerCase()">
              QC {{ data.line!.qcStatus }}
            </span>
          </div>
          <div class="qty-grid">
            <div class="qty-tile" *ngFor="let t of qtyTiles" [ngClass]="t.tone">
              <span class="qty-value">{{ t.value }}</span>
              <span class="qty-label">{{ t.label }}</span>
            </div>
          </div>
        </div>

        <!-- material master -->
        <div class="section">
          <div class="section-head">
            <h4 class="section-title">Material master</h4>
            <span class="loading-note" *ngIf="loading">Loading full record…</span>
          </div>
          <div class="info-grid">
            <div class="info-item" *ngFor="let f of fields">
              <span class="info-label">{{ f.label }}</span>
              <span *ngIf="f.kind === 'type' && f.value !== '—'" class="chip" [ngClass]="'chip-type-' + f.value.toLowerCase()">{{ f.value }}</span>
              <span *ngIf="f.kind !== 'type' || f.value === '—'" class="info-value" [class.mono]="f.mono">{{ f.value }}</span>
            </div>
          </div>
        </div>

        <!-- putaway history -->
        <div class="section">
          <div class="section-head">
            <h4 class="section-title">Putaway history</h4>
            <span class="loading-note" *ngIf="latestLocation">Last bin: <code>{{ latestLocation }}</code></span>
          </div>

          <div *ngIf="!data.putaways || data.putaways.length === 0" class="no-history">
            <mat-icon>info</mat-icon> No putaway logged yet.
          </div>

          <div class="table-scroll-container" *ngIf="data.putaways && data.putaways.length > 0">
            <table class="history-tbl">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Pallet</th>
                  <th>Bin</th>
                  <th class="num">Qty</th>
                  <th>Stage</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let p of data.putaways">
                  <td class="time-cell">{{ p.scannedAt | date:'dd MMM yyyy HH:mm' }}</td>
                  <td>{{ p.palletId ? '#' + p.palletId : '—' }}</td>
                  <td class="loc-cell"><code>{{ p.storageLocation || '—' }}</code></td>
                  <td class="num qty-cell">+{{ p.quantity }}</td>
                  <td>
                    <span class="stage" [ngClass]="p.status === 'Completed' ? 'stage-done' : 'stage-pending'">
                      {{ stageLabel(p.status) }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <mat-divider></mat-divider>

      <div class="dialog-footer">
        <button mat-raised-button class="btn-close" (click)="close()">Close</button>
      </div>
    </div>
  `,
  styles: [`
    .dialog-container { width: 100%; font-family: inherit; }

    .dialog-header { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 14px 20px; }
    .header-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .header-right { display: flex; align-items: center; gap: 6px; }
    .header-icon { width: 36px; height: 36px; border-radius: 8px; background: #eff6ff; display: flex; align-items: center; justify-content: center; color: #2563eb; flex-shrink: 0; }
    .header-icon mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .dialog-title { margin: 0; font-size: 15px; font-weight: 700; color: #111827; }
    .dialog-subtitle { font-size: 11px; color: #6b7280; font-weight: 500; }
    .close-btn { color: #9ca3af; }

    .status-pill { font-size: 10px; font-weight: 700; padding: 2px 9px; border-radius: 999px; }
    .status-pill.on  { background: #d1fae5; color: #065f46; }
    .status-pill.off { background: #fee2e2; color: #991b1b; }

    .dialog-body { padding: 14px 20px; display: flex; flex-direction: column; gap: 14px; max-height: 68vh; overflow-y: auto; }

    .desc-banner { background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #3b82f6; border-radius: 6px; padding: 9px 12px; display: flex; flex-direction: column; gap: 6px; }
    .desc-banner p { margin: 0; font-size: 12.5px; font-weight: 600; color: #1e293b; line-height: 1.4; }
    .banner-chips { display: flex; gap: 6px; flex-wrap: wrap; }

    .chip { display: inline-flex; align-items: center; padding: 1px 9px; border-radius: 999px; font-size: 10px; font-weight: 700; background: #f1f5f9; color: #475569; width: fit-content; line-height: 16px; }
    .chip-cat { background: #dbeafe; color: #1e3a8a; }
    .chip-type-liquid { background: #ecfeff; color: #155e75; }
    .chip-type-solid  { background: #fef3c7; color: #92400e; }
    .chip-type-powder { background: #f3e8ff; color: #6b21a8; }
    .chip-type-gas    { background: #fce7f3; color: #9d174d; }

    .section { display: flex; flex-direction: column; gap: 8px; }
    .section-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .section-title { margin: 0; font-size: 11px; font-weight: 800; color: #1e293b; letter-spacing: .02em; }
    .loading-note { font-size: 10px; color: #94a3b8; }
    .loading-note code { font-family: monospace; font-weight: 700; color: #1e3a5f; background: #f1f5f9; padding: 1px 5px; border-radius: 3px; }

    .qty-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .qty-tile { display: flex; flex-direction: column; gap: 1px; padding: 7px 10px; border-radius: 7px; background: #f8fafc; border: 1px solid #e2e8f0; }
    .qty-value { font-size: 15px; font-weight: 800; color: #1e293b; }
    .qty-label { font-size: 10px; font-weight: 600; color: #64748b; }
    .qty-tile.good { background: #f0fdf4; border-color: #bbf7d0; } .qty-tile.good .qty-value { color: #166534; }
    .qty-tile.bad  { background: #fef2f2; border-color: #fecaca; } .qty-tile.bad  .qty-value { color: #b91c1c; }
    .qty-tile.info { background: #eff6ff; border-color: #bfdbfe; } .qty-tile.info .qty-value { color: #1d4ed8; }
    .qty-tile.warn { background: #fffbeb; border-color: #fde68a; } .qty-tile.warn .qty-value { color: #92400e; }

    .qc-pill { font-size: 10px; font-weight: 700; padding: 1px 9px; border-radius: 999px; background: #f1f5f9; color: #475569; }
    .qc-passed  { background: #d1fae5; color: #065f46; }
    .qc-failed  { background: #fee2e2; color: #991b1b; }
    .qc-partial { background: #fef3c7; color: #92400e; }
    .qc-hold    { background: #fce7f3; color: #9d174d; }

    .info-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px 14px; }
    .info-item { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .info-label { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: #9ca3af; }
    .info-value { font-size: 12px; font-weight: 600; color: #111827; overflow-wrap: anywhere; }
    .info-value.mono { font-family: 'Courier New', monospace; font-weight: 800; color: #1e3a5f; }

    .no-history { font-size: 11px; color: #94a3b8; padding: 12px 0; display: flex; align-items: center; justify-content: center; gap: 4px; background: #fafafa; border-radius: 4px; }
    .no-history mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .table-scroll-container { max-height: 170px; overflow-y: auto; border: 1px solid #e2e8f0; border-radius: 6px; }

    .history-tbl { width: 100%; border-collapse: collapse; font-size: 11px; }
    .history-tbl th { background: #f8fafc; padding: 5px 8px; text-align: left; font-weight: 700; color: #475569; border-bottom: 1px solid #e2e8f0; position: sticky; top: 0; }
    .history-tbl td { padding: 5px 8px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
    .history-tbl tr:last-child td { border-bottom: none; }
    .history-tbl .num { text-align: right; }
    .time-cell { color: #64748b; white-space: nowrap; }
    .qty-cell { font-weight: 700; color: #166534; }
    .loc-cell code { font-family: monospace; font-weight: 700; color: #1e3a5f; }
    .stage { font-size: 10px; font-weight: 700; padding: 1px 8px; border-radius: 999px; }
    .stage-pending { background: #fef3c7; color: #92400e; }
    .stage-done { background: #d1fae5; color: #065f46; }

    .dialog-footer { padding: 10px 20px; display: flex; justify-content: flex-end; }
    .btn-close { border-radius: 6px !important; height: 32px !important; font-size: 12px !important; font-weight: 600 !important; background: #f3f4f6 !important; color: #111827 !important; box-shadow: none !important; }

    @media (max-width: 560px) {
      .info-grid { grid-template-columns: repeat(2, 1fr); }
      .qty-grid { grid-template-columns: repeat(2, 1fr); }
    }
  `],
})
export class MatInfoDialogComponent implements OnInit, OnDestroy {
  material: Partial<Material> & { matId: number };
  loading = false;
  fields: InfoField[] = [];
  qtyTiles: { label: string; value: number; tone: string }[] = [];
  latestLocation = '';

  private destroy$ = new Subject<void>();

  constructor(
    public dialogRef: MatDialogRef<MatInfoDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: MatInfoDialogData,
    private materialSvc: MaterialService,
  ) {
    this.material = { ...data.material };
  }

  ngOnInit(): void {
    this.buildFields();
    this.buildQtyTiles();
    this.latestLocation =
      this.data.putaways?.find((p) => p?.storageLocation)?.storageLocation || this.data.storageLocation || '';

    // The row usually carries only desc/type/uom — pull the full master record
    // so category, group, plant, valuation and pricing can be shown too.
    const id = Number(this.data.material?.matId);
    if (id) {
      this.loading = true;
      this.materialSvc
        .getMaterialById(id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (full) => {
            this.material = { ...this.material, ...full };
            this.buildFields();
            this.loading = false;
          },
          error: () => { this.loading = false; },
        });
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  close(): void {
    this.dialogRef.close();
  }

  stageLabel(status?: string): string {
    if (status === 'Completed') return 'In ASRS';
    if (status === 'Submitted') return 'Pending ASRS';
    return status || '—';
  }

  private has(v: unknown): boolean {
    return v !== null && v !== undefined && String(v).trim() !== '';
  }

  private buildFields(): void {
    const m = this.material as any;

    let rate: string | null = null;
    if (this.has(m.unitrate)) {
      const symbol = CURRENCY_OPTIONS.find((c) => c.code === m.currency)?.symbol ?? (m.currency ? `${m.currency} ` : '');
      const per = this.has(m.priceUnit) && Number(m.priceUnit) !== 1 ? ` / ${m.priceUnit} ${m.uom ?? ''}` : m.uom ? ` / ${m.uom}` : '';
      rate = `${symbol}${Number(m.unitrate).toLocaleString(undefined, { maximumFractionDigits: 4 })}${per}`;
    }

    // core = always shown (— when empty); the rest only appear when filled in
    const all: (InfoField & { core?: boolean })[] = [
      { label: 'Mat No', value: m.matNo, mono: true, core: true },
      { label: 'Category', value: m.matCategory, core: true },
      { label: 'Type', value: m.matType, kind: 'type', core: true },
      { label: 'Material group', value: m.matGroup, core: true },
      { label: 'Unit of measure', value: m.uom, core: true },
      { label: 'Plant', value: m.plant, core: true },
      { label: 'Valuation type', value: m.valuationType },
      { label: 'Valuation class', value: m.valuationClass },
      { label: 'Purchasing group', value: m.purchasingGroup },
      { label: 'ABC indicator', value: m.abcIndicator },
      { label: 'MRP type', value: m.mrpType },
      { label: 'Price control', value: m.priceControl },
      { label: 'Unit rate', value: rate as any },
    ];

    this.fields = all
      .filter((f) => f.core || this.has(f.value))
      .map(({ core, ...f }) => ({ ...f, value: this.has(f.value) ? String(f.value) : '—' }));
  }

  private buildQtyTiles(): void {
    const l = this.data.line;
    if (!l || l.receivedQuantity == null) {
      // fall back to the single expected quantity, if any
      this.qtyTiles = this.data.expectedQuantity != null
        ? [{ label: 'Expected', value: Number(this.data.expectedQuantity), tone: 'info' }]
        : [];
      return;
    }
    const received = Number(l.receivedQuantity || 0);
    const accepted = Number(l.acceptedQuantity || 0);
    const rejected = Number(l.rejectedQuantity || 0);
    const toAsrs = Number(l.qtyToASRS || 0);
    const inAsrs = Number(l.qtyInASRS || 0);
    const remaining = Math.max(0, accepted - toAsrs - inAsrs);

    this.qtyTiles = [
      { label: 'Received', value: received, tone: 'info' },
      { label: 'Accepted', value: accepted, tone: 'good' },
      { label: 'Rejected', value: rejected, tone: rejected > 0 ? 'bad' : '' },
      { label: 'Pending to ASRS', value: toAsrs, tone: toAsrs > 0 ? 'warn' : '' },
      { label: 'In ASRS', value: inAsrs, tone: inAsrs > 0 ? 'good' : '' },
      { label: 'Left to palletize', value: remaining, tone: remaining > 0 ? 'warn' : '' },
    ];
  }
}