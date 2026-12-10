import { Component, ViewChild, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  FormsModule,
} from '@angular/forms';
import { MatPaginator } from '@angular/material/paginator';
import {
  MatTable,
  MatColumnDef,
  MatHeaderCellDef,
  MatHeaderCell,
  MatCellDef,
  MatCell,
  MatHeaderRowDef,
  MatHeaderRow,
  MatRowDef,
  MatRow,
} from '@angular/material/table';
import { Title } from '@angular/platform-browser';
import { EventLogService } from '@core/services/auth/event-log.service';
import { PaginationService } from '@core/services/auth/pagination.service';
import { MatCard } from '@angular/material/card';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';
import { PaginationComponent } from '../../pagination/pagination.component';
import { SlicePipe, JsonPipe, DatePipe } from '@angular/common';

@Component({
  selector: 'app-all-event-log',
  templateUrl: './all-event-log.component.html',
  styleUrls: ['./all-event-log.component.scss'],
  standalone: true,
  imports: [
    BreadcrumbHeaderComponent,
    MatCard,
    ReactiveFormsModule,
    FormsModule,
    MatFormField,
    MatLabel,
    MatInput,
    MatSelect,
    MatOption,
    MatButton,
    MatIcon,
    MatTable,
    MatColumnDef,
    MatHeaderCellDef,
    MatHeaderCell,
    MatCellDef,
    MatCell,
    MatHeaderRowDef,
    MatHeaderRow,
    MatRowDef,
    MatRow,
    PaginationComponent,
    SlicePipe,
    JsonPipe,
    DatePipe,
  ],
})
export class AllEventLogComponent implements OnInit {
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', route: '/dashboard' },
    { label: 'Admin' },
    { label: 'Event Log', active: true },
  ];

  constructor(
    private eventLogService: EventLogService,
    private fb: FormBuilder,
    private title: Title,
    private paginationService: PaginationService,
  ) {
    this.title.setTitle('All Event Log');
  }

  displayedColumns = [
    'No',
    'id',
    'user',
    'action',
    'api',
    'description',
    'payload',
    'query',
    'params',
    'timeStamp',
  ];

  actionOptions = [
    { label: 'All', value: '' },
    { label: 'GET', value: 'GET' },
    { label: 'POST', value: 'POST' },
    { label: 'PUT', value: 'PUT' },
    { label: 'PATCH', value: 'PATCH' },
    { label: 'DELETE', value: 'DELETE' },
  ];

  // ── Table ─────────────────────────────────────────────────────────────
  myForm: EventLogElement[] = [];
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  // ── Pagination ────────────────────────────────────────────────────────
  currentPage = 1;
  totalEntries = 0;
  lastPage = 1;
  message = 'Showing 0 to 0 of 0 entries';
  selectedValue = 10;
  sendData: PaginationDto = { page: 1, limit: 10 };

  // ── Form ──────────────────────────────────────────────────────────────
  checkForm!: FormGroup;

  ngOnInit(): void {
    this.title.setTitle('Admin/All Event Log');
    this.checkForm = this.fb.group({
      username: [null],
      action: [''],
      api: [null],
      description: [null],
      payload: [null],
      query: [null],
      params: [null],
      fromDateTime: [null],
      toDateTime: [null],
    });

    this.loadData();
  }

  // ── Date helper ──────────────────────────────────────────────────────
  private toIso(dateTime: string | null): string | null {
    if (!dateTime) return null;
    return new Date(dateTime).toISOString();
  }

  // ── Search ───────────────────────────────────────────────────────────
  getlogData(): void {
    const {
      username,
      action,
      api,
      description,
      payload,
      query,
      params,
      fromDateTime,
      toDateTime,
    } = this.checkForm.value;

   const requestPayload: SearchLogDto = {
  username: username?.trim() || null,
  action: action ? [action] : [''],
  api: api?.trim() || null,
  description: description?.trim() || null,
  payload: this.normalizeJsonSearch(payload),
  query: this.normalizeJsonSearch(query),
  params: this.normalizeJsonSearch(params),
  fromDate: this.toIso(fromDateTime),
  toDate: this.toIso(toDateTime),
};

    this.sendData.page = 1;
    this.currentPage = 1;

    this.eventLogService.getLog(this.sendData, requestPayload).subscribe({
      next: (val) => {
        this.myForm = val['data'] || [];
        this.updatePagination(val['total'] || 0);
      },
    });
  }

  private loadData(): void {
    const requestPayload: SearchLogDto = {
      username: null,
      action: [''],
      api: null,
      description: null,
      payload: null,
      query: null,
      params: null,
      fromDate: null,
      toDate: null,
    };

    this.eventLogService.getLog(this.sendData, requestPayload).subscribe({
      next: (val) => {
        this.myForm = val['data'] || [];
        this.updatePagination(val['total'] || 0);
      },
    });
  }
private normalizeJsonSearch(value: string | null): string | null {
  if (!value?.trim()) return null;

  let cleaned = value.trim();

  // remove wrapping quotes if pasted like "\"{...}\""
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1);
  }

  // unescape pasted JSON string
  cleaned = cleaned.replace(/\\"/g, '"');

  return cleaned;
}
  openPicker(input: HTMLInputElement): void {
    try {
      if ('showPicker' in input) {
        (input as any).showPicker();
      }
    } catch (e) {
      // ignore browser restrictions
    }
  }

  // ── Reset ────────────────────────────────────────────────────────────
  clearFilters(): void {
    this.checkForm.reset({
      username: null,
      action: '',
      api: null,
      description: null,
      payload: null,
      query: null,
      params: null,
      fromDateTime: null,
      toDateTime: null,
    });

    this.sendData.page = 1;
    this.currentPage = 1;

    this.loadData();
  }

  // ── Pagination ───────────────────────────────────────────────────────
  async onPageChange(page: number): Promise<void> {
    this.currentPage = page;
    this.sendData.page = page;
    this.sendData.limit = Number(this.selectedValue);
    this.getlogData();
  }

  async page(): Promise<void> {
    this.sendData.limit = Number(this.selectedValue);
    this.sendData.page = 1;
    this.currentPage = 1;
    this.getlogData();
  }

  private updatePagination(total: number): void {
    this.totalEntries = total;
    this.lastPage = this.hasDecimal(total / this.sendData.limit);
    this.paginationService.totalPage = this.lastPage;
    this.EntriesMessage(this.sendData.page, this.sendData.limit, total);
  }

  EntriesMessage(page: number, limit: number, total: number): void {
    const start = (page - 1) * limit;
    const end = start + limit;

    if (total === 0) this.message = `Showing 0 to 0 of 0 entries`;
    else if (start === 0 && end > total)
      this.message = `Showing 1 to ${total} of ${total} entries`;
    else if (start === 0)
      this.message = `Showing 1 to ${limit} of ${total} entries`;
    else if (end > total)
      this.message = `Showing ${start + 1} to ${total} of ${total} entries`;
    else
      this.message = `Showing ${start + 1} to ${end} of ${total} entries`;
  }

  hasDecimal(n: number): number {
    return n.toString().includes('.') ? Math.ceil(n) : n;
  }
  showExtendedSearch = false;

toggleExtendedSearch(): void {
  this.showExtendedSearch = !this.showExtendedSearch;
}


// Add this property
expandedCells = new Set<string>();

toggleCell(rowId: number, col: string): void {
  const key = `${rowId}-${col}`;
  if (this.expandedCells.has(key)) {
    this.expandedCells.delete(key);
  } else {
    this.expandedCells.add(key);
  }
}

isExpanded(rowId: number, col: string): boolean {
  return this.expandedCells.has(`${rowId}-${col}`);
}
}


// ── Interfaces ───────────────────────────────────────────────────────
export interface EventLogElement {
  id: number;
  userId: number;
  username?: string | null;
  name?: string | null;
  action: string;
  payload: any;
  query: any;
  params: any;
  api: string;
  description: string;
  timeStamp: Date;
}

export interface SearchLogDto {
  username?: string | null;
  action?: string[];
  api?: string | null;
  description?: string | null;
  payload?: string | null;
  query?: string | null;
  params?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
}

export interface PaginationDto {
  page: number;
  limit: number;
}