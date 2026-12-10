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
import { MatChipsModule } from '@angular/material/chips';
import { Subject, takeUntil } from 'rxjs';
import { trigger, transition, style, animate } from '@angular/animations';
import { PaginationComponent } from 'src/app/pagination/pagination.component';
import { LocationService, LocationFilter, Location, LocationStatus } from '@core/services/auth/locations.service';
import { Title } from '@angular/platform-browser';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';
@Component({
  selector: 'app-location-master',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatTableModule, MatSortModule, MatButtonModule, MatIconModule,
    MatInputModule, MatSelectModule, MatFormFieldModule,
    MatSnackBarModule, MatProgressSpinnerModule,
    MatTooltipModule, MatCardModule, MatChipsModule,
    PaginationComponent,
    BreadcrumbHeaderComponent,
  ],
  templateUrl: './location-master.component.html',
  styleUrls: ['./location-master.component.scss'],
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
export class LocationMasterComponent implements OnInit, AfterViewInit, OnDestroy {
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', route: '/home' },
    { label: 'Locations', active: true },
  ];

  displayedColumns = [
    'locationId', 'stackerNumber', 'columnNumber', 'rowNumber',
    'direction', 'dipNumber', 'locationCode', 'locationStatus',
    'palletPresent', 'materialPresent', 'palletId', 'type', 'action',
  ];

  dataSource   = new MatTableDataSource<Location>([]);
  isLoading    = false;
  showFilters  = true;
  showAdvanced = false;

  pageSize     = 10;
  currentPage  = 1;
  totalPages   = 1;
  totalRecords = 0;
  message      = 'Showing 0 to 0 of 0 entries';

  stats = { total: 0, empty: 0, occupied: 0, blocked: 0, reserved: 0, maintenance: 0, emptyPallet: 0 };

  filters: LocationFilter = {
    stackerNumber:   '' as any,
    columnNumber:    '' as any,
    rowNumber:       '' as any,
    direction:       '' as any,
    dipNumber:       '',
    locationCode:    '',
    locationStatus:  '' as any,
    palletPresent:   '' as any,
    materialPresent: '' as any,
    palletId:        '' as any,
    locationId:      null as any,
  };

  // Static options — no API calls needed
  stackerOptions: number[] = [1, 2, 3];
  columnOptions: number[]  = Array.from({ length: 32 }, (_, i) => i + 1);
  rowOptions: number[]     = [1, 2, 3, 4, 5];

  directionOptions = [
    { label: 'L0 – Left',  value: 'L0' },
    { label: 'R1 – Right', value: 'R1' },
  ];

  dipOptions = [
    { label: 'D1', value: 'D1' },
    { label: 'D2', value: 'D2' },
  ];

  locationStatusOptions = [
    { label: 'Empty',        value: LocationStatus.EMPTY        },
    { label: 'Empty Pallet', value: LocationStatus.EMPTY_PALLET },
    { label: 'Occupied',     value: LocationStatus.OCCUPIED     },
    { label: 'Reserved',     value: LocationStatus.RESERVED     },
    { label: 'Blocked',      value: LocationStatus.BLOCKED      },
    { label: 'Maintenance',  value: LocationStatus.MAINTENANCE  },
  ];

  booleanOptions = [
    { label: 'Yes', value: true  },
    { label: 'No',  value: false },
  ];

  private destroy$ = new Subject<void>();
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private locationService: LocationService,
    private snackBar: MatSnackBar,
    private router: Router,
    private title: Title
  ) {}

  ngOnInit(): void {
    this.title.setTitle('Location Master');
    this.loadStats();
    this.loadData();
  }

  ngAfterViewInit(): void { this.dataSource.sort = this.sort; }
  ngOnDestroy(): void     { this.destroy$.next(); this.destroy$.complete(); }

  toggleFilters():  void { this.showFilters  = !this.showFilters;  }
  toggleAdvanced(): void { this.showAdvanced = !this.showAdvanced; }

  loadStats(): void {
    this.locationService.getSummaryStats().pipe(takeUntil(this.destroy$))
      .subscribe({ next: (s) => this.stats = s, error: () => {} });
  }

  loadData(): void {
    this.isLoading = true;
    this.locationService.getLocations(this.getTrimmedFilters(), this.currentPage, this.pageSize)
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
          this.snackBar.open('Failed to load locations', 'Close', { duration: 3000 });
        },
      });
  }

  private getTrimmedFilters(): LocationFilter {
    const f: LocationFilter = {};
    const stackerVal = Number(this.filters.stackerNumber);
    const columnVal  = Number(this.filters.columnNumber);
    const rowVal     = Number(this.filters.rowNumber);
    const idVal      = Number(this.filters.locationId);
    const palletVal  = Number(this.filters.palletId);

    if (!isNaN(stackerVal) && stackerVal > 0)                   f.stackerNumber  = stackerVal;
    if (!isNaN(columnVal)  && columnVal  > 0)                   f.columnNumber   = columnVal;
    if (!isNaN(rowVal)     && rowVal     > 0)                   f.rowNumber      = rowVal;
    if (!isNaN(idVal)      && idVal      > 0)                   f.locationId     = idVal;
    if (!isNaN(palletVal)  && palletVal  >= 0 && this.filters.palletId !== '' && this.filters.palletId !== null) f.palletId = palletVal;
    if ((this.filters.direction      as string)?.trim())        f.direction      = this.filters.direction;
    if (this.filters.dipNumber?.trim())                         f.dipNumber      = this.filters.dipNumber.trim();
    if (this.filters.locationCode?.trim())                      f.locationCode   = this.filters.locationCode.trim();
    if ((this.filters.locationStatus as string)?.trim())        f.locationStatus = this.filters.locationStatus;
    if (this.filters.palletPresent   !== '' && this.filters.palletPresent   !== null && this.filters.palletPresent   !== undefined) f.palletPresent   = this.filters.palletPresent as boolean;
    if (this.filters.materialPresent !== '' && this.filters.materialPresent !== null && this.filters.materialPresent !== undefined) f.materialPresent = this.filters.materialPresent as boolean;
    return f;
  }

  onSearch():     void { this.currentPage = 1; this.loadData(); }

  clearFilters(): void {
    this.filters = {
      stackerNumber: '' as any, columnNumber: '' as any, rowNumber: '' as any,
      direction: '' as any, dipNumber: '', locationCode: '',
      locationStatus: '' as any, palletPresent: '' as any,
      materialPresent: '' as any, palletId: '' as any, locationId: null as any,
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

openViewPage(row: Location): void { 
  this.router.navigate(
    ['/master/warehouse-layout'],
    {
      queryParams: {
        search: row.locationCode
      }
    }
  );
}

  openEditPage(row: Location): void {
    this.router.navigate(['/master/locations', row.locationId, 'edit']);
  }

  downloadCSV(): void {
    this.locationService.getLocations(this.getTrimmedFilters(), 1, 10000)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const headers = [
            'ID', 'Stacker', 'Column', 'Row', 'Direction',
            'Dip', 'Location Code', 'Status', 'Pallet Present',
            'Material Present', 'Pallet ID', 'Type',
          ];
          const rows = res.data.map((l: Location) => [
            l.locationId, l.stackerNumber, l.columnNumber, l.rowNumber,
            l.direction, l.dipNumber, l.locationCode, l.locationStatus,
            l.palletPresent, l.materialPresent, l.palletId, l.type,
          ]);
          const csv  = [headers, ...rows].map((r) => r.map((v: any) => `"${v ?? ''}"`).join(',')).join('\n');
          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
          const url  = URL.createObjectURL(blob);
          const a    = document.createElement('a');
          a.href = url; a.download = 'locations.csv'; a.click();
          URL.revokeObjectURL(url);
        },
        error: () => this.snackBar.open('Failed to download CSV', 'Close', { duration: 3000 }),
      });
  }

  getStackerClass(stacker: number): string {
    const map: Record<number, string> = {
      1: 'stacker-s1',
      2: 'stacker-s2',
      3: 'stacker-s3',
      4: 'stacker-s4',
      5: 'stacker-s5',
    };
    return map[stacker] ?? 'stacker-default';
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      EMPTY:        'status-empty',
      EMPTY_PALLET: 'status-empty-pallet',
      OCCUPIED:     'status-occupied',
      RESERVED:     'status-reserved',
      BLOCKED:      'status-blocked',
      MAINTENANCE:  'status-maintenance',
    };
    return map[status] ?? '';
  }
}