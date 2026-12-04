import { Component, Inject } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogClose } from '@angular/material/dialog';
import { UsersService } from '@core/services/auth/users.service';
import { FormBuilder, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatIconModule, MatIcon } from '@angular/material/icon';
import { MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatIconButton, MatButton } from '@angular/material/button';

@Component({
    selector: 'app-emp-pwd-reset',
    templateUrl: './emp-pwd-reset.component.html',
    styleUrls: ['./emp-pwd-reset.component.scss'],
    imports: [ReactiveFormsModule, MatFormField, MatLabel, MatInput, MatIconButton, MatSuffix, MatIcon, MatButton, MatDialogClose]
})
export class EmpPwdResetComponent {
  pwdForm: FormGroup;
  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    private _dialogRef: MatDialogRef<EmpPwdResetComponent>,
    private fb: FormBuilder,
    private userService: UsersService,
    private snackBar: MatSnackBar // Inject MatSnackBar
  ) {
    this.pwdForm = this.fb.group({
      password: ['', [Validators.required, Validators.minLength(8)]],
    });
  }
  hidePassword = true;
  togglePasswordVisibility(): void {
    this.hidePassword = !this.hidePassword;
  }

  async submitData() {
    if (this.pwdForm.valid) {
      try {
        await this.userService.updatePWd(this.data.id, this.pwdForm.value);
        this._dialogRef.close();
      } catch (error) {
        if (
          error.status === 400 &&
          error.error &&
          error.error.message &&
          error.error.message[0]
        ) {
          this.snackBar.open(error.error.message[0], 'Close', {
            duration: 2000,
            horizontalPosition: 'center',
            verticalPosition: 'top',
          });
        } else {
          console.error(error);
          this.snackBar.open(
            'An unexpected error occurred. Please try again later.',
            'Close',
            {
              duration: 2000,
              horizontalPosition: 'center',
              verticalPosition: 'top',
            }
          );
          this.snackBar.open(error.error.message[0], 'Close', {
            duration: 2000,
            horizontalPosition: 'center',
            verticalPosition: 'top',
          });
        }
      }
    } else {
      this.snackBar.open('Please enter a valid password.', 'Close', {
        duration: 2000,
        horizontalPosition: 'center',
        verticalPosition: 'top',
      });
    }
  }
}
