import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { Title } from '@angular/platform-browser';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';

import { PaginationComponent } from 'src/app/pagination/pagination.component';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';
import {
  QualityCheckUsersService,
  QualityCheckUser,
} from '@core/services/auth/quality-check-users.service';
import { UsersService } from '@core/services/auth/users.service';

@Component({
  selector: 'app-quality-check-users',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatTableModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    MatButtonModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    PaginationComponent,
    BreadcrumbHeaderComponent,
  ],
  templateUrl: './quality-check-users.component.html',
  styleUrls: ['./quality-check-users.component.scss'],
})
export class QualityCheckUsersComponent implements OnInit, OnDestroy {
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', route: '/dashboard' },
    { label: 'Admin' },
    { label: 'Master Table' },
    { label: 'Quality Check User', active: true },
  ];
  displayedColumns: string[] = [
    'S.No.',
    'Name',
    'Username',
    'Email',
    'Mobile',
    'Remarks',
    'Status',
    'Action',
  ];
  dataSource = new MatTableDataSource<QualityCheckUser>([]);
  isLoading = false;

  search = '';
  statusFilter: '' | 'true' | 'false' = '';

  pageSize = 10;
  currentPage = 1;
  totalPages = 1;
  totalRecords = 0;
  message = 'Showing 0 to 0 of 0 entries';

  // Add / Edit modal state
  isModalOpen = false;
  isSaving = false;
  editingRow: QualityCheckUser | null = null;
  systemUsers: Array<{ id: number; name: string; username: string; email?: string }> = [];
  loadingUsers = false;

  formData: {
    userId: number | null;
    remarks: string;
    isActive: boolean;
  } = {
    userId: null,
    remarks: '',
    isActive: true,
  };

  private destroy$ = new Subject<void>();

  constructor(
    private svc: QualityCheckUsersService,
    private usersSvc: UsersService,
    private snackBar: MatSnackBar,
    private title: Title,
    public router: Router,
  ) {}

  ngOnInit(): void {
    this.title.setTitle('Admin/Quality Check Users');
    this.loadData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadData(): void {
    this.isLoading = true;
    const isActive =
      this.statusFilter === '' ? undefined : this.statusFilter === 'true';

    this.svc
      .getAll({
        search: this.search,
        isActive,
        page: this.currentPage,
        limit: Number(this.pageSize),
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.dataSource.data = res.data || [];
          this.totalRecords = res.total ?? 0;
          this.totalPages = Math.max(1, res.totalPages ?? 1);
          this.currentPage = Number(res.page ?? 1);
          this.isLoading = false;
          this.updateMessage();
        },
        error: (err) => {
          this.isLoading = false;
          this.snackBar.open(
            this.extractError(err, 'Failed to load Quality Check Users'),
            'Close',
            { duration: 3500 },
          );
        },
      });
  }

  onSearch(): void {
    this.currentPage = 1;
    this.loadData();
  }

  clearFilters(): void {
    this.search = '';
    this.statusFilter = '';
    this.currentPage = 1;
    this.loadData();
  }

  onPageSizeChange(): void {
    this.currentPage = 1;
    this.loadData();
  }

  goToPage(p: number): void {
    if (p < 1 || p > this.totalPages) return;
    this.currentPage = p;
    this.loadData();
  }

  getRowSerial(index: number): number {
    return (this.currentPage - 1) * Number(this.pageSize) + index + 1;
  }

  private updateMessage(): void {
    const start = (this.currentPage - 1) * Number(this.pageSize);
    const end = Math.min(start + Number(this.pageSize), this.totalRecords);
    this.message =
      this.totalRecords === 0
        ? 'Showing 0 to 0 of 0 entries'
        : `Showing ${start + 1} to ${end} of ${this.totalRecords} entries`;
  }

  async openAddModal(): Promise<void> {
    this.editingRow = null;
    this.formData = { userId: null, remarks: '', isActive: true };
    this.isModalOpen = true;
    await this.loadSystemUsers();
  }

  openEditModal(row: QualityCheckUser): void {
    this.editingRow = row;
    this.formData = {
      userId: row.userId,
      remarks: row.remarks ?? '',
      isActive: row.isActive,
    };
    this.isModalOpen = true;
  }

  closeModal(): void {
    if (this.isSaving) return;
    this.isModalOpen = false;
    this.editingRow = null;
  }

  private async loadSystemUsers(): Promise<void> {
    this.loadingUsers = true;
    try {
      const list = await this.usersSvc.getActiveUsers();
      this.systemUsers = Array.isArray(list) ? list : [];
    } catch {
      this.systemUsers = [];
    } finally {
      this.loadingUsers = false;
    }
  }

  saveModal(): void {
    if (!this.editingRow && !this.formData.userId) {
      this.snackBar.open('Please select a system user.', 'Close', { duration: 3000 });
      return;
    }

    this.isSaving = true;
    if (this.editingRow) {
      this.svc
        .update(this.editingRow.qcUserId, {
          remarks: this.formData.remarks.trim(),
          isActive: this.formData.isActive,
        })
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.isSaving = false;
            this.isModalOpen = false;
            this.snackBar.open('Quality Check User updated.', 'Close', { duration: 2500 });
            this.loadData();
          },
          error: (err) => {
            this.isSaving = false;
            this.snackBar.open(
              this.extractError(err, 'Failed to update Quality Check User'),
              'Close',
              { duration: 3500 },
            );
          },
        });
    } else {
      this.svc
        .create({
          userId: Number(this.formData.userId),
          remarks: this.formData.remarks.trim() || undefined,
          isActive: this.formData.isActive,
        })
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.isSaving = false;
            this.isModalOpen = false;
            this.snackBar.open('Quality Check User added.', 'Close', { duration: 2500 });
            this.loadData();
          },
          error: (err) => {
            this.isSaving = false;
            this.snackBar.open(
              this.extractError(err, 'Failed to create Quality Check User'),
              'Close',
              { duration: 3500 },
            );
          },
        });
    }
  }

  deleteRow(row: QualityCheckUser): void {
    const label = row.name || row.username || `#${row.qcUserId}`;
    if (!confirm(`Remove "${label}" from Quality Check Users?`)) return;

    this.svc
      .delete(row.qcUserId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.snackBar.open('Quality Check User deleted.', 'Close', { duration: 2500 });
          this.loadData();
        },
        error: (err) => {
          this.snackBar.open(
            this.extractError(err, 'Failed to delete Quality Check User'),
            'Close',
            { duration: 3500 },
          );
        },
      });
  }

  private extractError(err: any, fallback: string): string {
    const raw = err?.error?.message ?? err?.message?.message ?? err?.message;
    if (Array.isArray(raw) && raw.length) return raw.join(' ');
    if (typeof raw === 'string' && raw.trim()) return raw;
    return fallback;
  }
}
