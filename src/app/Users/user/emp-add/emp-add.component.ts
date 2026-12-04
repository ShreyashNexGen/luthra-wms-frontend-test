import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MatDialogClose } from '@angular/material/dialog';
import { Validators } from '@angular/forms';
import { FormValidationService } from '@core/services/form';
import { UsersService } from '@core/services/auth/users.service';
import { CoreService } from '@core/core.service';
import { MatFormField, MatLabel, MatError, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatIconButton, MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
@Component({
    selector: 'app-emp-add',
    templateUrl: './emp-add.component.html',
    styleUrls: ['./emp-add.component.scss'],
    imports: [ReactiveFormsModule, MatFormField, MatLabel, MatInput, MatError, MatIconButton, MatSuffix, MatIcon, MatButton, MatDialogClose]
})
export class EmpAddComponent {
  adduserForm: FormGroup;
  showPassword = true;
  constructor(
    private _fb: FormBuilder,
    private _dialogRef: MatDialogRef<EmpAddComponent>,
    private usersService: UsersService,
    private formValidationService: FormValidationService,
    private _coreService: CoreService
  ) {
    this.adduserForm = this._fb.group({
      email: ['', [Validators.required, Validators.email]],
      username: ['', Validators.compose([Validators.required])],
      name: ['', Validators.compose([Validators.required])],
      mobile: ['', [Validators.required, this.phoneValidator]],
      password: [
        '',
        Validators.compose([Validators.required, Validators.minLength(8)]),
      ],
    });
  }
  phoneValidator(control) {
    const mobileValue = control.value;
    if (!mobileValue) {
      return null; // Handle empty value
    }
    const isValid = /^[6-9]\d{9}$/.test(mobileValue);
    return isValid ? null : { invalidPinCode: true };
  }

  fieldHasError(fieldName: string): boolean {
    return this.formValidationService.fieldHasError(
      fieldName,
      this.adduserForm
    );
  }
  // FIELD ERROR MESSAGE
  getErrorMessage(fieldName: string): string {
    return this.formValidationService.getErrorMessage(
      fieldName,
      this.adduserForm
    );
  }
  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onAddUserSubmit() {
    if (this.adduserForm.valid) {
      this.usersService
        .addUser(this.adduserForm.value)
        .then(() => {
          this._dialogRef.close(true);
        })
        .catch((errorMessage) => {
          console.error('Error adding employee:', errorMessage);
          this._coreService.openSnackBar(errorMessage);
        });
    }
  }
}
