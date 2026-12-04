import { Component, OnInit, OnDestroy, ViewChild, AfterViewInit, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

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

import { Subject, takeUntil } from 'rxjs';
import { trigger, transition, style, animate } from '@angular/animations';

import { PaginationComponent } from 'src/app/pagination/pagination.component';
import { PreinboundService, PreinboundFilterParams } from '@core/services/auth/preinbound.service';
import {
  Preinbound,
  PipelineStats,
  PreinboundStatus,
  PreinboundType,
  PreinboundEntry,
  InboundStep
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
    PaginationComponent,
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
    search: '', status: [PreinboundStatus.OPEN], type: '', entry: '', orderDate: '', storageLocation: '', step: null,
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

  typeOptions = [
    { label: 'PO',  value: PreinboundType.PO  },
    { label: 'STO', value: PreinboundType.STO },
  ];

  entryOptions = [
    { label: 'Manual',     value: PreinboundEntry.MANUAL     },
    { label: 'System Gen', value: PreinboundEntry.SYSTEM_GEN },
  ];

  PreinboundStatus = PreinboundStatus;
  PreinboundType   = PreinboundType;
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

  constructor(
    private svc:      PreinboundService,
    private snackBar: MatSnackBar,
    public  router:   Router,
    private dialog:   MatDialog,
  ) {}

  ngOnInit():        void { this.loadStats(); this.setStep(0); }
  ngAfterViewInit(): void { this.dataSource.sort = this.sort; }
  ngOnDestroy():     void { this.destroy$.next(); this.destroy$.complete(); }

  toggleFilters(): void { this.showFilters = !this.showFilters; }

  toggleStatusDropdown(): void {
    this.isStatusDropdownOpen = !this.isStatusDropdownOpen;
  }

  setStep(index: number): void {
    this.isStatusDropdownOpen = false;
    this.activeStep   = index;
    this.filters.step = index as InboundStep;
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

    if (this.filters.type && this.activeStep < 3)  f.type  = this.filters.type;
    if (this.filters.entry && this.activeStep < 3) f.entry = this.filters.entry;
    if (this.filters.storageLocation?.trim() && this.activeStep >= 3) {
      f.storageLocation = this.filters.storageLocation.trim();
    }
    if (this.filters.orderDate?.trim()) f.orderDate = this.filters.orderDate.trim();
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
    this.selectedStatuses     = [PreinboundStatus.OPEN];
    this.filters              = { search: '', status: [PreinboundStatus.OPEN], type: '', entry: '', orderDate: '', storageLocation: '', step: this.activeStep as InboundStep };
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

  deletePutaway(row: any): void {
    if (!confirm(`Delete putaway run #${row.inboundId}?`)) return;
    this.svc.deletePutaway(row.inboundId).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => { this.loadData(); this.loadStats(); },
      error: () => this.snackBar.open('Putaway delete failed', 'Close', { duration: 3000 }),
    });
  }

  navigateToOverview(row: any): void {
    if (this.activeStep < 3) {
      this.router.navigate(['/inbound/preinbound', row.preinboundId, 'voucher-overview']);
    } else {
      this.router.navigate(['/inbound/putaway-overview', row.inboundId]);
    }
  }

  deleteRecord(row: Preinbound): void {
    if (!confirm(`Delete preinbound "${row.voucherNo}"? This cannot be undone.`)) return;
    this.svc.delete(row.preinboundId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.snackBar.open('Record deleted', 'Close', { duration: 3000 });
          this.loadData();
          this.loadStats();
        },
        error: () => this.snackBar.open('Delete failed', 'Close', { duration: 3000 }),
      });
  }

  getStepLabel(step: InboundStep): string { return this.STEP_LABELS[step] ?? '—'; }
  getStepColor(step: InboundStep): string { return this.STEP_COLORS[step] ?? '#94a3b8'; }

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

  getTypeClass(type: PreinboundType | string): string {
    return type === PreinboundType.PO ? 'bdg-po' : 'bdg-sto';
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
            headers = ['ID', 'Inbound Delivery', 'Material Doc', 'Voucher No', 'PB No', 'Sales Doc', 'Manifest Quotation', 'Supplier', 'Type', 'Entry Mode', 'Status', 'Received Qty', 'Pending ASRS', 'In ASRS', 'Remaining Qty', 'Active Putaways', 'Created By', 'Order Date'];
            rows = res.data.map((r: any) => [
              r.preinboundId, r.inboundDelivery ?? r.voucherNo, r.materialDocument ?? r.pbNo, r.voucherNo, r.pbNo,
              r.salesDocument ?? '—', r.manifestQuotation ?? '—', r.supplier ?? '—', r.type, r.entry ?? '—', r.status,
              r.receivedQuantity ?? 0, r.qtyToASRS ?? 0, r.qtyInASRS ?? 0,
              r.remainingQuantity ?? 0, r.inboundRunsCount ?? 0, r.createdBy, r.orderDate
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
    if (!confirm(`Send Voucher "${row.voucherNo}" to Quality Check?`)) return;
    this.svc.advanceToQualityCheck(row.preinboundId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.snackBar.open('Sent to Quality Check.', 'Close', { duration: 2500 });
          this.loadData();
          this.loadStats();
        },
        error: (err) => this.snackBar.open(this.extractError(err, 'Failed to advance to Quality Check'), 'Close', { duration: 3000 }),
      });
  }

  openQualityCheckPage(row: Preinbound): void {
    this.router.navigate(['/inbound/preinbound', row.preinboundId, 'quality-check']);
  }

  // Quality Check (1) → Palletization (2) — kept for any legacy callers /
  // direct "skip QC screen and just advance" flows. The QC page itself also
  // calls this once every line has a non-pending decision.
  palletizeOrder(row: Preinbound): void {
    if (!confirm(`Advance Voucher "${row.voucherNo}" to Palletization?`)) return;
    this.svc.palletize(row.preinboundId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.snackBar.open('Advanced to Palletization.', 'Close', { duration: 2500 });
          this.loadData();
          this.loadStats();
        },
        error: (err) => this.snackBar.open(this.extractError(err, 'Failed to advance, please check material availability'), 'Close', { duration: 3000 }),
      });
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