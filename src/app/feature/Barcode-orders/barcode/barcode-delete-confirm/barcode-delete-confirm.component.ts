// barcode-delete-confirm.component.ts
import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-barcode-delete-confirm',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div class="delete-dialog">
      <div class="dialog-header">
        <mat-icon class="warn-icon">warning</mat-icon>
        <span class="header-title">Delete Barcode</span>
      </div>
      <mat-dialog-content class="dialog-content">
        <p class="confirm-msg">
          Are you sure you want to delete
         <strong>{{ data.barcodeName || ('#' + data.id) }}</strong>?
        </p>
        <p class="warn-msg">
          <mat-icon>info</mat-icon>
          This will also delete all associated material breakdown entries.
          This action cannot be undone.
        </p>
      </mat-dialog-content>
      <mat-dialog-actions class="dialog-actions">
        <button mat-stroked-button mat-dialog-close class="btn-cancel">Cancel</button>
        <button mat-raised-button class="btn-delete" (click)="confirm()">
          <mat-icon>delete</mat-icon> Delete
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .delete-dialog { width: 380px; }
    .dialog-header {
      display: flex; align-items: center; gap: 8px;
      padding: 10px 16px 9px; border-bottom: 1px solid #e8ecf0;
    }
    .warn-icon { color: #e53935; font-size: 18px; width: 18px; height: 18px; }
    .header-title { font-size: 13px; font-weight: 700; color: #1a1a2e; }
    .dialog-content { padding: 14px 16px 6px !important; }
    .confirm-msg { font-size: 12px; color: #333; margin: 0 0 10px; }
    .warn-msg {
      display: flex; align-items: flex-start; gap: 6px;
      background: #fff3e0; border: 1px solid #ffcc80; border-radius: 4px;
      padding: 8px 10px; font-size: 11px; color: #e65100; margin: 0;
      mat-icon { font-size: 14px; width: 14px; height: 14px; flex-shrink: 0; margin-top: 1px; }
    }
    .dialog-actions {
      display: flex; justify-content: flex-end; gap: 8px;
      padding: 8px 16px 12px !important; border-top: 1px solid #e8ecf0;
    }
    .btn-cancel { font-size: 11px; font-weight: 600; height: 30px; padding: 0 14px; border-radius: 4px; }
    .btn-delete {
      background-color: #e53935 !important; color: #fff !important;
      font-size: 11px; font-weight: 600; height: 30px; padding: 0 14px; border-radius: 4px;
      mat-icon { font-size: 14px; width: 14px; height: 14px; margin-right: 3px; }
    }
  `],
})
export class BarcodeDeleteConfirmComponent {
  constructor(
    private dialogRef: MatDialogRef<BarcodeDeleteConfirmComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { barcodeName: string; id: number },
  ) {}
  confirm(): void { this.dialogRef.close(true); }
}