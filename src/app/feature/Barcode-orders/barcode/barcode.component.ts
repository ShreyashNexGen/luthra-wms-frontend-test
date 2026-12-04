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
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { Subject, takeUntil } from 'rxjs';
import { trigger, transition, style, animate } from '@angular/animations';
import { PaginationComponent } from 'src/app/pagination/pagination.component';

import {
  Barcode, BarcodeFilter, BarcodeService,
  BarcodeStatus, BarcodeStockStatus,
  MaterialSearchFilter, MaterialSearchRow,
} from '@core/services/auth/barcode.service';

import { BarcodeDeleteConfirmComponent } from './barcode-delete-confirm/barcode-delete-confirm.component';
import { Title } from '@angular/platform-browser';
type SearchMode = 'barcode' | 'material';

@Component({
  selector: 'app-barcode',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatTableModule, MatSortModule, MatButtonModule, MatIconModule,
    MatInputModule, MatSelectModule, MatFormFieldModule,
    MatDialogModule, MatSnackBarModule, MatProgressSpinnerModule,
    MatTooltipModule, MatCardModule,
    MatDatepickerModule,  
    MatNativeDateModule,PaginationComponent
  ],
  templateUrl: './barcode.component.html',
  styleUrls: ['./barcode.component.scss'],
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
    trigger('advancedSlide', [
      transition(':enter', [
        style({ opacity: 0, height: '0px', overflow: 'hidden' }),
        animate('200ms ease-out', style({ opacity: 1, height: '*' })),
      ]),
      transition(':leave', [
        style({ overflow: 'hidden' }),
        animate('150ms ease-in', style({ opacity: 0, height: '0px' })),
      ]),
    ]),
  ],
})
export class BarcodeComponent implements OnInit, AfterViewInit, OnDestroy {
  searchMode: SearchMode = 'barcode';

  barcodeDisplayedColumns = [
    'Id', 'barcodeName', 'storageLocation',
    'barcodeStatus', 'stockStatus', 'createdOn', 'action',
  ];

  materialDisplayedColumns = [
    'Id', 'barcodeName', 'barcodeStatus', 'stockStatus', 'storageLocation',
    'matId', 'matShortDesc', 'matType', 'quantity', 'remainingQuantity', 'createdOn',
  ];

  dataSource   = new MatTableDataSource<any>([]);
  isLoading    = false;
  showFilters  = true;
  showAdvanced = false;

  pageSize     = 10;
  currentPage  = 1;
  totalPages   = 1;
  totalRecords = 0;
  jumpPage: number | null = null;
  message = 'Showing 0 to 0 of 0 entries';

  barcodeFilters: BarcodeFilter = {
     barcodeId: null as any, barcodeName: '', matDesc: '', storageLocation: '',
    barcodeStatus: '' as any, stockStatus: '' as any, fromDate: '', toDate: '',
  };

  materialFilters: MaterialSearchFilter = {
    barcodeId: '', barcodeName: '', barcodeStatus: '', stockStatus: '',
    storageLocation: '', matShortDesc: '', fromDate: '', toDate: '',
  };



  statusOptions = [
    { label: 'Inbound',   value: BarcodeStatus.INBOUND   },
    { label: 'Outbound',  value: BarcodeStatus.OUTBOUND  },
    { label: 'Pending',   value: BarcodeStatus.PENDING   },
    { label: 'Completed', value: BarcodeStatus.COMPLETED },
  ];

  stockStatusOptions = [
    { label: 'Available', value: BarcodeStockStatus.AVAILABLE },
    { label: 'Consumed',  value: BarcodeStockStatus.CONSUMED  },
  ];

  private destroy$ = new Subject<void>();
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private barcodeService: BarcodeService,
    private dialog:   MatDialog,
    private snackBar: MatSnackBar,
    private router:   Router,
    private title:   Title,
  ) {}

  ngOnInit(): void        { this.loadData();
    this.title.setTitle('Barcode Management');
   }
  ngAfterViewInit(): void { this.dataSource.sort = this.sort; }
  ngOnDestroy(): void     { this.destroy$.next(); this.destroy$.complete(); }


  // ── Toggles ──────────────────────────────────────────────────
  toggleAdvanced(): void { this.showAdvanced = !this.showAdvanced; }
  toggleFilters():  void { this.showFilters  = !this.showFilters;  }

  toggleSearchMode(): void {
    this.searchMode = this.searchMode === 'barcode' ? 'material' : 'barcode';
    this.currentPage = 1;
    this.dataSource.data = [];
    this.loadData();
  }

  // ── Filter builders ───────────────────────────────────────────
  private getTrimmedBarcodeFilters(): BarcodeFilter {
    const f: BarcodeFilter = {};
    const barcodeIdVal = Number(this.barcodeFilters.barcodeId);
    if (!isNaN(barcodeIdVal) && barcodeIdVal > 0) {f.barcodeId = barcodeIdVal;}
    if (this.barcodeFilters.barcodeName?.trim())               f.barcodeName     = this.barcodeFilters.barcodeName.trim();
    if (this.barcodeFilters.matDesc?.trim())                   f.matDesc         = this.barcodeFilters.matDesc.trim();
    if (this.barcodeFilters.storageLocation?.trim())           f.storageLocation = this.barcodeFilters.storageLocation.trim();
    if ((this.barcodeFilters.barcodeStatus as string)?.trim()) f.barcodeStatus   = this.barcodeFilters.barcodeStatus;
    if ((this.barcodeFilters.stockStatus   as string)?.trim()) f.stockStatus     = this.barcodeFilters.stockStatus;
    if (this.barcodeFilters.fromDate?.trim())                  f.fromDate        = this.barcodeFilters.fromDate.trim();
    if (this.barcodeFilters.toDate?.trim())                    f.toDate          = this.barcodeFilters.toDate.trim();
    return f;
  }

  private getTrimmedMaterialFilters(): MaterialSearchFilter {
    const f: MaterialSearchFilter = {};
    if (this.materialFilters.barcodeId?.trim())                 f.barcodeId       = this.materialFilters.barcodeId.trim();
    if (this.materialFilters.barcodeName?.trim())               f.barcodeName     = this.materialFilters.barcodeName.trim();
    if (this.materialFilters.storageLocation?.trim())           f.storageLocation = this.materialFilters.storageLocation.trim();
    if ((this.materialFilters.barcodeStatus as string)?.trim()) f.barcodeStatus   = this.materialFilters.barcodeStatus;
    if ((this.materialFilters.stockStatus   as string)?.trim()) f.stockStatus     = this.materialFilters.stockStatus;
    if (this.materialFilters.matShortDesc?.trim())              f.matShortDesc    = this.materialFilters.matShortDesc.trim();
    if (this.materialFilters.fromDate?.trim())                  f.fromDate        = this.materialFilters.fromDate.trim();
    if (this.materialFilters.toDate?.trim())                    f.toDate          = this.materialFilters.toDate.trim();
    return f;
  }

  // ── Data loading ──────────────────────────────────────────────
  loadData(): void {
    this.isLoading = true;
    if (this.searchMode === 'barcode') {
      this.barcodeService
        .getBarcodes(this.getTrimmedBarcodeFilters(), this.currentPage, this.pageSize)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (res) => {
            this.dataSource.data  = res.data;
            this.totalPages       = res.totalPages;
            this.totalRecords     = res.total;
            this.currentPage      = +res.page;
            this.isLoading        = false;
            this.updateMessage();
          },
          error: () => {
            this.isLoading = false;
            this.snackBar.open('Failed to load barcodes', 'Close', { duration: 3000 });
          },
        });
    } else {
      this.barcodeService
        .searchMaterials(this.getTrimmedMaterialFilters(), this.currentPage, this.pageSize)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (res) => {
            this.dataSource.data  = res.data;
            this.totalPages       = res.totalPages;
            this.totalRecords     = res.total;
            this.currentPage      = +res.page;
            this.isLoading        = false;
            this.updateMessage();
          },
          error: () => {
            this.isLoading = false;
            this.snackBar.open('Failed to load materials', 'Close', { duration: 3000 });
          },
        });
    }
  }
openPicker(input: HTMLInputElement): void {
  try {
    if ('showPicker' in input) {
      (input as any).showPicker();
    }
  } catch {}
}
  onSearch(): void { this.currentPage = 1; this.loadData(); }

  clearFilters(): void {
    this.barcodeFilters = {
      barcodeId: null as any, barcodeName: '', matDesc: '', storageLocation: '',
      barcodeStatus: '' as any, stockStatus: '' as any, fromDate: '', toDate: '',
    };
    this.materialFilters = {
      barcodeId: null as any, barcodeName: '', barcodeStatus: '', stockStatus: '',
      storageLocation: '', matShortDesc: '', fromDate: '', toDate: '',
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

  prevPage(): void { if (this.currentPage > 1) this.goToPage(this.currentPage - 1); }
  nextPage(): void { if (this.currentPage < this.totalPages) this.goToPage(this.currentPage + 1); }

  jumpToPage(): void {
    if (this.jumpPage && this.jumpPage >= 1 && this.jumpPage <= this.totalPages) {
      this.goToPage(this.jumpPage);
    }
    this.jumpPage = null;
  }

  private updateMessage(): void {
    const start = (this.currentPage - 1) * this.pageSize;
    const end   = Math.min(start + this.pageSize, this.totalRecords);
    this.message = this.totalRecords === 0
      ? 'Showing 0 to 0 of 0 entries'
      : `Showing ${start + 1} to ${end} of ${this.totalRecords} entries`;
  }

  openBreakdown(row: Barcode | MaterialSearchRow): void {
    const barcodeId = 'barcodeId' in row ? row.barcodeId : row.id;
    this.router.navigate(['/barcodes/barcode-orders', barcodeId, 'breakdown']);
  }

  openMaterialBreakdown(row: MaterialSearchRow): void {
    this.router.navigate(['/barcodes/barcode-orders', row.barcodeId, 'breakdown', 'mat', row.matId]);
  }

  openAddDialog(): void { this.router.navigate(['/barcodes/barcode-orders/add']); }

  openEditPage(row: Barcode): void {
    this.router.navigate(['/barcodes/barcode-orders', row.id, 'edit']);
  }

  confirmDelete(row: Barcode): void {
    const ref = this.dialog.open(BarcodeDeleteConfirmComponent, {
      width: '400px',
      data: { barcodeName: row.barcodeName, id: row.id },
    });
    ref.afterClosed().subscribe((confirmed) => {
      if (confirmed) {
        this.barcodeService.deleteBarcode(row.id).subscribe({
          next: () => {
            this.loadData();
            this.snackBar.open('Barcode deleted', 'Close', { duration: 3000 });
          },
          error: () => this.snackBar.open('Failed to delete barcode', 'Close', { duration: 3000 }),
        });
      }
    });
  }

  downloadCSV(): void {
    if (this.searchMode === 'barcode') {
      this.barcodeService.getBarcodes(this.getTrimmedBarcodeFilters(), 1, 10000).subscribe({
        next: (res) => {
          const headers = ['Barcode Name', 'Storage Location', 'Barcode Status', 'Stock Status', 'Created On', 'Created By'];
          const rows = res.data.map((b: Barcode) => [
            b.barcodeName, b.storageLocation ?? '', b.barcodeStatus, b.stockStatus,
            b.createdOn ? new Date(b.createdOn).toLocaleString() : '',
            b.createdByUsername ?? b.createdBy ?? '',
          ]);
          this._downloadCSVBlob([headers, ...rows], 'barcodes.csv');
        },
        error: () => this.snackBar.open('Failed to download CSV', 'Close', { duration: 3000 }),
      });
    } else {
      this.barcodeService.searchMaterials(this.getTrimmedMaterialFilters(), 1, 10000).subscribe({
        next: (res) => {
          const headers = ['Barcode Name', 'Barcode Status', 'Stock Status', 'Storage Location', 'Mat ID', 'Short Desc', 'Mat Type', 'Quantity', 'Remaining', 'Created On'];
          const rows = res.data.map((r: MaterialSearchRow) => [
            r.barcodeName || ('ID: ' + r.barcodeId), r.barcodeStatus, r.stockStatus,
            r.storageLocation, r.matId, r.matShortDesc || '', r.matType || '',
            r.quantity, r.remainingQuantity ?? '',
            r.barcodeCreatedOn ? new Date(r.barcodeCreatedOn).toLocaleString() : '',
          ]);
          this._downloadCSVBlob([headers, ...rows], 'material-search.csv');
        },
        error: () => this.snackBar.open('Failed to download CSV', 'Close', { duration: 3000 }),
      });
    }
  }

  private _downloadCSVBlob(rows: any[][], filename: string): void {
    const csv  = rows.map((r) => r.map((v) => `"${v ?? ''}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }
  
}