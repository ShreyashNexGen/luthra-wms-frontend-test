import { RoleService } from './../../core/services/auth/role.service';
import { Component, OnInit } from '@angular/core';
import { AddRoleComponent } from './add-role/add-role.component';
import { MatDialog } from '@angular/material/dialog';
import { UpdateRoleComponent } from './update-role/update-role.component';
import { DeleteRoleComponent } from './delete-role/delete-role.component';
import { Title } from '@angular/platform-browser';
import { MatTableDataSource, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow } from '@angular/material/table';
import { Router, RouterLink } from '@angular/router';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';
import { MatButton } from '@angular/material/button';
import { MatCard } from '@angular/material/card';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatSelect } from '@angular/material/select';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { MatOption } from '@angular/material/autocomplete';
import { MatInput } from '@angular/material/input';
import { MatIcon } from '@angular/material/icon';

@Component({
    selector: 'app-role-and-permission',
    templateUrl: './role-and-permission.component.html',
    styleUrls: ['./role-and-permission.component.scss'],
    imports: [BreadcrumbHeaderComponent, MatButton, RouterLink, MatCard, MatFormField, MatLabel, MatSelect, ReactiveFormsModule, FormsModule, MatOption, MatInput, MatTable, MatColumnDef, MatHeaderCellDef, MatHeaderCell, MatCellDef, MatCell, MatIcon, MatHeaderRowDef, MatHeaderRow, MatRowDef, MatRow]
})
export class RoleAndPermissionComponent implements OnInit {
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', route: '/dashboard' },
    { label: 'Admin' },
    { label: 'Roles', active: true },
  ];
  constructor(
    private RoleService: RoleService,
    private title: Title,
    public dialog: MatDialog,
    public router: Router
  ) {}
  public role: any[] = [];
  public avtiveGroup: any[] = [];
  public avtivity: object = { role: '', activityGroup: '' };
  public update: object = { activityGroup: '', updateRole: '' };
  public searchValue = '';
  dataSource = new MatTableDataSource<any>([]);
  public typeValue = '';
  typeOptions: string[] = ['Create', 'Read', 'Update', 'Delete', 'Manage'];

  displayedColumns: string[] = [
    'No',
    'Role name',
    'Type',
    'isActive',
    'action',
    'delete',
  ];
  ngOnInit() {
    this.title.setTitle('Admin/Role and Permission');
    this.RoleService.getRole().subscribe({
      next: (val) => {
        this.role = val;
        this.dataSource.data = this.role;
      },
    });
  }
  openDialog() {
    this.RoleService.getActivityGroup().subscribe({
      next: (val) => {
        this.avtiveGroup = val;
        this.avtivity['role'] = this.role;
        this.avtivity['activityGroup'] = this.avtiveGroup;
        // popup
        const dialogRef = this.dialog.open(AddRoleComponent, {
          data: this.avtivity,
        });
        // popup end
      },
    });
  }

  //#region Update Role
  updateRole(id) {
    this.router.navigate([`/admin/updateRole/${id}`]);
    this.RoleService.getRoleById(id).subscribe({
      next: (val1) => {
        this.RoleService.getActivityGroup().subscribe({
          next: (val2) => {
            this.avtiveGroup = val2;
            this.update['activityGroup'] = this.avtiveGroup;
            this.update['updateRole'] = val1;
          },
        });
      },
    });
  }

  deleteRole(id) {
    const dialogRef = this.dialog.open(DeleteRoleComponent, {
      data: { id: id },
    });

    dialogRef.afterClosed().subscribe((result) => {
      this.ngOnInit();
    });
  }
  applyFilter() {
    this.typeValue = '';
    this.dataSource.filter = this.searchValue.trim().toLowerCase();
  }
  applyTypeFilter() {
    this.searchValue = '';
    this.dataSource.filter = this.typeValue.trim().toLowerCase();
  }
  resetFilters() {
    this.typeValue = '';
    this.searchValue = '';
    this.dataSource.filter = '';
  }
}
