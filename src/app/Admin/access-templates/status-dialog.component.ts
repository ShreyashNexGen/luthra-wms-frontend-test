import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { PdfTemplatesService } from 'src/app/utilities/pdf-templates.service';
import { MatButton } from '@angular/material/button';
import { TitleCasePipe } from '@angular/common';

@Component({
    selector: 'app-status-dialog',
    template: `
    <div class="dialog-container">
      <h2 class="dialog-title">
        Change Status of {{ data?.type | titlecase }}
      </h2>
      <h5>Do you want to set this status to:</h5>
      <div class="dialog-actions">
        <button
          mat-raised-button
          class="dialog-button active"
          (click)="updateStatus(true)"
        >
          Active
        </button>
        <button
          mat-raised-button
          class="dialog-button inactive"
          (click)="updateStatus(false)"
        >
          Not Active
        </button>
      </div>
    </div>
  `,
    styles: [
        `
      * {
        font-size: 10px;
      }
      .dialog-actions {
        display: flex;
        gap: 10px;
        justify-content: center;
      }
      .dialog-container {
        padding: 1rem;
        text-align: center;
      }

      .dialog-button.active {
        color: #008000; /* Green */
        background-color: #e6f4ea; /* Light green */
      }
      .dialog-button.inactive {
        color: #d32f2f; /* Red */
        background-color: #fdecea; /* Light red */
      }
    `,
    ],
    imports: [MatButton, TitleCasePipe]
})
export class StatusDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<StatusDialogComponent>,
    private pdfTemplatesService: PdfTemplatesService,
    private snackBar: MatSnackBar, // ✅ Added for notifications
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {}

  updateStatus(newStatus: boolean) {
    const payload = { status: newStatus };
    this.pdfTemplatesService.updateStatus(this.data.id, payload).subscribe({
      next: () => {
        this.showSnackBar(`Status updated successfully!`);
        this.dialogRef.close(newStatus); // ✅ Close dialog only on success
      },
      error: (error) => {
        this.showSnackBar(`Error updating status: ${error.message}`);
      },
    });
  }

  showSnackBar(message: string) {
    this.snackBar.open(message, 'Close', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'top',
    });
  }
}
