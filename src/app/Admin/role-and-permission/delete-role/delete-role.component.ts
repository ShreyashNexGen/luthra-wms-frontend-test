import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { RoleService } from '@core/services/auth/role.service';

@Component({
    selector: 'app-delete-role',
    templateUrl: './delete-role.component.html',
    styleUrls: ['./delete-role.component.scss'],
    standalone: false
})
export class DeleteRoleComponent {
  constructor(
    public dialogRef: MatDialogRef<DeleteRoleComponent>,
    @Inject(MAT_DIALOG_DATA) public data: DialogData,
    private RoleService:RoleService
  ) {}

delete(){  this.RoleService.deleteRole(this.data.id).subscribe({
  next: (val) => {
    return this.dialogRef.close("Role deleted");
  }
})}


  onNoClick(): void {
    this.dialogRef.close();
  }
}
// INTEFACE

export interface DialogData{id:number}