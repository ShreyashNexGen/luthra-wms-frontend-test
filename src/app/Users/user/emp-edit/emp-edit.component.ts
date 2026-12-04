import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogClose } from '@angular/material/dialog';
import { CoreService } from '@core/core.service';
import { UsersService } from '@core/services/auth/users.service';
import { SnackMessageService } from '@core/services/notifcation';
import { MatFormField, MatLabel, MatError } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/autocomplete';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';

@Component({
    selector: 'app-emp-edit',
    templateUrl: './emp-edit.component.html',
    styleUrls: ['./emp-edit.component.scss'],
    imports: [ReactiveFormsModule, MatFormField, MatLabel, MatInput, MatError, MatSelect, MatOption, MatButton, MatDialogClose, MatIcon]
})
export class EmpEditComponent implements OnInit {
  updteUserForm: FormGroup;
  disabled = true;
  is_Active: boolean[] = [false, true];
  constructor(
    private _fb: FormBuilder,
    public snackBar: SnackMessageService,
    private usersService: UsersService,
    private _coreService: CoreService,
    private _dialogRef: MatDialogRef<EmpEditComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.updteUserForm = this._fb.group({
      username: [''],
      name: ['', Validators.compose([Validators.required])],
      email: ['', Validators.compose([Validators.required])],
      password: [''],
      mobile: ['', [Validators.required, this.phoneValidator]],

      isActive: [''],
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

  ngOnInit() {
    this.updteUserForm.patchValue(this.data);
  }

  onFormSubmit() {
    if (this.updteUserForm.valid) {
      this.usersService.updateUser(this.data.id, this.updteUserForm.value);
      this._dialogRef.close(true);
    }

    if (this.updteUserForm.valid) {
      this.usersService
        .updateUser(this.data.id, this.updteUserForm.value)
        .then(() => {
          this._dialogRef.close(true);
        })
        .catch((errorMessage) => {
          console.error('Error Updating employee:', errorMessage);
          this._coreService.openSnackBar(errorMessage);
        });
    }
  }
}
