import { Component, OnInit, OnDestroy, ViewChild, AfterViewInit, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCardModule } from '@angular/material/card';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { Title } from '@angular/platform-browser';
import { Subject, takeUntil } from 'rxjs';
import { trigger, transition, style, animate } from '@angular/animations';

import { PaginationComponent } from 'src/app/pagination/pagination.component';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';
import { PreinboundService, PreinboundFilterParams } from '@core/services/auth/preinbound.service';
import { VoucherOverviewService } from '@core/services/auth/voucher-overview.service';
import { QualityCheckUsersService, QualityCheckUser } from '@core/services/auth/quality-check-users.service';
import {
  Preinbound,
  PipelineStats,
  PreinboundStatus,
  PreinboundEntry,
  InboundStep,
  AsrsStage,
} from '../preinbound.model';

@Component({
  selector: 'app-preinbound-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatTableModule, MatSortModule, MatButtonModule, MatIconModule,
    MatInputModule, MatSelectModule, MatFormFieldModule,
    MatSnackBarModule, MatProgressSpinnerModule,
    MatTooltipModule, MatCardModule, MatDialogModule, MatCheckboxModule,
    PaginationComponent, BreadcrumbHeaderComponent,
  ],
  templateUrl: './preinbound-list.component.html',
  styleUrls: ['./preinbound-list.component.scss'],
  animations: [
    trigger('filterSlide', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-8px)' }),
        animate('200ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
      transition(':leave', [
        animate('150ms ease-in', style({ opacity: 0, transform: 'translateY(-8px)' })),
      ]),
    ]),
  ],
})
export class PreinboundListComponent implements OnInit, AfterViewInit, OnDestroy {

  dataSource  = new MatTableDataSource<any>([]);
  isLoading   = false;
  showFilters = true;
  isStatusDropdownOpen = false; // Dropdown menu open state
  activeStep: number = 0;

  // Order matches InboundStep: PREINBOUND=0, QUALITY_CHECK=1, PALLETIZATION=2, PUTAWAY=3, SUMMARY=4
  pipelineSteps = [
    { name: 'Preinbound',    color: '#1a2b4a', countLabel: '0 orders',   icon: 'ti-list-check',       desc: 'Vouchers received and awaiting quality check' },
    { name: 'Quality Check', color: '#d97706', countLabel: '0 pending',  icon: 'ti-clipboard-check',  desc: 'Material lines under inspection before palletization' },
    { name: 'Palletization', color: '#0d9488', countLabel: '0 pending',  icon: 'ti-stack',             desc: 'Orders being grouped onto pallets before putaway' },
    { name: 'Putaway',       color: '#2563eb', countLabel: '0 pending',  icon: 'ti-arrows-move',       desc: 'Pallets awaiting storage location assignment' },
    { name: 'Summary',       color: '#7c3aed', countLabel: '0 complete', icon: 'ti-report-analytics',  desc: 'Finalized putaway runs, fully closed out' },
  ];

  pageSize     = 10;
  currentPage  = 1;
  totalPages   = 1;
  totalRecords = 0;
  message      = 'Showing 0 to 0 of 0 entries';

  stats: PipelineStats = { preinbound: 0, qualityCheck: 0, palletization: 0, putaway: 0, summary: 0 };

  // INITIAL STATE: Pre-select 'Open' status using an array
  selectedStatuses: string[] = [PreinboundStatus.OPEN];

  filters: PreinboundFilterParams = {
    search: '', status: [PreinboundStatus.OPEN], entry: '', createdDate: '', storageLocation: '', step: null,
  };

  statusOptions = [
    { label: 'Open',             value: PreinboundStatus.OPEN             },
    { label: 'In Progress',      value: PreinboundStatus.IN_PROGRESS      },
    { label: 'Partial Complete', value: PreinboundStatus.PARTIAL_COMPLETE },
    { label: 'Complete',         value: PreinboundStatus.COMPLETE         },
    { label: 'On Hold',          value: PreinboundStatus.ON_HOLD          },
    { label: 'Cancelled',        value: PreinboundStatus.CANCELLED        },
    { label: 'NG Quality',       value: PreinboundStatus.NG_QUALITY       },
  ];

  entryOptions = [
    { label: 'Manual',     value: PreinboundEntry.MANUAL     },
    { label: 'System Gen', value: PreinboundEntry.SYSTEM_GEN },
  ];

  PreinboundStatus = PreinboundStatus;
  PreinboundEntry  = PreinboundEntry;
  InboundStep      = InboundStep;

  // Order matches InboundStep enum
  readonly STEP_COLORS = ['#1a2b4a', '#d97706', '#0d9488', '#2563eb', '#7c3aed'];
  readonly STEP_LABELS = ['Preinbound', 'Quality Check', 'Palletization', 'Putaway', 'Summary'];

  private destroy$ = new Subject<void>();
  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild('statusDropdownRef') statusDropdownRef?: ElementRef<HTMLElement>;

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.isStatusDropdownOpen) return;
    const container = this.statusDropdownRef?.nativeElement;
    if (container && !container.contains(event.target as Node)) {
      this.isStatusDropdownOpen = false;
    }
  }

  // QC Inspector Assignment Modal State
  isQcAssignModalOpen = false;
  isSendingToQc = false;
  loadingQcUsers = false;
  qcAssignRow: Preinbound | null = null;
  activeQcUsers: QualityCheckUser[] = [];
  selectedQcUserId: number | null = null;

  constructor(
    private svc:                PreinboundService,
    private voucherOverviewSvc: VoucherOverviewService,
    private qcUsersSvc:         QualityCheckUsersService,
    private snackBar:           MatSnackBar,
    public  router:             Router,
    private route:              ActivatedRoute,
    private dialog:             MatDialog,
    private title:              Title
  ) {}

  ngOnInit(): void {
    this.title.setTitle('Preinbound');
    this.loadStages();
    this.loadStats();
    const stepParam = Number(this.route.snapshot.queryParamMap.get('step'));
    const initialStep = !isNaN(stepParam) && stepParam >= 0 && stepParam <= 4 ? stepParam : 0;
    this.setStep(initialStep);
  }

  private loadStages(): void {
    this.svc.getStages()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (stages: AsrsStage[]) => {
          if (!Array.isArray(stages) || stages.length === 0) return;
          stages.forEach((stage) => {
            const target = this.pipelineSteps[stage.stageOrder];
            if (target) {
              target.name = stage.stageName;
              if (stage.description) target.desc = stage.description;
            }
            if (stage.stageOrder >= 0 && stage.stageOrder < this.STEP_LABELS.length) {
              this.STEP_LABELS[stage.stageOrder] = stage.stageName;
            }
          });
        },
        error: () => {},
      });
  }
  ngAfterViewInit(): void { this.dataSource.sort = this.sort; }
  ngOnDestroy():     void { this.destroy$.next(); this.destroy$.complete(); }

  get breadcrumbs(): BreadcrumbItem[] {
    const items: BreadcrumbItem[] = [
      { label: 'Home', icon: 'home', route: '/dashboard' },
      { label: 'Inbound', onClick: () => this.setStep(0) },
    ];
    this.pipelineSteps.slice(0, this.activeStep + 1).forEach((step, i) => {
      items.push({
        label: step.name,
        active: i === this.activeStep,
        onClick: i !== this.activeStep ? () => this.setStep(i) : undefined,
      });
    });
    return items;
  }

  toggleFilters(): void { this.showFilters = !this.showFilters; }

  toggleStatusDropdown(): void {
    this.isStatusDropdownOpen = !this.isStatusDropdownOpen;
  }

  setStep(index: number): void {
    this.isStatusDropdownOpen = false;
    this.activeStep   = index;
    this.filters.step = index as InboundStep;
    if (index === InboundStep.QUALITY_CHECK || index === InboundStep.PALLETIZATION) {
      this.selectedStatuses = [PreinboundStatus.IN_PROGRESS];
      this.filters.status   = [PreinboundStatus.IN_PROGRESS];
    } else if (index === InboundStep.PREINBOUND) {
      this.selectedStatuses = [PreinboundStatus.OPEN];
      this.filters.status   = [PreinboundStatus.OPEN];
    }
    this.currentPage  = 1;
    this.loadData();
  }

  onStatusChange(value: string, checked: boolean): void {
    if (checked) {
      if (!this.selectedStatuses.includes(value)) {
        this.selectedStatuses.push(value);
      }
    } else {
      this.selectedStatuses = this.selectedStatuses.filter(s => s !== value);
    }
  }

  isStatusSelected(value: string): boolean {
    return this.selectedStatuses.includes(value);
  }

  // Returns formatted string for the dropdown button display
  get statusDropdownLabel(): string {
    if (this.selectedStatuses.length === 0) return 'All Statuses';
    if (this.selectedStatuses.length === 1) return this.selectedStatuses[0];
    return `${this.selectedStatuses.length} Statuses Selected`;
  }

  loadStats(): void {
    this.svc.getPipelineStats()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: s => {
          this.stats = s;
          this.pipelineSteps[0].countLabel = `${s.preinbound} orders`;
          this.pipelineSteps[1].countLabel = `${s.qualityCheck} pending`;
          this.pipelineSteps[2].countLabel = `${s.palletization} pending`;
          this.pipelineSteps[3].countLabel = `${s.putaway} pending`;
          this.pipelineSteps[4].countLabel = `${s.summary} complete`;
        },
        error: () => {},
      });
  }

  loadData(): void {
    this.isLoading = true;
    const f = this.buildCleanFilter();
    this.svc.getAll({ ...f, page: this.currentPage, limit: this.pageSize })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          this.dataSource.data = res.data;
          this.totalPages      = res.totalPages;
          this.totalRecords    = res.total;
          this.currentPage      = +res.page;
          this.isLoading        = false;
          this.updateMessage();
        },
        error: () => {
          this.isLoading = false;
          this.snackBar.open('Failed to load records from backend parameters.', 'Close', { duration: 3000 });
        },
      });
  }

  // NOTE: type/entry filters and 'Received/Remaining Qty' semantics all apply
  // to steps 0 (Preinbound), 1 (Quality Check), 2 (Palletization) — everything
  // still driven by preinbound_details. Steps 3/4 are pallet-driven.
  private buildCleanFilter(): PreinboundFilterParams {
    const f: PreinboundFilterParams = {};
    if (this.filters.search?.trim()) f.search = this.filters.search.trim();

    if (this.selectedStatuses.length > 0) {
      f.status = this.selectedStatuses;
    }

    if (this.filters.entry && this.activeStep < 3) f.entry = this.filters.entry;
    if (this.filters.storageLocation?.trim() && this.activeStep >= 3) {
      f.storageLocation = this.filters.storageLocation.trim();
    }
    if (this.filters.createdDate?.trim()) f.createdDate = this.filters.createdDate.trim();
    if (this.filters.step != null)      f.step      = this.filters.step;
    return f;
  }

  onSearch(): void {
    this.isStatusDropdownOpen = false; // Close dropdown on search
    if (this.filters.step != null) this.activeStep = this.filters.step as number;
    this.currentPage = 1;
    this.loadData();
  }

  clearFilters(): void {
    this.isStatusDropdownOpen = false;
    const defaultStatus       =
      this.activeStep === InboundStep.QUALITY_CHECK || this.activeStep === InboundStep.PALLETIZATION
        ? PreinboundStatus.IN_PROGRESS
        : PreinboundStatus.OPEN;
    this.selectedStatuses     = [defaultStatus];
    this.filters              = { search: '', status: [defaultStatus], entry: '', createdDate: '', storageLocation: '', step: this.activeStep as InboundStep };
    this.currentPage          = 1;
    this.loadData();
  }

  onPageSizeChange(): void { this.currentPage = 1; this.loadData(); }

  goToPage(p: number): void {
    if (p < 1 || p > this.totalPages) return;
    this.currentPage = p;
    this.loadData();
  }

  private updateMessage(): void {
    const start = (this.currentPage - 1) * this.pageSize;
    const end   = Math.min(start + this.pageSize, this.totalRecords);
    this.message = this.totalRecords === 0
      ? 'Showing 0 entries'
      : `Showing ${start + 1} to ${end} of ${this.totalRecords} entries`;
  }

  openAddPage():                void { this.router.navigate(['/inbound/preinbound/add']); }
  openEditPage(row: Preinbound): void { this.router.navigate(['/inbound/preinbound', row.preinboundId, 'edit']); }
  openPutawayEditPage(row: any): void { this.router.navigate(['/inbound/putaway', row.inboundId, 'edit']); }

  navigateToOverview(row: any): void {
    if (this.activeStep < 3) {
      this.router.navigate(['/inbound/preinbound', row.preinboundId, 'voucher-overview']);
    } else {
      this.router.navigate(['/inbound/putaway-overview', row.inboundId]);
    }
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      'Open':             'bdg-open',
      'In Progress':      'bdg-inprog',
      'Partial Complete': 'bdg-inprog',
      'Complete':         'bdg-done',
      'On Hold':          'bdg-hold',
      'Submitted':        'bdg-done',
      'Cancelled':        'bdg-hold',
      'NG Quality':       'bdg-hold',
    };
    return map[status] ?? 'bdg-open';
  }

  getEntryClass(entry: PreinboundEntry): string {
    return entry === PreinboundEntry.MANUAL ? 'bdg-manual' : 'bdg-sysgen';
  }

  downloadCSV(): void {
    const f = this.buildCleanFilter();
    this.svc.getAll({ ...f, page: 1, limit: 10000 })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          let headers: string[] = [];
          let rows: any[][] = [];

          // Steps 0/1/2 (Preinbound, Quality Check, Palletization) are all
          // preinbound_details-driven — same export shape for all three.
          if (this.activeStep < 3) {
            headers = ['ID', 'Inbound Delivery', 'Material Doc', 'Sales Doc', 'Manifest Quotation', 'Supplier', 'Type', 'Entry Mode', 'Status', 'Received Qty', 'Pending ASRS', 'In ASRS', 'Remaining Qty', 'Active Putaways', 'Created By', 'Created On'];
            rows = res.data.map((r: any) => [
              r.preinboundId, r.inboundDelivery ?? '—', r.materialDocument ?? '—',
              r.salesDocument ?? '—', r.manifestQuotation ?? '—', r.supplier ?? '—', r.type, r.entry ?? '—', r.status,
              r.receivedQuantity ?? 0, r.qtyToASRS ?? 0, r.qtyInASRS ?? 0,
              r.remainingQuantity ?? 0, r.inboundRunsCount ?? 0, r.createdBy, r.createdOn ?? ''
            ]);
          } else {
            headers = ['Inbound ID', 'Pallet ID', 'Location ID', 'Storage Location', 'Status', 'Remarks', 'Created By', 'Execution Date'];
            rows = res.data.map((r: any) => [
              r.inboundId, r.palletCode || r.palletId, r.locationId ?? '', r.storageLocation ?? '', r.status, r.remarks ?? '', r.createdBy, r.createdOn
            ]);
          }
          const csv  = [headers, ...rows].map(row => row.map((v: any) => `"${v ?? ''}"`).join(',')).join('\n');
          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
          const url  = URL.createObjectURL(blob);
          const a    = document.createElement('a');
          a.href = url; a.download = 'warehouse_operations.csv'; a.click();
          URL.revokeObjectURL(url);
        },
        error: () => this.snackBar.open('Failed to download CSV', 'Close', { duration: 3000 }),
      });
  }

  private extractError(err: any, fallback: string): string {
    const raw = err?.error?.message ?? err?.message?.message ?? err?.message;
    if (Array.isArray(raw) && raw.length) return raw.join(' ');
    if (typeof raw === 'string' && raw.trim()) return raw;
    return fallback;
  }

  // Preinbound (0) → Quality Check (1)
  sendToQualityCheck(row: Preinbound): void {
    this.qcAssignRow = row;
    this.selectedQcUserId = row.qualityCheckInspectorId ?? null;
    this.isQcAssignModalOpen = true;
    this.loadingQcUsers = true;
    this.qcUsersSvc.getActive()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (users) => {
          this.activeQcUsers = users || [];
          this.loadingQcUsers = false;
        },
        error: () => {
          this.activeQcUsers = [];
          this.loadingQcUsers = false;
          this.snackBar.open('Failed to load Quality Check Inspectors.', 'Close', { duration: 3000 });
        },
      });
  }

  closeQcAssignModal(): void {
    if (this.isSendingToQc) return;
    this.isQcAssignModalOpen = false;
    this.qcAssignRow = null;
    this.selectedQcUserId = null;
  }

  confirmSendToQualityCheck(): void {
    if (!this.qcAssignRow || !this.selectedQcUserId) return;
    this.isSendingToQc = true;
    this.svc.advanceToQualityCheck(this.qcAssignRow.preinboundId, this.selectedQcUserId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isSendingToQc = false;
          this.isQcAssignModalOpen = false;
          this.qcAssignRow = null;
          this.selectedQcUserId = null;
          this.snackBar.open('Sent to Quality Check.', 'Close', { duration: 2500 });
          this.loadStats();
          this.setStep(InboundStep.QUALITY_CHECK);
        },
        error: (err) => {
          this.isSendingToQc = false;
          this.snackBar.open(this.extractError(err, 'Failed to advance to Quality Check'), 'Close', { duration: 3000 });
        },
      });
  }

  printRowQR(row: any): void {
    if (this.activeStep === InboundStep.PUTAWAY) {
      this.svc.getPutawayOverviewDetails(row.inboundId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (overview) => {
            const details = overview?.inboundDetails || [];
            if (details.length === 0) {
              this.snackBar.open('No material lines found for this putaway.', 'Close', { duration: 3000 });
              return;
            }
            const inboundDelivery = overview?.inboundDelivery || row.palletCode || `Pallet #${row.palletId}`;
            this.openQRPrintWindow(details, inboundDelivery);
          },
          error: (err) => {
            this.snackBar.open(this.extractError(err, 'Failed to load QR details'), 'Close', { duration: 3000 });
          },
        });
      return;
    }

    this.voucherOverviewSvc.getVoucherOverview(row.preinboundId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (overview) => {
          const details = overview?.preinboundDetails || [];
          if (details.length === 0) {
            this.snackBar.open('No material lines found for this delivery.', 'Close', { duration: 3000 });
            return;
          }
          const inboundDelivery = overview.inboundDelivery || row.inboundDelivery || ('#' + row.preinboundId);
          this.openQRPrintWindow(details, inboundDelivery);
        },
        error: (err) => {
          this.snackBar.open(this.extractError(err, 'Failed to load QR details'), 'Close', { duration: 3000 });
        },
      });
  }

  private openQRPrintWindow(rows: any[], inboundDelivery: string): void {
    const win = window.open('', '_blank', 'width=800,height=600');
    if (!win) {
      this.snackBar.open('Popup blocker active. Please allow popups to print QR labels.', 'Close', { duration: 4000 });
      return;
    }

    const cards = rows.map(r => `
      <div class="qr-card">
        <div class="qr-label">${r.matId} · ${r.matData?.desc ?? ''}</div>
        <div class="qr-body"><div id="print-qr-${r.preinboundDetailId || r.inboundDetailId}" class="qr-container"></div></div>
        <div class="qr-val">${r.barcodeValue || ('VCH-' + (r.inboundDelivery || inboundDelivery) + '-' + r.matId + (r.batchNo ? '-' + r.batchNo : ''))}</div>
        <div class="qr-meta">Batch: ${r.batchNo ?? '—'} &nbsp;|&nbsp; Received: ${r.receivedQuantity ?? r.quantity ?? 0} ${r.matData?.uom ?? 'PCS'}</div>
        <div class="qr-meta">Delivery: ${r.inboundDelivery || inboundDelivery}</div>
      </div>
    `).join('');

    win.document.write(`<!DOCTYPE html><html><head><title>Inventory QR Labels</title>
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

  openQualityCheckPage(row: Preinbound): void {
    this.router.navigate(['/inbound/preinbound', row.preinboundId, 'quality-check']);
  }

  finalizePalletRunRow(row: any): void {
    if (!confirm(`Finalize all tracking actions for Pallet ${row.palletCode || '#' + row.palletId}? This will move it to the Summary log.`)) return;

    this.svc.finalizePallet(row.inboundId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.snackBar.open('Pallet manifest finalized successfully.', 'Close', { duration: 2500 });
          this.loadStats();
          this.loadData();
        },
        error: (err) => {
          this.snackBar.open(this.extractError(err, 'Failed to complete pallet operational run.'), 'Close', { duration: 3500 });
        }
      });
  }

}