import {
  Component, OnInit, OnDestroy, ViewChild, AfterViewInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCardModule } from '@angular/material/card';
import { debounceTime, Subject, takeUntil } from 'rxjs';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatInfoDialogComponent } from '../barcode-edit-page/mat-info-dialog/mat-info-dialog.component'; 
import { Title } from '@angular/platform-browser';
import {
  Barcode,
  BarcodeBreakdown,
  BarcodeService,
} from '@core/services/auth/barcode.service';

interface BreakdownFilter {
  matId?: number | string;
  matShortDesc?: string;
  matType?: string;
  minQty?: number | string;
  maxQty?: number | string;
  minQtyDispatched?: number | string;
  maxQtyDispatched?: number | string;
}

@Component({
  selector: 'app-barcode-breakdown',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatTableModule, MatSortModule, MatButtonModule, MatIconModule,
    MatInputModule, MatSnackBarModule, MatProgressSpinnerModule,
    MatTooltipModule, MatCardModule, MatChipsModule, MatDialogModule
  ],
  templateUrl: './barcode-breakdown.component.html',
  styleUrls: ['./barcode-breakdown.component.scss'],
})
export class BarcodeBreakdownComponent implements OnInit, AfterViewInit, OnDestroy {
  barcodeId!: number;
  barcode: Barcode | null = null;
  allBreakdowns: BarcodeBreakdown[] = [];

  displayedColumns = [
    'matId',
    'matShortDesc',
    'matType',
    'quantity',
    'quantityDispatched',
    'remainingQuantity',
    'action',
  ];

  filterColumns = [
    'filter-matId',
    'filter-matShortDesc',
    'filter-matType',
    'filter-quantity',
    'filter-quantityDispatched',
    'filter-remainingQuantity',
    'filter-action',
  ];

  dataSource = new MatTableDataSource<BarcodeBreakdown>([]);
  isLoading = false;
  showFilters = true;

  pageSize = 10;
  currentPage = 1;
  totalPages = 1;
  totalRecords = 0;
  jumpPage: number | null = null;
  message = 'Showing 0 to 0 of 0 entries';

  filters: BreakdownFilter = {
    matId: '',
    matShortDesc: '',
    matType: '',
    minQty: '',
    maxQty: '',
    minQtyDispatched: '',
    maxQtyDispatched: '',
  };

  matTypeOptions = ['solid', 'liquid', 'powder', 'gas'];

  readonly defaultWidths: Record<string, string> = {
    matId: '90px',
    matShortDesc: '260px',
    matType: '110px',
    quantity: '100px',
    quantityDispatched: '120px',
    remainingQuantity: '120px',
    action: '120px',
  };

  colWidths: Record<string, string> = { ...this.defaultWidths };

  expandedCols: Record<string, boolean> = {
    matId: false,
    matShortDesc: false,
    matType: false,
    quantity: false,
    quantityDispatched: false,
    remainingQuantity: false,
  };

  private filterSubject = new Subject<void>();
  private destroy$ = new Subject<void>();

  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private barcodeService: BarcodeService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
    private title: Title,
  ) {}

  ngOnInit(): void {
    this.title.setTitle('Barcode Breakdown');
    this.barcodeId = Number(this.route.snapshot.paramMap.get('barcodeId'));

    if (!this.barcodeId || isNaN(this.barcodeId)) {
      this.snackBar.open('Invalid barcode ID', 'Close', { duration: 3000 });
      this.router.navigate(['/barcodes/barcode-orders']);
      return;
    }

    this.setupFilterDebounce();
    this.loadData();
  }

  ngAfterViewInit(): void {
    this.dataSource.sort = this.sort;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  hasExpandedColumn(): boolean {
    return Object.values(this.expandedCols).some((v) => v);
  }

  toggleCol(col: string, event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (target.closest('.mat-sort-header-arrow')) return;

    this.expandedCols[col] = !this.expandedCols[col];
    this.colWidths[col] = this.expandedCols[col] ? 'auto' : this.defaultWidths[col];
  }

  private setupFilterDebounce(): void {
    this.filterSubject
      .pipe(debounceTime(300), takeUntil(this.destroy$))
      .subscribe(() => {
        this.currentPage = 1;
        this.applyClientFilters();
      });
  }

  private getTrimmedFilters(): BreakdownFilter {
    const f: BreakdownFilter = {};

    if (this.filters.matId?.toString().trim()) f.matId = this.filters.matId.toString().trim();
    if (this.filters.matShortDesc?.trim()) f.matShortDesc = this.filters.matShortDesc.trim();
    if (this.filters.matType?.trim()) f.matType = this.filters.matType.trim();

    if (this.filters.minQty !== '' && this.filters.minQty !== null && this.filters.minQty !== undefined) {
      f.minQty = Number(this.filters.minQty);
    }
    if (this.filters.maxQty !== '' && this.filters.maxQty !== null && this.filters.maxQty !== undefined) {
      f.maxQty = Number(this.filters.maxQty);
    }
    if (this.filters.minQtyDispatched !== '' && this.filters.minQtyDispatched !== null && this.filters.minQtyDispatched !== undefined) {
      f.minQtyDispatched = Number(this.filters.minQtyDispatched);
    }
    if (this.filters.maxQtyDispatched !== '' && this.filters.maxQtyDispatched !== null && this.filters.maxQtyDispatched !== undefined) {
      f.maxQtyDispatched = Number(this.filters.maxQtyDispatched);
    }

    return f;
  }

  loadData(): void {
    this.isLoading = true;

    this.barcodeService.getBarcodeBreakdown(this.barcodeId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.barcode = res;
          this.allBreakdowns = (res.breakdowns || []).map((item) => ({
            ...item,
             matShortDesc: item.matData?.desc || '',
             matType: item.matData?.matType || '',
            remainingQuantity:
              Number(item.quantity || 0) - Number(item.quantityDispatched || 0),
          }));

          this.applyClientFilters();
          this.isLoading = false;
        },
        error: () => {
          this.isLoading = false;
          this.snackBar.open('Failed to load breakdown', 'Close', { duration: 3000 });
        },
      });
  }

  applyFilters(): void {
    if (typeof this.filters.matId === 'string') {
      this.filters.matId = this.filters.matId.trimStart();
    }
    if (typeof this.filters.matShortDesc === 'string') {
      this.filters.matShortDesc = this.filters.matShortDesc.trimStart();
    }
    if (typeof this.filters.matType === 'string') {
      this.filters.matType = this.filters.matType.trimStart();
    }

    this.filterSubject.next();
  }

  applyClientFilters(): void {
    const f = this.getTrimmedFilters();

    let filtered = [...this.allBreakdowns];

    if (f.matId) {
      filtered = filtered.filter((x) =>
        String(x.matId).toLowerCase().includes(String(f.matId).toLowerCase()),
      );
    }

    if (f.matShortDesc) {
      filtered = filtered.filter((x) =>
        (x.matShortDesc || '').toLowerCase().includes(String(f.matShortDesc).toLowerCase()),
      );
    }

    if (f.matType) {
      filtered = filtered.filter((x) =>
        (x.matType || '').toLowerCase() === String(f.matType).toLowerCase(),
      );
    }

    if (f.minQty !== undefined) {
      filtered = filtered.filter((x) => Number(x.quantity) >= Number(f.minQty));
    }

    if (f.maxQty !== undefined) {
      filtered = filtered.filter((x) => Number(x.quantity) <= Number(f.maxQty));
    }

    if (f.minQtyDispatched !== undefined) {
      filtered = filtered.filter((x) => Number(x.quantityDispatched) >= Number(f.minQtyDispatched));
    }

    if (f.maxQtyDispatched !== undefined) {
      filtered = filtered.filter((x) => Number(x.quantityDispatched) <= Number(f.maxQtyDispatched));
    }

    this.totalRecords = filtered.length;
    this.totalPages = Math.max(1, Math.ceil(filtered.length / this.pageSize));

    const start = (this.currentPage - 1) * this.pageSize;
    const end = start + this.pageSize;

    this.dataSource.data = filtered.slice(start, end);
    this.updateMessage();
  }

  clearFilters(): void {
    this.filters = {
      matId: '',
      matShortDesc: '',
      matType: '',
      minQty: '',
      maxQty: '',
      minQtyDispatched: '',
      maxQtyDispatched: '',
    };

    this.currentPage = 1;
    this.applyClientFilters();
  }

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  onPageSizeChange(): void {
    this.currentPage = 1;
    this.applyClientFilters();
  }

  goToPage(p: number): void {
    if (p < 1 || p > this.totalPages) return;
    this.currentPage = p;
    this.applyClientFilters();
  }

  prevPage(): void {
    if (this.currentPage > 1) this.goToPage(this.currentPage - 1);
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) this.goToPage(this.currentPage + 1);
  }

  jumpToPage(): void {
    if (this.jumpPage && this.jumpPage >= 1 && this.jumpPage <= this.totalPages) {
      this.goToPage(this.jumpPage);
    }
    this.jumpPage = null;
  }

  private updateMessage(): void {
    const start = (this.currentPage - 1) * this.pageSize;
    const end = Math.min(start + this.pageSize, this.totalRecords);
    this.message = this.totalRecords === 0
      ? 'Showing 0 to 0 of 0 entries'
      : `Showing ${start + 1} to ${end} of ${this.totalRecords} entries`;
  }

  openMatDetail(row: BarcodeBreakdown): void {
    this.router.navigate(['/barcodes/barcode-orders', this.barcodeId, 'breakdown', 'mat', row.matId]);
  }

  goBack(): void {
    this.router.navigate(['/barcodes/barcode-orders']);
  }

  goToEdit(): void {
    this.router.navigate(['/barcodes/barcode-orders', this.barcodeId, 'edit']);
  }

  downloadCSV(): void {
    const rows = this.dataSource.data;

    const headers = [
      'Mat ID',
      'Short Description',
      'Mat Type',
      'Quantity',
      'Dispatched',
      'Remaining',
    ];

    const csvRows = rows.map((i) => [
      i.matId,
      i.matShortDesc || '',
      i.matType || '',
      i.quantity,
      i.quantityDispatched,
      i.remainingQuantity,
    ]);

    const csv = [headers, ...csvRows]
      .map((r) => r.map((v) => `"${v ?? ''}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');

    a.href = url;
    a.download = `breakdown-${this.barcodeId}.csv`;
    a.click();

    URL.revokeObjectURL(url);
  }
  openMatInfoDialog(row: BarcodeBreakdown): void {
  if (!row.matData) return;
  this.dialog.open(MatInfoDialogComponent, {
    data: { material: row.matData },
    width: '420px',
    maxWidth: '85vw',
    panelClass: 'mat-info-dialog-panel',
    autoFocus: false,
    restoreFocus: false,
  });
}
}