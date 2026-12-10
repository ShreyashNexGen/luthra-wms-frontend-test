import { Component, ChangeDetectorRef } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RoleService } from '@core/services/auth/role.service';
import { UsersService } from '@core/services/auth/users.service';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SnackMessageService } from '@core/services/notifcation';
import { MatSlideToggleChange } from '@angular/material/slide-toggle';
import Swal from 'sweetalert2';
import { MatCard } from '@angular/material/card';
import { NgClass } from '@angular/common';
import { MatSelectionList, MatListOption } from '@angular/material/list';
import { MatButton } from '@angular/material/button';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';

@Component({
    selector: 'app-change-role',
    templateUrl: './change-role.component.html',
    styleUrls: ['./change-role.component.scss'],
    imports: [BreadcrumbHeaderComponent, MatCard, NgClass, MatSelectionList, MatListOption, MatButton]
})
export class ChangeRoleComponent {
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', route: '/dashboard' },
    { label: 'Admin' },
    { label: 'Assign Role', route: '/admin/assignRole' },
    { label: 'Change Role', active: true },
  ];
  public data: changeRoleData;
  constructor(
    private roleService: RoleService,
    private title: Title,
    private usersService: UsersService,
    private route: ActivatedRoute,
    public snackBar: SnackMessageService,
    public router: Router,
    public cdr: ChangeDetectorRef
  ) {}

  public setName: setNameData = { name: '', empId: '' };
  public userId: number;
  public temp = '';
  public noRole: any[] = [];
  public yesRole: any[] = [];
  public sendingData: object = { userRole: '', role: '' };
  public id: any;
  public allPermissionData: any;
  public types: string[] = ['All', 'Create', 'Read', 'Update', 'Delete', 'Manage'];
  public employeeData: any;
  public roles: any;
  public Manage: number = 0;
  public Create: number = 0;
  public Read: number = 0;
  public Update: number = 0;
  public Delete: number = 0;
  public currentAtciveType: string = 'All';
  public currentActiveRole: string = '';
  public currentShowData: any = [];
  public currentToggleStatus = false;
  public currentIndex: number | null = null;
  public selectedRolesArray: any = [];
public segregatedData: {
  [key: string]: SegregatedRole[];
} = {
    Create: [],
    Read: [],
    Update: [],
    Delete: [],
    Manage: [],
  };
  public activeActivityGroupList: string[] = [];
  structuredActivityGrp: { [key: string]: string | string[] }[] = [];

  public setNameAndId() {
    this.setName['name'] = this.data.userRole.name;
    this.userId = this.data.userRole.id;
    this.setName['empId'] = 'Emp' + String(this.userId).padStart(4, '0');
  }

  ngOnInit() {
    this.id = this.route.snapshot.paramMap.get('id');
    this.title.setTitle('Change Role');
    this.roleService.getActivityGroup().subscribe({
      next: (val) => {
        this.allPermissionData = val;
        this.usersService.getUserById(this.id).subscribe({
          next: (data) => {
            this.employeeData = data;
            this.employeeData.roles.forEach((data: any) => {
              this.selectedRolesArray.push(data.role);
            });
            this.roleService.getRole().subscribe({
              next: (roles) => {
                this.sendingData['role'] = roles;
                this.roles = roles;
                roles.forEach((data) => {
                  this[`${data.type}`]++;
                  this.segregatedData[`${data.type}`].push({
                    name: data.name,
                    permissions: data.permissions,
                    selected: false,
                  });
                });

                const activityGroupMap = new Map<
                  string,
                  { grpName: string; roles: string[] }
                >();

                data.roles.forEach((roleObj) => {
                  const roleName = roleObj.role;
                  const roleData = roles.find((r) => r.name === roleName);

                  if (!roleData) return;

                  roleData.permissions.forEach((permission) => {
                    val.forEach((activityGroup) => {
                      const matchingActivity = activityGroup.activity.find(
                        (activity) =>
                          activity.displayName === permission.displayName
                      );

                      if (matchingActivity) {
                        if (!activityGroupMap.has(activityGroup.name)) {
                          activityGroupMap.set(activityGroup.name, {
                            grpName: activityGroup.name,
                            roles: [roleName],
                          });
                        } else {
                          const existingGroup = activityGroupMap.get(
                            activityGroup.name
                          );
                          if (
                            existingGroup &&
                            !existingGroup.roles.includes(roleName)
                          ) {
                            existingGroup.roles.push(roleName);
                          }
                        }
                      }
                    });
                  });
                });
                this.structuredActivityGrp = Array.from(
                  activityGroupMap.values()
                );
              },
              error: (err: any) => {
        this.snackBar.show({
                  message:
                    'An error occured while fetching the roles, please try again...',
                });
              },
            });
          },
          error: (err) => {
            this.snackBar.show({
              message:
                'An error occured while fetching employee details, please try again.',
            });
          },
        });
      },
      error: (err: any) => {
        this.snackBar.show({
          message: 'An error while fetching the activity group...',
        });
      },
    });
  }

  getFormattedId(id: number): string {
    return String(id).padStart(3, '0');
  }

  isHighlighted(roleName: string): boolean {
    let flag = 0;
    this.structuredActivityGrp.forEach((data) => {
      if (data['grpName'] == roleName) {
        flag = 1;
      }
    });
    return flag == 1 ? true : false;
  }

  onNoClick(): void {}
  public boxLeft(i, payload) {
    var id = this.noRole.findIndex((items) => {
      return items.role == payload;
    });
    this.noRole.splice(id, 1);
    this.yesRole.push({ role: payload });
  }
  public boxRight(i, payload) {
    var id = this.yesRole.findIndex((items) => {
      return items.role == payload;
    });
    this.yesRole.splice(id, 1);
    this.noRole.push({ role: payload });
  }
  public sendPaylaod: sendPaylaodData = { name: [] };

  //#region UpdateRole
  public updateRole() {
    if (this.selectedRolesArray.length == 0) {
      this.snackBar.show({
        message: 'You have not selected any of the roles.',
      });
    } else {
      let dataToSend: any = { name: [] };
      this.selectedRolesArray.forEach((data) => {
        dataToSend.name.push({ role: data });
      });

      this.roleService.updateUserRole(this.id, dataToSend).subscribe({
        next: (val) => {
          Swal.fire({
            title: 'Updated!',
            text: 'Role has been updated successfully!',
            icon: 'success',
          });
          this.router.navigate(['/admin/assignRole']);
        },
        error: (err) => {
          this.snackBar.show({
            message:
              'An error occured while updating the role, please try again...',
          });
        },
      });
    }
  }

  handleSelectClass(clickedRole: string, index: number) {
    this.currentIndex = index;
    this.currentActiveRole = clickedRole;
    this.currentShowData = this.roles[index].permissions;
    // this.currentAtciveType = this.roles[index].type;
    this.currentToggleStatus = this.employeeData.roles.some(
      (perm) => perm.role === clickedRole
    );

    this.roleToShowOnClick = [];
    this.structuredActivityGrp.forEach((data) => {
      if (data['grpName'] === clickedRole) {
        this.roleToShowOnClick = data['roles'];
      }
    });
  }

  handleClickType(type: string) {
    this.currentAtciveType = type;
    this.cdr.detectChanges();
  }

  handleTogglePermission(e: MatSlideToggleChange) {
    if (e.checked == false) {
      this.selectedRolesArray = this.selectedRolesArray.filter((role) => {
        return role != this.currentActiveRole;
      });
      this.employeeData.roles = this.employeeData.roles.filter((data) => {
        return data.role != this.currentActiveRole;
      });
    }
    if (e.checked == true) {
      this.selectedRolesArray.push(this.currentActiveRole);
      this.employeeData.roles.push();
    }
  }

  handleSelectionStatus(data: any): boolean {
    return this.selectedRolesArray.includes(data);
  }

  handleSelect(data: any, event: any) {
    let selected = this.selectedRolesArray.includes(data);
    if (selected == false) {
      this.selectedRolesArray.push(data);
    } else {
      this.selectedRolesArray = this.selectedRolesArray.filter(
        (role: any) => role != data
      );
      this.structuredActivityGrp = this.structuredActivityGrp
        .map((grp) => ({
          ...grp, //@ts-ignore
          roles: grp['roles'].filter((role) => role !== data),
        }))
        .filter((grp) => grp.roles.length > 0);
    }
    this.handleSelectionStatus(data);
    this.cdr.detectChanges();
  }

  roleToShowOnClick: any = [];

  handleHideOrNot(roleName: any): boolean {
    let returnValue = false;
    this.structuredActivityGrp.forEach((data) => {
      if (data['roles'].includes(roleName)) {
        returnValue = true;
      }
    });
    this.cdr.detectChanges();
    return returnValue;
  }
}

// ---------------------------------------------interface----------------------------------------
export interface changeRoleData {
  role: role[];
  userRole: userRole;
}

export interface userRole {
  id: number;
  name: string;
  roles: roles[];
}
export interface roles {
  role: string;
}
export interface role {
  name: string;
}

export interface setNameData {
  name: string;
  empId: string;
}

export interface sendPaylaodData {
  name: roles[];
}
export interface SegregatedRole {
  name: string;
  permissions: any[];
  selected: boolean;
}