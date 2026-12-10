import { Component, OnInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow, MatNoDataRow } from '@angular/material/table';
import { EmpEditComponent } from './emp-edit/emp-edit.component';
import { UsersService } from '@core/services/auth/users.service';
import { Users } from '@models/auth/users.model';
import { PaginationService } from '@core/services/auth/pagination.service';
import { EmpPwdResetComponent } from './emp-pwd-reset/emp-pwd-reset.component';
import { Title } from '@angular/platform-browser';
import { EmpAddComponent } from './emp-add/emp-add.component';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatCard } from '@angular/material/card';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { PaginationComponent } from '../../pagination/pagination.component';
@Component({
    selector: 'app-users',
    templateUrl: './user.component.html',
    styleUrls: ['./user.component.scss'],
    imports: [BreadcrumbHeaderComponent, MatButton, MatIcon, MatCard, MatFormField, MatLabel, MatInput, ReactiveFormsModule, FormsModule, MatTable, MatSort, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow, MatNoDataRow, PaginationComponent]
})
export class UsersComponent implements OnInit {
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', route: '/dashboard' },
    { label: 'Admin' },
    { label: 'Users', active: true },
  ];
  activeUsers = 0;
  totalUsers = 0;
  pageSize = 5;
  viewIcon = false;
  displayedColumns: string[] = [
    'id',
    'name',
    'clientId',
    'email',
    'mobile',
    'username',
    'isActive',
    'action',
    'resetPwd',
  ];

  totalEntries: number;
  message: string;
  currentPage = 1;
  selectedValue = 10;
  lastPage: number;
 hasDecimal(number: number): number {
    return number.toString().includes('.') ? Math.ceil(number) : number;
  }
  EntriesMessage(page: number, limit: number, total: number): void {
    let start = (page - 1) * limit;
    const end = Math.min(start + limit, total);
    if (total == 0) {
      start = 0;
    }
    this.message = `Showing ${start + 1} to ${end} of ${total} entries`;
  }
  dataSource!: MatTableDataSource<Users>;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private _dialog: MatDialog,
    private title: Title,
    private usersService: UsersService,
    private PaginationService: PaginationService
  ) {}
  public userList: any[] = [];
  public sendData: senddatadto = {
    page: 1,
    limit: 10,
  };

  async getUserApi() {
    const data = await this.usersService.getUsers(
      this.sendData,
      this.searchInput.trim()
    );
    this.PaginationService.totalPage = this.hasDecimal(
      data['total'] / this.sendData.limit
    );
    this.totalUsers = data.total;
    this.activeUsers = data.active;
    this.lastPage = this.PaginationService.totalPage;
    this.totalEntries = data['total'];
    this.EntriesMessage(
      this.sendData.page,
      this.sendData.limit,
      this.totalEntries
    );
    this.dataSource = new MatTableDataSource(data['userData']);
  }
  async ngOnInit() {
    this.title.setTitle('All Users');
    const id = localStorage.getItem('decodedId');
    const activeUsers = await this.usersService.checkLoginUser(id);
    if (activeUsers.includes('all')) {
      this.viewIcon = true;
    } else {
      this.displayedColumns = this.displayedColumns.slice(0, -1);
    }
    await this.getUserApi();
  }

  openAddEmpForm() {
    const dialogRef = this._dialog.open(EmpAddComponent);
    dialogRef.afterClosed().subscribe({
      next: (val) => {
        if (val == true) {
          this.ngOnInit();
        }
      },
    });
  }
  searchInput: any = '';
  onUserInput(item: any) {
    if (item.length >= 3) {
      setTimeout(async () => {
        await this.getUserApi();
      }, 2000);
    } else if (item.length == 0) {
      this.ngOnInit();
    }
  }

  async deleteEmployee() {}

  openEditForm(data: any) {
    const dialogRef = this._dialog.open(EmpEditComponent, {
      data,
    });

    dialogRef.afterClosed().subscribe({
      next: (val) => {
        if (val) {
          // this.getAllUserDetails();
          this.ngOnInit();
        }
      },
    });
  }

  openResetForm(data: any) {
    const dialogRef = this._dialog.open(EmpPwdResetComponent, {
      data,
    });

    dialogRef.afterClosed().subscribe({
      next: (val) => {
        if (val) {
          this.ngOnInit();
        }
      },
    });
  }

  async onPageChange(page: number) {
    this.currentPage = page;
    this.sendData.page = page;
    this.sendData.limit = Number(this.selectedValue);
    await this.getUserApi();
  }

  async page() {
    this.sendData.limit = Number(this.selectedValue);
    await this.getUserApi();
  }

  openResetPwd(data) {
    console.log(data.password);
  }
}
export interface senddatadto {
  page: number;
  limit: number;
}
