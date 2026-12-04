import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-material-delete-confirm',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './material-delete-confirm.component.html',
  styleUrls: ['./material-delete-confirm.component.scss'],
})
export class MaterialDeleteConfirmComponent {
  constructor(
    @Inject(MAT_DIALOG_DATA)
    public data: { matId: number; shortDesc: string }
  ) {}
}