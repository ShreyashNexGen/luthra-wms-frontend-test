import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { MatTableDataSource, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow } from '@angular/material/table';
import { MatSnackBar } from '@angular/material/snack-bar';
import { PdfTemplatesService } from 'src/app/utilities/pdf-templates.service';
import { PaginationService } from './../../core/services/auth/pagination.service';
import { MatDialog } from '@angular/material/dialog';
import { StatusDialogComponent } from './status-dialog.component';
import { MatCard } from '@angular/material/card';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { TrimInputDirective } from '../../Custom/trim-input.directive';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/autocomplete';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';
import { NgClass, SlicePipe, TitleCasePipe } from '@angular/common';
import { PaginationComponent } from '../../pagination/pagination.component';
import { Title } from '@angular/platform-browser';
export interface SendDataDto {
  page: number;
  limit: number;
}

@Component({
    selector: 'app-access-templates',
    templateUrl: './access-templates.component.html',
    styleUrls: ['./access-templates.component.scss'],
    imports: [BreadcrumbHeaderComponent, MatCard, ReactiveFormsModule, MatFormField, MatLabel, MatInput, TrimInputDirective, MatSelect, MatOption, MatButton, MatIcon, FormsModule, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, NgClass, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow, PaginationComponent, SlicePipe, TitleCasePipe]
})
export class AccessTemplatesComponent implements OnInit {
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', route: '/dashboard' },
    { label: 'Admin' },
    { label: 'Access Templates', active: true },
  ];
  accessForm: FormGroup;

  typeOptions = [
    { value: 'poPdf', viewValue: 'PO Pdf' },
    { value: 'poBill', viewValue: 'PO Bill' },
    { value: 'soPdf', viewValue: 'SO Pdf' },
    { value: 'soBill', viewValue: 'SO Bill' },
  ];

  dataSource = new MatTableDataSource<any>([]);
  currentPage = 1;
  totalEntries = 0;
  lastPage = 0;
  selectedValue = 10;
  message = '';

  sendData: SendDataDto = {
    page: 1,
    limit: 10,
  };

  displayedColumns = ['SNo', 'name', 'type', 'status'];

  constructor(
    private fb: FormBuilder,
    private pdfTemplatesService: PdfTemplatesService,
    private paginationService: PaginationService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
    private title: Title
  ) {
    this.accessForm = this.fb.group({
      name: [''],
      type: [''],
    });
  }

  ngOnInit(): void {
    this.title.setTitle('Admin/Access Templates');
    this.fetchData();
  }

  fetchData(): void {
    this.pdfTemplatesService
      .findAll(this.sendData, this.accessForm.value)
      .subscribe(
        (val) => {
          this.dataSource.data = val.data;
          this.totalEntries = val.total;
          this.lastPage = Math.ceil(this.totalEntries / this.sendData.limit);
          this.paginationService.totalPage = this.lastPage;
          this.updateEntriesMessage();
        },
        (error) => this.showSnackBar(`Error: ${error.message}`)
      );
  }

  onPageChange(page: number): void {
    if (this.currentPage !== page) {
      this.currentPage = this.sendData.page = page;
      this.fetchData();
    }
  }

  updateEntriesMessage(): void {
    const start =
      this.totalEntries === 0
        ? 0
        : (this.sendData.page - 1) * this.sendData.limit + 1;
    const end = Math.min(start + this.sendData.limit - 1, this.totalEntries);
    this.message = `Showing ${start} to ${end} of ${this.totalEntries} entries`;
  }

  searchData(): void {
    this.sendData.page = this.currentPage = 1;
    this.fetchData();
  }

  page(): void {
    const newLimit = +this.selectedValue;
    if (this.sendData.limit !== newLimit) {
      this.sendData.limit = newLimit;
      this.fetchData();
    }
  }
  updateStatus(data) {
    const dialogRef = this.dialog.open(StatusDialogComponent, { data });
    dialogRef.afterClosed().subscribe({
      next: (val) => {
        if (val) {
          this.fetchData();
        }
      },
    });
  }

  resetFilter(): void {
    this.sendData.page = this.currentPage = 1;
    this.accessForm.reset({ name: '', type: '' });
    this.fetchData();
  }

  showSnackBar(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'top',
    });
  }
}
