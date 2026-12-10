import { Component, ViewChild, ChangeDetectorRef, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatSelectionList, MatListOption } from '@angular/material/list';
import { RoleService } from '@core/services/auth/role.service';
import { SnackMessageService } from '@core/services/notifcation';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { count } from 'rxjs';
import { MatCard } from '@angular/material/card';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/autocomplete';
import { MatInput } from '@angular/material/input';
import { NgClass } from '@angular/common';
import { MatButton } from '@angular/material/button';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';
@Component({
    selector: 'app-update-role',
    templateUrl: './update-role.component.html',
    styleUrls: ['./update-role.component.scss'],
    imports: [BreadcrumbHeaderComponent, MatCard, ReactiveFormsModule, MatFormField, MatLabel, MatSelect, MatOption, MatInput, NgClass, MatSelectionList, MatListOption, MatButton]
})
export class UpdateRoleComponent implements OnInit {
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', route: '/dashboard' },
    { label: 'Admin' },
    { label: 'Roles', route: '/admin/roles' },
    { label: 'Update Role', active: true },
  ];
  //#region Constructor
  constructor(
    private RoleService: RoleService,
    private fb: FormBuilder,
    public snackBar: SnackMessageService,
    private router: Router,
    public cdr: ChangeDetectorRef,
    public route: ActivatedRoute
  ) {}

  @ViewChild('list1') list1!: MatSelectionList;
  //#region Variables
  public avtiveGroup: any[] = [];
  public avtivity: object = { role: '', activityGroup: '' };
  public role: any[] = [];
  public cssId = -1;
  public check: any[] = [];
  public mantainArray: any[] = []; // Consists of the all the permissions details in the form of object
  public isFieldDisabled = false;
  public finalData: object = { name: '', type: '', permissions: [] };
  data: any;
  fetchDataCount = 0; // How many times the data have been fetched
  activeTracker: boolean[] = [
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
  ]; //Track the permission class that is active
  myForm: FormGroup; //Form for the type and roleName
  select: string[] = ['Create', 'Read', 'Update', 'Delete', 'Manage']; //Type options in the form
  isAnySelected = false;
  completeData: any = []; //data for the selected type for a particular role class ex - 'Purchase, Admin Management, etc...'
  perviousActive = -1;
  currentSelected = ''; //Current type active being showed
  currentFilteredPerms: string[] = []; //Current filtered permissions
  segregatedData: Record<string, any[]> = {
    create: [],
    read: [],
    update: [],
    delete: [],
    manage: [],
  }; //Segregated data for for various types for a particular active class
  selectedCount = 0; //No of the permissions selected by the user
  rolesSelected: any[] = [];
  touchedTrack: any[] = []; //Tracking the visited permission class
  activeClass = ''; //Permission class that is active
  dataToDisplay: any; // Array of the data to display

  private resetSelection() {
    if (this.list1) {
      this.list1.deselectAll();
    }
  }

  //#region setMainArry
  public setMainArry() {
    for (const i in this.data.activityGroup) {
      for (const j in this.data.activityGroup[i].activity) {
        const { actionName, displayName, serviceName } =
          this.data.activityGroup[i].activity[j];
        this.mantainArray.push({
          action: displayName,
          subject: serviceName,
          actionName: actionName,
          selected: false,
        });
      }
    }
  }
  id: any;
  //#region ngOnInit
  ngOnInit() {
    this.id = this.route.snapshot.paramMap.get('id');
    this.myForm = this.fb.group({
      name: ['', [Validators.required]],
      type: ['', [Validators.required]],
    });
    // Fetch roles
    this.RoleService.getRole().subscribe({
      next: (val) => {
        this.role = val;
        this.fetchDataCount = 1;
      },
      error: (err) => {
        this.fetchDataCount = 1;
      },
    });

    this.RoleService.getActivityGroup().subscribe({
      next: (val) => {
        this.avtiveGroup = val;
        this.avtivity['role'] = this.role;
        this.avtivity['activityGroup'] = this.avtiveGroup;
        this.data = this.avtivity;
        this.setMainArry();
        this.fetchDataCount = 2;

        this.RoleService.getRoleById(this.id).subscribe({
          next: (val1) => {
            this.myForm.patchValue({ type: val1.type, name: val1.name });

            for(let a = 0; a < val.length; a++) { 
                 for(let b = 0; b < val[a].activity.length; b++) { 
                       for(let c = 0; c < val1.permissions.length; c++) { 
                        if(val1.permissions[c].displayName === val[a].activity[b].displayName) { 
                                  this.touchedTrack.push({
                                       count : 1, 
                                       name : val[a].name
                                  });
                                  this.rolesSelected.push(val[a].activity[b]);
                        }
                       }
                 }
            }
            val1.permissions.forEach((val: any) => {
              this.finalData['permissions'].push({
                action: val.action,
                subject: val.subject,
                displayName: val.displayName,
              });
            });
            this.cdr.detectChanges();
          },
        });
      },
      error: (err) => {
        this.fetchDataCount = 2;
      },
    });
  }

  //Gives the selection status for a particular permission
  //#region handleSelectionStatus
  handleSelectionStatus(data: any): boolean {
    let flag = 0;
    this.rolesSelected.forEach((sel) => {
      if (sel.id == data.id) {
        flag = 1;
      }
    });
    if (flag == 1) {
      return true;
    } else {
      return false;
    }
  }

  //For checking and unchecking the permissions run on every selection
  //#region handleSelect
  handleSelect(data: any, event: Event): void {
    if (
      (this.currentSelected == this.myForm.value.type ||
        this.myForm.value.type == 'Manage') &&
      this.myForm.value.type != ''
    ) {
      const selectionStatus = !this.handleSelectionStatus(data);
      if (selectionStatus) {
        this.rolesSelected.push(data);
        let flag = 0;
        let index = -1;
        this.touchedTrack.forEach((data, i) => {
          if (data.name == this.activeClass) {
            flag = 1;
            index = i;
          }
        });
        if (flag == 0) {
          this.touchedTrack.push({ name: this.activeClass, count: 1 });
        } else {
          this.touchedTrack[index].count++;
        }
      } else {
        this.rolesSelected = this.rolesSelected.filter(
          (fil) => fil.id !== data.id
        );
        this.touchedTrack.forEach((touched) => {
          if (touched.name === this.activeClass) {
            touched.count--;
          }
        });
      }
    } else if (this.myForm.value.type == '') {
      this.snackBar.show({
        message: 'Please select a type for adding a permission...',
      });
      event.preventDefault();
      event.stopImmediatePropagation();
    } else {
      this.snackBar.show({
        message: 'You can only select the permission of one type at a time...',
      });
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }

  //Tells whether the selection for a particular permission is allowed
  //#region isSelectionAllowed
  isSelectionAllowed(data: any): boolean {
    if (
      (this.rolesSelected.length > 0 &&
        this.currentSelected !== this.myForm.value.type) ||
      this.myForm.value.type == 'Manage'
    ) {
      return false;
    }
    return true;
  }

  //Gives the color combination for the permission classes (background color and the text color)
  //#region giveMeColor
  giveMeColor(name: string): string {
    let returnString = '';
    this.touchedTrack.forEach((data) => {
      if (data.name == name) {
        if (data.count == 0) {
          returnString = 'visited';
        } else {
          returnString = 'selected';
        }
      }
    });
    return returnString;
  }

  //Gives the filtered data to display for a particular type and the permission class
  //#region filteredData
  filteredData(): void {
    this.dataToDisplay =
      this.segregatedData[this.myForm.value?.type?.toLowerCase()] || [];
    this.cdr.markForCheck();
  }

  //For selecting the active permission class in the permission class table
  //#region SelectActiveGroup
  selectActiveGroup(id: any, activeId: any) {
    if (this.perviousActive != -1) {
      this.activeTracker[this.perviousActive] = false;
    }
    this.currentSelected =
      this.myForm.value.type == '' ? '' : this.myForm.value.type;
    this.completeData = this.data.activityGroup[id].activity;
    this.activeTracker[id] = true;
    this.cssId = id;
    this.resetSelection();
    this.isAnySelected = true;
    this.segregatedData = {
      create: [],
      read: [],
      update: [],
      delete: [],
      manage: [],
    };
    this.currentFilteredPerms = [];
    this.activeClass = this.data.activityGroup[id].name;
    for (const i in this.data.activityGroup[id].activity) {
      const { actionName } = this.data.activityGroup[id].activity[i];
      const validActions = ['create', 'read', 'update', 'delete', 'manage'];
      if (validActions.includes(actionName)) {
        this.segregatedData[actionName].push(
          this.data.activityGroup[id].activity[i]
        );
      }
    }
    this.dataToDisplay =
      this.myForm.value.type == ''
        ? this.completeData
        : this.segregatedData[this.myForm.value.type.toLowerCase()] || [];
    if (this.isFieldDisabled) {
      this.isFieldDisabled = false;
    } else {
      this.isFieldDisabled = true;
    }
    this.perviousActive = id;
    this.cdr.detectChanges();
  }

  //For adding the role to the roles and the permission
  //#region addRole
  addRole() {
    this.finalData['name'] = this.myForm.value.name;
    this.finalData['type'] = this.myForm.value.type;
    for (let a = 0; a < this.rolesSelected.length; a++) {
      const { actionName, displayName, serviceName } = this.rolesSelected[a];
      this.finalData['permissions'].push({
        action: actionName,
        subject: serviceName,
        displayName: displayName,
      });
    }
    this.RoleService.updateRole(this.id,this.finalData).subscribe({
      next: (val) => {
        this.snackBar.show({
          message: 'The role have been updated successfully...',
        });
        this.router.navigate(['/roles']);
      },
      error: (err) => {
        this.snackBar.show({
          message: err.message.message[0],
        });
      },
    });
  }

  // updateRole() {
  //   this.finalData['name'] = this.myForm.value.name;
  //   for (let i in this.mantainArray) {
  //     const { actionName, action, subject, selected } = this.mantainArray[i];
  //     if (selected == true) {
  //       this.finalData['permissions'].push({
  //         action: actionName,
  //         subject: subject,
  //         displayName: action,
  //       });
  //     } else {
  //       continue;
  //     }
  //   }
  //   this.RoleService.updateRole(
  //     this.data.updateRole.id,
  //     this.finalData
  //   ).subscribe({
  //     next: (val) => {
  //       this.snackBar.show({ message: 'Permission Updated successfully...' });
  //     },
  //   });
  // }

  // Run on the change of the type option in the myForm
  //#region handleChange
  handleChange() {
    if (this.isAnySelected == true) {
      this.check = [];
      this.touchedTrack = [];
      this.rolesSelected = [];
      this.currentFilteredPerms = [];
      this.currentSelected = this.myForm.value.type;
      this.dataToDisplay =
        this.segregatedData[this.myForm.value?.type?.toLowerCase()] || [];
      this.cdr.markForCheck();
      for (let a = 0; a < this.completeData.length; a++) {
        if (
          this.completeData[a].actionName ==
          this.myForm.value.type.toLowerCase()
        ) {
          const checkObject = {
            displayName: this.completeData[a].displayName,
            type: this.myForm.value.type,
          };
          this.check.push(checkObject);
        }
      }
      if (this.isFieldDisabled) {
        this.isFieldDisabled = false;
      } else {
        this.isFieldDisabled = true;
      }
    }
  }

  // Run on the channge of the type div in the permission display area
  //#region handleChangeFromDiv
  handleChangeFromDiv(crudOption: string) {
    this.dataToDisplay = [];
    this.currentSelected = crudOption;
    this.dataToDisplay =
      this.segregatedData[this.currentSelected.toLowerCase()] || [];
    this.cdr.markForCheck();
    if (this.isAnySelected == true) {
      this.check = [];
      this.currentFilteredPerms = [];
      for (let a = 0; a < this.completeData.length; a++) {
        if (
          this.completeData[a].actionName ==
          this.myForm.value.type.toLowerCase()
        ) {
          const checkObject = {
            displayName: this.completeData[a].displayName,
            type: this.myForm.value.type,
          };
          this.check.push(checkObject);
        }
      }
      if (this.isFieldDisabled) {
        this.isFieldDisabled = false;
      } else {
        this.isFieldDisabled = true;
      }
    }
  }
}
// ..............................interface.........................
//#region Interface
export interface DialogData {
  role: [
    {
      name: string;
    }
  ];
  activityGroup: activityGroup[];
}

export interface activityGroup {
  id: number;
  name: string;
  activity: activity[];
}

export interface activity {
  actionName: string;
  displayName: string;
  serviceName: string;
}
