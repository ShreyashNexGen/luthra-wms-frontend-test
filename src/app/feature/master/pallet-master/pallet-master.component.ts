import {
  Component, OnInit, OnDestroy, ViewChild, AfterViewInit,
} from '@angular/core';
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
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCardModule } from '@angular/material/card';
import { Subject, takeUntil } from 'rxjs';
import { trigger, transition, style, animate } from '@angular/animations';
import { PaginationComponent } from 'src/app/pagination/pagination.component';
import {
  PalletsService, PalletFilter, Pallet, PalletStatus, PalletStats,
} from '@core/services/auth/pallets.service';
import { Title } from '@angular/platform-browser';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';
@Component({
  selector: 'app-pallet-master',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatTableModule, MatSortModule, MatButtonModule, MatIconModule,
    MatInputModule, MatSelectModule, MatFormFieldModule,
    MatSnackBarModule, MatProgressSpinnerModule,
    MatTooltipModule, MatCardModule,
    PaginationComponent,
    BreadcrumbHeaderComponent,
  ],
  templateUrl: './pallet-master.component.html',
  styleUrls: ['./pallet-master.component.scss'],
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
export class PalletMasterComponent implements OnInit, AfterViewInit, OnDestroy {
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', route: '/home' },
    { label: 'Pallets', active: true },
  ];

  displayedColumns = [
    'id', 'palletCode', 'palletType', 'palletStatus',
    'currentLocationId',   // renders as "ID | Code" in one cell
    'currentWeight', 'maxWeight', 'action',
  ];

  dataSource   = new MatTableDataSource<Pallet>([]);
  isLoading    = false;
  showFilters  = true;

  pageSize     = 10;
  currentPage  = 1;
  totalPages   = 1;
  totalRecords = 0;
  message      = 'Showing 0 to 0 of 0 entries';

  stats: PalletStats = { total: 0, empty: 0, loaded: 0, damaged: 0, inTransit: 0 };

  filters: PalletFilter = {
    id:             undefined,
    palletCode:     '',
    palletType:     '',
    palletStatus:   '',
    locationSearch: '',   // single field replaces currentLocationId + locationCode
  };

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

  private destroy$ = new Subject<void>();
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private palletsService: PalletsService,
    private snackBar: MatSnackBar,
    private router: Router,
    private title: Title,
  ) {}

  ngOnInit(): void { 
      this.title.setTitle('Pallet Management');
     this.loadStats();
     this.loadData(); }
  ngAfterViewInit(): void { this.dataSource.sort = this.sort; }
  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  toggleFilters(): void { this.showFilters = !this.showFilters; }

  loadStats(): void {
    this.palletsService.getSummaryStats().pipe(takeUntil(this.destroy$))
      .subscribe({ next: (s) => this.stats = s, error: () => {} });
  }

  loadData(): void {
    this.isLoading = true;
    this.palletsService.getPallets(this.getTrimmedFilters(), this.currentPage, this.pageSize)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.dataSource.data = res.data;
          this.totalPages      = res.totalPages;
          this.totalRecords    = res.total;
          this.currentPage     = +res.page;
          this.isLoading       = false;
          this.updateMessage();
        },
        error: () => {
          this.isLoading = false;
          this.snackBar.open('Failed to load pallets', 'Close', { duration: 3000 });
        },
      });
  }

  private getTrimmedFilters(): PalletFilter {
    const f: PalletFilter = {};
    const idVal = Number(this.filters.id);

    if (!isNaN(idVal) && idVal > 0)             f.id             = idVal;
    if (this.filters.palletCode?.trim())         f.palletCode     = this.filters.palletCode.trim();
    if (this.filters.palletType?.trim())         f.palletType     = this.filters.palletType.trim();
    if ((this.filters.palletStatus as string)?.trim()) f.palletStatus = this.filters.palletStatus;
    if (this.filters.locationSearch?.trim())     f.locationSearch = this.filters.locationSearch.trim();
    return f;
  }

  onSearch():     void { this.currentPage = 1; this.loadData(); }

  clearFilters(): void {
    this.filters = {
      id: undefined, palletCode: '', palletType: '',
      palletStatus: '', locationSearch: '',
    };
    this.currentPage = 1;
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
      ? 'Showing 0 to 0 of 0 entries'
      : `Showing ${start + 1} to ${end} of ${this.totalRecords} entries`;
  }

  openAddPage():             void { this.router.navigate(['/master/pallets/add']); }
  openViewPage(row: Pallet): void { this.router.navigate(['/master/pallets', row.id, 'view']); }
  openEditPage(row: Pallet): void { this.router.navigate(['/master/pallets', row.id, 'edit']); }

  getWeightPct(row: Pallet): number {
    if (!row.maxWeight) return 0;
    return Math.min((row.currentWeight / row.maxWeight) * 100, 100);
  }

  getWeightBarClass(row: Pallet): string {
    const pct = this.getWeightPct(row);
    if (pct >= 90) return 'bar-danger';
    if (pct >= 70) return 'bar-warn';
    return '';
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      EMPTY:      'status-empty',
      LOADED:     'status-loaded',
      DAMAGED:    'status-damaged',
      IN_TRANSIT: 'status-in-transit',
    };
    return map[status] ?? '';
  }

  /** Build the location display string: "42 | LOC-001" or just "42" */
  getLocationLabel(row: Pallet): string {
    if (!row.currentLocationId) return '';
    return row.locationCode
      ? `${row.currentLocationId} | ${row.locationCode}`
      : String(row.currentLocationId);
  }

  downloadCSV(): void {
    this.palletsService.getPallets(this.getTrimmedFilters(), 1, 10000)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const headers = [
            'ID', 'Pallet Code', 'Type', 'Status',
            'Location',                              // merged "ID | Code" column
            'Current Weight', 'Max Weight',
          ];
          const rows = res.data.map((p: Pallet) => [
            p.id,
            p.palletCode,
            p.palletType,
            p.palletStatus,
            this.getLocationLabel(p),               // "42 | LOC-001" or "42"
            p.currentWeight,
            p.maxWeight,
          ]);
          const csv  = [headers, ...rows]
            .map((r) => r.map((v: any) => `"${v ?? ''}"`).join(','))
            .join('\n');
          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
          const url  = URL.createObjectURL(blob);
          const a    = document.createElement('a');
          a.href = url; a.download = 'pallets.csv'; a.click();
          URL.revokeObjectURL(url);
        },
        error: () => this.snackBar.open('Failed to download CSV', 'Close', { duration: 3000 }),
      });
  }
}