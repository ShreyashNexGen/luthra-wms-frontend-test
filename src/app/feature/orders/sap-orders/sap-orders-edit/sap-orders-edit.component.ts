import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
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
  selector: 'app-sap-orders-edit',
  standalone: true,
  templateUrl: './sap-orders-edit.component.html',
  styleUrls: ['./sap-orders-edit.component.scss'],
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
export class SapOrdersEditComponent {
  formData: any;

  constructor(
    private dialogRef: MatDialogRef<SapOrdersEditComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.formData = { ...data };
  }

  onCancel() {
    this.dialogRef.close();
  }

  save() {
    this.dialogRef.close(this.formData);

  }
}