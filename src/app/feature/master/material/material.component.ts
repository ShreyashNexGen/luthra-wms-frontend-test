import { Component, OnInit, ViewChild, AfterViewInit, OnDestroy } from '@angular/core';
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
import { Subject, takeUntil } from 'rxjs';
import { trigger, transition, style, animate } from '@angular/animations';
import { PaginationComponent } from 'src/app/pagination/pagination.component';
import {
  Material,
  MaterialService,
  MaterialFilter,
} from '@core/services/auth/material.service';

import { MaterialDeleteConfirmComponent } from './material-delete-confirm/material-delete-confirm.component';
import { Title } from '@angular/platform-browser';
import { MaterialCategoryOption, MATERIAL_CATEGORY_OPTIONS } from '@core/services/auth/material.service';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';
@Component({
  selector: 'app-material',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    BreadcrumbHeaderComponent,
    MatTableModule,
    MatSortModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatFormFieldModule,
    MatDialogModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatCardModule,
    PaginationComponent,
  ],
  templateUrl: './material.component.html',
  styleUrls: ['./material.component.scss'],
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
export class MaterialComponent implements OnInit, AfterViewInit, OnDestroy {
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', route: '/home' },
    { label: 'Master', route: '/master' },
    { label: 'Material', active: true },
  ];

  // ─── Table Columns ───────────────────────────────────────────
  displayedColumns: string[] = [
    'matId',
    'matNo',
    'plant',
    'matType',
    'matCategory',
    'desc',
    'uom',
    'isActive',
    'action',
  ];

  // ─── Table State ─────────────────────────────────────────────
  dataSource = new MatTableDataSource<Material>([]);
  isLoading = false;
  showFilters = true;
  showExtendedFilters = false;

  // ─── Pagination ──────────────────────────────────────────────
  pageSize = 10;
  currentPage = 1;
  totalPages = 1;
  totalRecords = 0;
  jumpPage: number | null = null;
  message = 'Showing 0 to 0 of 0 entries';
  matCategoryOptions: MaterialCategoryOption[] = MATERIAL_CATEGORY_OPTIONS;
  // ─── Filters ─────────────────────────────────────────────────
  filters: MaterialFilter = {};

  // ─── RxJS ────────────────────────────────────────────────────
  private destroy$ = new Subject<void>();

  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private materialService: MaterialService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private title: Title,
    private router: Router,
  ) {}

  // ─── Lifecycle ───────────────────────────────────────────────
  ngOnInit(): void {
    this.title.setTitle('Material Management');
    // this.setupFilterDebounce();
    this.loadData();
  }

  ngAfterViewInit(): void {
    this.dataSource.sort = this.sort;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ─── Filter Helpers ──────────────────────────────────────────
  private getTrimmedFilters(): MaterialFilter {
    const trimmed: MaterialFilter = {};

    if (this.filters.matId !== undefined && this.filters.matId !== null && this.filters.matId !== ('' as any)) {trimmed.matId = this.filters.matId;}
    if (this.filters.matNo?.trim()) trimmed.matNo = this.filters.matNo.trim();
    if (this.filters.plant?.trim()) trimmed.plant = this.filters.plant.trim();
    if (this.filters.matType?.trim()) trimmed.matType = this.filters.matType.trim();
    if (this.filters.matCategory?.trim()) trimmed.matCategory = this.filters.matCategory.trim();
    if (this.filters.matGroup?.trim()) trimmed.matGroup = this.filters.matGroup.trim();
    if (this.filters.uom?.trim()) trimmed.uom = this.filters.uom.trim();
    if (this.filters.desc?.trim()) trimmed.desc = this.filters.desc.trim();
    if (this.filters.purchasingGroup?.trim()) trimmed.purchasingGroup = this.filters.purchasingGroup.trim();
    if (this.filters.valuationClass?.trim()) trimmed.valuationClass = this.filters.valuationClass.trim();
    if (this.filters.currency?.trim()) trimmed.currency = this.filters.currency.trim();
    if (this.filters.isActive !== undefined && this.filters.isActive !== null) {
      trimmed.isActive = this.filters.isActive;
    }

    return trimmed;
  }

  // ─── Load Data ───────────────────────────────────────────────
  loadData(): void {
    this.isLoading = true;

    this.materialService
      .getMaterials(this.getTrimmedFilters(), this.currentPage, this.pageSize)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.dataSource.data = res.data;
          this.totalPages = res.totalPages;
          this.totalRecords = res.total;
          this.currentPage = +res.page;
          this.isLoading = false;
          this.updateMessage();
        },
        error: () => {
          this.isLoading = false;
          this.snackBar.open('Failed to load material data', 'Close', { duration: 3000 });
        },
      });
  }

  private updateMessage(): void {
    const start = (this.currentPage - 1) * this.pageSize;
    const end = Math.min(start + this.pageSize, this.totalRecords);
    this.message = this.totalRecords === 0
      ? 'Showing 0 to 0 of 0 entries'
      : `Showing ${start + 1} to ${end} of ${this.totalRecords} entries`;
  }

  // ─── Filter Actions ──────────────────────────────────────────
  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  onSearch(): void {
    this.currentPage = 1;
    this.loadData();
  }

  clearFilters(): void {
    this.filters = {};
    this.showExtendedFilters = false;
    this.currentPage = 1;
    this.loadData();
  }

  // ─── Pagination Actions ──────────────────────────────────────
  onPageSizeChange(): void {
    this.currentPage = 1;
    this.loadData();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.loadData();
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
 categoryLabel(code?: string): string {
    return this.matCategoryOptions.find(c => c.code === code)?.label || code || '—';
  }
  // ─── Navigation: Add / Edit / Overview (routed pages) ─────────
  openAddDialog(): void {
    this.router.navigate(['/master/material/add']);
  }

  openEditDialog(row: Material): void {
    this.router.navigate(['/master/material', row.matId, 'edit']);
  }

  openOverview(row: Material): void {
    this.router.navigate(['/master/material', row.matId, 'view']);
  }

  // ─── Dialog: Delete ──────────────────────────────────────────
  confirmDelete(row: Material): void {
    const ref = this.dialog.open(MaterialDeleteConfirmComponent, {
      width: '440px',
      data: { matId: row.matId, shortDesc: row.desc },
    });

    ref.afterClosed().subscribe((confirmed) => {
      if (confirmed) {
        this.materialService.deleteMaterial(row.matId).subscribe({
          next: () => {
            this.loadData();
            this.snackBar.open('Material deleted successfully', 'Close', { duration: 3000 });
          },
          error: () => {
            this.snackBar.open('Failed to delete material', 'Close', { duration: 3000 });
          },
        });
      }
    });
  }

  // ─── CSV Download ────────────────────────────────────────────

  /**
   * Escapes a single CSV field: wraps in double quotes and doubles any
   * internal double quotes, per RFC 4180. Previously only `desc` was
   * quoted — any other field containing a comma, quote, or newline
   * (matNo, matGroup, currency, etc.) would silently corrupt the
   * CSV's column structure. Now every field goes through this.
   */
  private escapeCsvField(value: unknown): string {
    const str = value === null || value === undefined ? '' : String(value);
    return `"${str.replace(/"/g, '""')}"`;
  }

  downloadCSV(): void {
    const filtersToSend = this.getTrimmedFilters();

    this.materialService.getMaterials(filtersToSend, 1, 10000).subscribe({
      next: (res) => {
        const headers = [
          'Mat ID', 'Mat No', 'Plant', 'Valuation Type', 'Description', 'Mat Type',
          'Mat Category', 'Mat Group', 'UOM', 'Purchasing Group', 'ABC Indicator', 'MRP Type',
          'Valuation Class', 'Price Control', 'Unit Rate', 'Currency', 'Price Unit', 'Qty', 'Status',
        ];

        const rows = res.data.map((m) => [
          m.matId,
          m.matNo ?? '',
          m.plant,
          m.valuationType ?? '',
          m.desc ?? '',
          m.matType,
          m.matCategory ?? '',
          m.matGroup ?? '',
          m.uom,
          m.purchasingGroup ?? '',
          m.abcIndicator ?? '',
          m.mrpType ?? '',
          m.valuationClass ?? '',
          m.priceControl ?? '',
          m.unitrate ?? '',
          m.currency ?? '',
          m.priceUnit ?? '',
          m.qty ?? '',
          m.isActive ? 'Active' : 'Inactive',
        ]);

        const csvContent = [headers, ...rows]
          .map((row) => row.map((field) => this.escapeCsvField(field)).join(','))
          .join('\r\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');

        a.href = url;
        a.download = 'materials.csv';
        a.click();

        URL.revokeObjectURL(url);
      },
      error: () => {
        this.snackBar.open('Failed to download CSV', 'Close', { duration: 3000 });
      },
    });
  }
}