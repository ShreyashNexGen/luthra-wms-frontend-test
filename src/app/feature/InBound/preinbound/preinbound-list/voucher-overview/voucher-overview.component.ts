import { Component, OnInit, OnDestroy, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';

import { Subject, takeUntil, debounceTime } from 'rxjs';
import { trigger, transition, style, animate } from '@angular/animations';

import { VoucherOverviewService, VoucherDetail } from 'src/app/core/services/auth/voucher-overview.service';
import { PreinboundStatus, InboundStep, PreinboundDetail, QcStatus } from '../../preinbound.model';
import { MatInfoDialogComponent } from 'src/app/feature/Barcode-orders/barcode/barcode-edit-page/mat-info-dialog/mat-info-dialog.component';
import { PreinboundService } from 'src/app/core/services/auth/preinbound.service';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';

declare const QRCode: any;

@Component({
  selector: 'app-voucher-overview',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatTableModule, MatSortModule, MatButtonModule, MatIconModule,
    MatInputModule, MatSnackBarModule, MatProgressSpinnerModule,
    MatTooltipModule, MatDialogModule, BreadcrumbHeaderComponent,
  ],
  templateUrl: './voucher-overview.component.html',
  styleUrls:   ['./voucher-overview.component.scss'],
  animations: [
    trigger('selectionSlide', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-6px)' }),
        animate('180ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
      transition(':leave', [
        animate('140ms ease-in', style({ opacity: 0, transform: 'translateY(-6px)' })),
      ]),
    ]),
  ],
})
export class VoucherOverviewComponent implements OnInit, AfterViewInit, OnDestroy {

  voucherId!: number;
  inboundDelivery = '';

  voucher: any | null = null;
  allDetails: any[] = [];
  dataSource = new MatTableDataSource<any>([]);
  isLoading  = false;

  selectedRows = new Set<number>();
  allSelected  = false;

  searchQuery = '';
  private searchSubject = new Subject<string>();

  totalRecords = 0;
  message      = 'Showing 0 entries';
  isPutawayViewMode = false;

  // Order matches InboundStep: PREINBOUND=0, QUALITY_CHECK=1, PALLETIZATION=2, PUTAWAY=3, SUMMARY=4
  readonly STEP_COLORS = ['#1a2b4a', '#d97706', '#0d9488', '#2563eb', '#7c3aed'];
  readonly STEP_LABELS = ['Preinbound', 'Quality Check', 'Palletization', 'Putaway', 'Summary'];

  get breadcrumbs(): BreadcrumbItem[] {
    return [
      { label: 'Home', icon: 'home', route: '/dashboard' },
      { label: 'Inbound', route: '/inbound/preinbound' },
      { label: 'Preinbound', route: '/inbound/preinbound' },
      { label: this.isPutawayViewMode ? 'Pallet Inventory Blueprint' : 'Voucher Overview', active: true },
    ];
  }

  PreinboundStatus = PreinboundStatus;
  InboundStep      = InboundStep;
  QcStatus         = QcStatus;

  private destroy$ = new Subject<void>();
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private route:   ActivatedRoute,
    public  router:  Router,
    private svc:     VoucherOverviewService,
    private snack:   MatSnackBar,
    private dialog:  MatDialog,
    private preinboundSvc: PreinboundService,
  ) {}

  ngOnInit(): void {
    this.voucherId = Number(this.route.snapshot.paramMap.get('voucherId'));
    if (!this.voucherId || isNaN(this.voucherId)) {
      this.snack.open('Invalid reference context matching identity parameters', 'Close', { duration: 3000 });
      this.router.navigate(['/inbound/preinbound']);
      return;
    }
    this.setupSearchDebounce();
    this.loadData();
  }

  ngAfterViewInit(): void { this.dataSource.sort = this.sort; }
  ngOnDestroy():     void { this.destroy$.next(); this.destroy$.complete(); }

  loadData(): void {
    this.isLoading        = true;
    this.isPutawayViewMode = this.router.url.includes('putaway-overview');

    if (this.isPutawayViewMode) {
      this.preinboundSvc.getPutawayOverviewDetails(this.voucherId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: res => {
            this.voucher         = res;
            this.inboundDelivery = res.inboundDelivery || '';
            this.allDetails      = res.inboundDetails || [];
            this.isLoading  = false;
            this.applyFilters();
          },
          error: () => {
            this.isLoading = false;
            this.snack.open('Failed to load inbound container layout map history.', 'Close', { duration: 3000 });
          },
        });
    } else {
      this.svc.getVoucherOverview(this.voucherId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (res: VoucherDetail) => {
            this.voucher         = res;
            this.inboundDelivery = res.inboundDelivery || '';
            this.allDetails      = res.preinboundDetails ?? [];
            this.isLoading  = false;
            this.applyFilters();
          },
          error: () => {
            this.isLoading = false;
            this.snack.open('Failed to load planned preinbound details catalog checklist.', 'Close', { duration: 3000 });
          },
        });
    }
  }

  private setupSearchDebounce(): void {
    this.searchSubject
      .pipe(debounceTime(250), takeUntil(this.destroy$))
      .subscribe(() => this.applyFilters());
  }

  onSearchChange(): void { this.searchSubject.next(this.searchQuery); }
  clearSearch():    void { this.searchQuery = ''; this.applyFilters(); }

  applyFilters(): void {
    const q = this.searchQuery.trim().toLowerCase();
    let filtered = [...this.allDetails];

    if (q) {
      filtered = filtered.filter(m =>
        String(m.matId ?? '').toLowerCase().includes(q) ||
        (m.materialCode ?? '').toLowerCase().includes(q) ||
        (m.matData?.matNo ?? '').toLowerCase().includes(q) ||
        (m.itemNo ?? '').toLowerCase().includes(q) ||
        (m.matData?.desc ?? '').toLowerCase().includes(q) ||
        (m.batch ?? '').toLowerCase().includes(q) ||
        (m.batchNo ?? '').toLowerCase().includes(q) ||
        (m.inboundDelivery ?? '').toLowerCase().includes(q),
      );
    }

    this.totalRecords    = filtered.length;
    this.dataSource.data = filtered;
    this.updateMessage();
    this.syncSelectAll();
    setTimeout(() => this.renderInlineQRCodes(), 80);
  }

  private updateMessage(): void {
    this.message = this.totalRecords === 0
      ? 'Showing 0 entries'
      : `Showing all ${this.totalRecords} manifest lines`;
  }

  isSelected(row: PreinboundDetail): boolean {
    return this.selectedRows.has(row.preinboundDetailId);
  }

  toggleSelect(row: PreinboundDetail): void {
    if (this.isSelected(row)) this.selectedRows.delete(row.preinboundDetailId);
    else                      this.selectedRows.add(row.preinboundDetailId);
    this.syncSelectAll();
  }

  toggleSelectAll(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked) this.dataSource.data.forEach(r => this.selectedRows.add(r.preinboundDetailId));
    else         this.dataSource.data.forEach(r => this.selectedRows.delete(r.preinboundDetailId));
    this.allSelected = checked;
  }

  clearSelection(): void { this.selectedRows.clear(); this.allSelected = false; }

  private syncSelectAll(): void {
    const rows       = this.dataSource.data;
    this.allSelected = rows.length > 0 && rows.every(r => this.selectedRows.has(r.preinboundDetailId));
  }

  private renderInlineQRCodes(): void {
    if (this.isPutawayViewMode || typeof QRCode === 'undefined') return;
    this.dataSource.data.forEach(row => {
      if (!row.barcodeValue) return;
      const el = document.getElementById(`qr-${row.preinboundDetailId}`);
      if (!el) return;
      try {
        el.innerHTML = '';
        new QRCode(el, { text: row.barcodeValue, width: 50, height: 50, correctLevel: 1 });
      } catch { /* skip */ }
    });
  }

  printBarcode(row: PreinboundDetail): void    { this.openQRPrintWindow([row]); }
  printAllBarcodes(): void                     { this.openQRPrintWindow(this.allDetails); }
  printSelected(): void {
    const rows = this.allDetails.filter(r => this.selectedRows.has(r.preinboundDetailId));
    this.openQRPrintWindow(rows);
  }

  private openQRPrintWindow(rows: any[]): void {
    const win = window.open('', '_blank', 'width=800,height=600');
    if (!win) {
      this.snack.open('Popup blocker active. Please authorize workstation windows configuration permissions.', 'Close', { duration: 4000 });
      return;
    }

    const cards = rows.map(r => `
      <div class="qr-card">
        <div class="qr-label">${r.matId} · ${r.matData?.desc ?? ''}</div>
        <div class="qr-body"><div id="print-qr-${r.preinboundDetailId || r.inboundDetailId}" class="qr-container"></div></div>
        <div class="qr-val">${r.barcodeValue || ('VCH-' + (r.inboundDelivery || this.inboundDelivery) + '-' + r.matId + (r.batchNo ? '-' + r.batchNo : ''))}</div>
        <div class="qr-meta">Batch: ${r.batchNo ?? '—'} &nbsp;|&nbsp; Received: ${r.receivedQuantity} ${r.matData?.uom ?? 'PCS'}</div>
        <div class="qr-meta">Delivery: ${r.inboundDelivery || this.inboundDelivery}</div>
      </div>
    `).join('');

    win.document.write(`<!DOCTYPE html><html><head><title>Inventory QR Workspace Manifest Summary Labels</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: Arial, sans-serif; background: #fff; padding: 16px; }
        .grid { display: flex; flex-wrap: wrap; gap: 12px; }
        .qr-card { border: 1px solid #e2e8f0; border-radius: 6px; padding: 14px; width: 220px; min-height: 240px; display: flex; flex-direction: column; justify-content: space-between; align-items: center; gap: 8px; page-break-inside: avoid; }
        .qr-label { font-size: 10px; font-weight: 700; color: #1a2b4a; text-align: center; word-break: break-word; }
        .qr-body { display: flex; justify-content: center; }
        .qr-container { width: 100px; height: 100px; display: flex; justify-content: center; align-items: center; }
        .qr-container canvas, .qr-container img { max-width: 100%; height: auto; }
        .qr-val { font-size: 9px; font-family: monospace; color: #374151; text-align: center; word-break: break-all; }
        .qr-meta { font-size: 8px; color: #64748b; text-align: center; }
        @media print { body { padding: 8px; } }
      </style>
    </head><body><div class="grid">${cards}</div>
      <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script>
      <script>
        window.addEventListener('load', function() {
          document.querySelectorAll('[id^="print-qr-"]').forEach(function(el) {
            var val = el.closest('.qr-card').querySelector('.qr-val').textContent.trim();
            if (val && val !== '—') {
              try { new QRCode(el, { text: val, width: 100, height: 100, correctLevel: 1 }); } catch(e){}
            }
          });
          setTimeout(function(){ window.print(); }, 600);
        });
      </script>
    </body></html>`);
    win.document.close();
  }

  downloadCSV(): void {
    let headers: string[] = [];
    let rows: any[][] = [];

    if (this.isPutawayViewMode) {
      headers = [
        'Inbound Detail ID',
        'Material ID',
        'Description',
        'Category',
        'Originating Voucher',
        'Batch No',
        'Received Quantity',
        'UOM',
        'Scan Timestamp'
      ];
      rows = this.allDetails.map(r => [
        r.inboundDetailId,
        r.matId,
        r.matData?.desc || '—',
        r.matData?.matCategory || '—',
        r.inboundDelivery || '—',
        r.batchNo || '—',
        r.quantity,
        r.matData?.uom || 'PCS',
        r.scannedAt ? new Date(r.scannedAt).toISOString() : '—'
      ]);
    } else {
      headers = [
        'Preinbound Detail ID',
        'Material ID',
        'Description',
        'Category',
        'Material Type',
        'Batch No',
        'Received Quantity',
        'Qty to ASRS',
        'Qty in ASRS',
        'UOM',
        'QR Code Data',
        'QC Status',
        'QC Remarks'
      ];
      rows = this.allDetails.map(r => [
        r.preinboundDetailId,
        r.matId,
        r.matData?.desc || '—',
        r.matData?.matCategory || '—',
        r.matData?.matType || '—',
        r.batchNo || '—',
        r.receivedQuantity,
        r.qtyToASRS,
        r.qtyInASRS,
        r.matData?.uom || 'PCS',
        r.barcodeValue || '—',
        r.qcStatus || 'PENDING',
        r.qcRemarks || '—'
      ]);
    }

    const csv = [headers, ...rows].map(r => r.map(v => `"${v ?? ''}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = this.isPutawayViewMode
      ? `pallet_container_${this.voucherId}_manifest_blueprint.csv`
      : `delivery_${this.inboundDelivery}_preinbound_planning_checklist.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  getStepLabel(step: InboundStep): string { return this.STEP_LABELS[step] ?? '—'; }
  getStepColor(step: InboundStep): string { return this.STEP_COLORS[step] ?? '#94a3b8'; }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      'In Progress':      'bdg-inprog',
      'Partial Complete': 'bdg-inprog',
      'Complete':         'bdg-done',
      'On Hold':          'bdg-hold',
      'Open':             'bdg-inprog',
      'Submitted':        'bdg-done',
      'Cancelled':        'bdg-hold',
      'NG Quality':       'bdg-hold',
    };
    return map[status] ?? '';
  }

  getTypeClass(_type?: string): string {
    return 'bdg-sto';
  }

  getQcClass(status?: QcStatus | string): string {
    const map: Record<string, string> = {
      PENDING: 'bdg-qc-pending',
      PASSED:  'bdg-qc-pass',
      FAILED:  'bdg-qc-fail',
      PARTIAL: 'bdg-qc-partial',
      HOLD:    'bdg-qc-hold',
    };
    return map[status ?? 'PENDING'] ?? 'bdg-qc-pending';
  }

  getQcLabel(status?: QcStatus | string): string {
    const map: Record<string, string> = {
      PENDING: 'Pending',
      PASSED:  'Passed',
      FAILED:  'Failed',
      PARTIAL: 'Partial',
      HOLD:    'Hold',
    };
    return map[status ?? 'PENDING'] ?? 'Pending';
  }

   openMatInfoDialog(row: any): void {
    const targetId = row.preinboundDetailId || row.preinboundDetailId === 0 ? row.preinboundDetailId : 0;
    this.preinboundSvc.getMaterialInboundHistory(targetId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (inboundHistory) => {
          this.dialog.open(MatInfoDialogComponent, {
            data: {
              material: { ...(row.matData || { desc: row.desc, uom: row.uom }), matId: row.matId },
              expectedQuantity: row.receivedQuantity,
              putaways: inboundHistory,
              line: this.isPutawayViewMode ? undefined : {
                receivedQuantity: row.receivedQuantity,
                acceptedQuantity: row.acceptedQuantity,
                rejectedQuantity: row.rejectedQuantity,
                qtyToASRS: row.qtyToASRS,
                qtyInASRS: row.qtyInASRS,
                qcStatus: row.qcStatus,
                batchNo: row.batchNo,
                inboundDelivery: row.inboundDelivery || this.inboundDelivery,
              },
            },
            width: '600px',
            maxWidth: '92vw',
            panelClass: 'mat-info-dialog-panel',
            autoFocus: false,
            restoreFocus: false,
          });
        },
        error: () => this.snack.open('Failed to load history records metrics log.', 'Close', { duration: 3000 }),
      });
  }
}