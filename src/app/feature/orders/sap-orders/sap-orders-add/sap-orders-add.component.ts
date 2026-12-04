import { Component } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
@Component({
  selector: 'app-sap-orders-add',
  standalone: true,
  templateUrl: './sap-orders-add.component.html',
  styleUrls: ['./sap-orders-add.component.scss'],
  imports: [
    CommonModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatDatepickerModule,
    MatNativeDateModule,
  ]
})
export class SapOrdersAddComponent {
  formData: any = {
    company: '',
    plant: '',
    warehouse: '',
    mfrName: '',
    partNo: '',
    description: '',
    itemType: '',
    baseUOM: '',
    createdBy: '',
    createdOn: ''
  };

  constructor(private dialogRef: MatDialogRef<SapOrdersAddComponent>) {}

  onCancel() {
    this.dialogRef.close();
  }

  add() {
    this.dialogRef.close({ type: 'add', data: this.formData });
  }
}
