import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { AuthService } from '@core/services/auth/auth.service';
import { FormValidationService } from '@core/services/form';
import { MatIcon } from '@angular/material/icon';
import { MatFormField, MatLabel, MatPrefix, MatError, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatIconButton, MatButton } from '@angular/material/button';
import { Route, Router } from '@angular/router';

@Component({
    selector: 'app-login',
    templateUrl: './login.component.html',
    styleUrls: ['./login.component.scss'],
    imports: [MatIcon, ReactiveFormsModule, MatFormField, MatLabel, MatInput, MatPrefix, MatError, MatIconButton, MatSuffix, MatButton]
})
export class LoginComponent implements OnInit {
  showPassword = false;
  passwordLength = 0; // Track password length

  loginForm: FormGroup = this.formBuilder.group({
    email: ['', Validators.compose([Validators.required])],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private formValidationService: FormValidationService,
    private title: Title,
    private router: Router
  ) {
    const token = localStorage.getItem('token');

    if (token) {
      localStorage.removeItem('token');
    }
  }

  ngOnInit() {
    this.title.setTitle('ERP Login');
    localStorage.removeItem('token');

    this.loginForm.get('password')?.valueChanges.subscribe((value) => {
      this.passwordLength = value.length;
    });
  }

  fieldHasError(fieldName: string): boolean {
    return this.formValidationService.fieldHasError(fieldName, this.loginForm);
  }

  getErrorMessage(fieldName: string): string {
    return this.formValidationService.getErrorMessage(
      fieldName,
      this.loginForm
    );
  }
  onForgotPassword() {
    alert('Contact Adminitrator');
  }
  public loginValue: any;
  errorMessage: string | null = '';
  onLoginSubmit() {
    if (this.loginForm.valid) {
      this.authService
        .login(this.loginForm.value)
        .then((response:any) => {
          if (!response || !response.success) {
            this.errorMessage =
              response?.message ||
              'Unexpected error: No response received from server.';
            return;
          }
  
          // ✅ Save token and navigate
          localStorage.setItem('token', response.token); // If applicable
  
          // Example: navigate to dashboard
          this.router.navigate(['/dashboard']);
        })
        .catch((error) => {
          console.error('Login failed:', error);
          this.errorMessage =
            typeof error === 'string'
              ? error
              : error?.message || 'An error occurred. Please try again.';
        });
    }
  }  
}
