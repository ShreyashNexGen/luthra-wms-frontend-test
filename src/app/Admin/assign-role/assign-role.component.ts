import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Title } from '@angular/platform-browser';
import { UsersService } from '@core/services/auth/users.service';
import { RoleService } from '@core/services/auth/role.service';
import { PaginationService } from '@core/services/auth/pagination.service';
import { ChangeRoleComponent } from './change-role/change-role.component';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { Subject } from 'rxjs';
import { Router } from '@angular/router';
import { MatCard } from '@angular/material/card';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow } from '@angular/material/table';
import { MatIcon } from '@angular/material/icon';
import { PaginationComponent } from '../../pagination/pagination.component';
import { SlicePipe } from '@angular/common';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';

@Component({
    selector: 'app-assign-role',
    templateUrl: './assign-role.component.html',
    styleUrls: ['./assign-role.component.scss'],
    imports: [MatCard, MatFormField, MatLabel, MatInput, ReactiveFormsModule, FormsModule, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatIcon, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow, PaginationComponent, SlicePipe, BreadcrumbHeaderComponent]
})
export class AssignRoleComponent implements OnInit {
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', route: '/dashboard' },
    { label: 'Admin' },
    { label: 'Assign Role', active: true },
  ];
  public userData: any[] = [];
  public sendingData: object = { userRole: '', role: '' };
  public currentPage = 1;
  public totalEntries: number;
  public lastPage: number;
  public message: string;
  public selectedValue = 10;
  public displayedColumns: string[] = ['S.No.', 'empId', 'Name', 'Action'];
  public dataSource;
  public searchInput = '';
  private searchSubject: Subject<string> = new Subject<string>();

  public sendData: senddatadto = {
    page: 1,
    limit: 10,
  };

  constructor(
    private usersService: UsersService,
    private roleService: RoleService,
    public dialog: MatDialog,
    public title: Title,
    private PaginationService: PaginationService, 
    public router : Router
  ) {}

  ngOnInit() {
    this.title.setTitle('Admin/Assign Role');
    this.getUsersApi();
    this.setupSearch();
  }

  // Calculate entries message for pagination display
  EntriesMessage(page: number, limit: number, total: number): void {
    let start = (page - 1) * limit;
    const end = Math.min(start + limit, total);
    if (total === 0) {
      start = 0;
    }
    this.message = `Showing ${start + 1} to ${end} of ${total} entries`;
  }

  // Check if the number has a decimal, and return the ceiling if so
  hasDecimal(number: number): number {
    return number.toString().includes('.') ? Math.ceil(number) : number;
  }

  public empFun() {
    for (let i = 0; i < this.userData.length; i++) {
      const { id } = this.userData[i];
      this.userData[i]['empId'] = 'Emp' + String(id).padStart(4, '0');
    }
  }

  // API call to fetch users
  public getUsersApi() {
    // Add loading spinner or some feedback to user while fetching data
    this.usersService
      .getUsers(this.sendData, this.searchInput.trim())
      .then((details) => {
        this.PaginationService.totalPage = this.hasDecimal(
          details['total'] / this.sendData.limit
        );
        this.lastPage = this.PaginationService.totalPage;
        this.totalEntries = details['total'];
        this.EntriesMessage(
          this.sendData.page,
          this.sendData.limit,
          this.totalEntries
        );
        this.userData = details['userData'];
        this.empFun();
      });
  }

  // Setup search with debounce
  private setupSearch() {
    this.searchSubject
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((searchTerm) => {
          return this.usersService.getUsers(this.sendData, searchTerm);
        })
      )
      .subscribe({
        next: (details) => {
          this.PaginationService.totalPage = this.hasDecimal(
            details['total'] / this.sendData.limit
          );
          this.lastPage = this.PaginationService.totalPage;
          this.totalEntries = details['total'];
          this.EntriesMessage(
            this.sendData.page,
            this.sendData.limit,
            this.totalEntries
          );
          this.userData = details['userData'];
          this.empFun();
        },
      });
  }

  // Handle input for user search
  public onUserInput(val: string) {
    this.searchSubject.next(val);
  }

  // Open the Change Role dialog
  public openDialog(id: number): void {
    this.router.navigate([`admin/changeRole/${id}`]);
    // this.usersService.getUserById(id).subscribe({
    //   next: (userDetails) => {
    //     this.sendingData['userRole'] = userDetails;
    //     this.roleService.getRole().subscribe({
    //       next: (roles) => {
    //         this.sendingData['role'] = roles;
    //         const dialogRef = this.dialog.open(ChangeRoleComponent, {
    //           data: this.sendingData,
    //         });

    //         dialogRef.afterClosed().subscribe();
    //       },
    //     });
    //   },
    // });
  }

  // Handle page change in pagination
  public async onPageChange(page: number) {
    this.currentPage = page;
    this.sendData.page = page;
    this.sendData.limit = Number(this.selectedValue);
    this.getUsersApi();
  }

  // Handle change in page size (limit)
  public async page() {
    this.sendData.limit = Number(this.selectedValue);
    this.getUsersApi();
  }
}

// Interface for send data
export interface senddatadto {
  page: number;
  limit: number;
}
