import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  FormArray,
  Validators,
  FormControl,
} from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

import { debounceTime, distinctUntilChanged, of, switchMap, catchError } from 'rxjs';
import { Title } from '@angular/platform-browser';
import { AuthService } from '@core/services/auth/auth.service';
import { BarcodeService, MaterialOption } from '@core/services/auth/barcode.service';

@Component({
  selector: 'app-barcode-add',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatAutocompleteModule,
    MatSnackBarModule,
  ],
  templateUrl: './barcode-add.component.html',
  styleUrls: ['./barcode-add.component.scss'],
})
export class BarcodeAddComponent implements OnInit {
  form: FormGroup;
  currentUserId: number | null = null;
  currentUserName = '';
  loading = false;

  materialOptionsMap: { [index: number]: MaterialOption[] } = {};
  isSearchingMap: { [index: number]: boolean } = {};

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private title: Title,
    private snackBar: MatSnackBar,
    private authService: AuthService,
    private barcodeService: BarcodeService,
  ) {
    this.form = this.fb.group({
      breakdown: this.fb.array([]),
    });
  }

  ngOnInit(): void {
     this.title.setTitle('Add Barcode');
    const id = localStorage.getItem('decodedId');
    this.currentUserId = id ? +id : null;

    if (this.authService.wholeUserData) {
      this.currentUserName =
        this.authService.wholeUserData.name ||
        this.authService.wholeUserData.username ||
        '';
    }

    this.addBreakdownRow();
  }

  get breakdownArray(): FormArray {
    return this.form.get('breakdown') as FormArray;
  }

  get totalQuantity(): number {
    return this.breakdownArray.controls.reduce((sum, ctrl) => {
      const qty = Number(ctrl.get('quantity')?.value || 0);
      return sum + qty;
    }, 0);
  }

  private createBreakdownGroup(prefill?: any): FormGroup {
    return this.fb.group({
      materialSearch: [prefill?.materialSearch ?? ''],
      matId: [prefill?.matId ?? null, Validators.required],
      quantity: [prefill?.quantity ?? null, [Validators.required, Validators.min(0.01)]],
      shortDesc: [prefill?.shortDesc ?? ''],
      matType: [prefill?.matType ?? ''],
    });
  }

  addBreakdownRow(): void {
    const index = this.breakdownArray.length;
    const group = this.createBreakdownGroup();
    this.breakdownArray.push(group);
    this.materialOptionsMap[index] = [];
    this.isSearchingMap[index] = false;
    this.setupMaterialSearch(index);
  }

  removeBreakdownRow(index: number): void {
    const snapshot = this.breakdownArray.controls.map((ctrl) => ctrl.getRawValue());
    snapshot.splice(index, 1);

    this.breakdownArray.clear();
    this.materialOptionsMap = {};
    this.isSearchingMap = {};

    snapshot.forEach((row, i) => {
      const group = this.createBreakdownGroup(row);
      this.breakdownArray.push(group);
      this.materialOptionsMap[i] = [];
      this.isSearchingMap[i] = false;
      this.setupMaterialSearch(i);
    });

    if (this.breakdownArray.length === 0) {
      this.addBreakdownRow();
    }
  }

setupMaterialSearch(index: number): void {
  const group = this.breakdownArray.at(index) as FormGroup;
  const control = group.get('materialSearch') as FormControl;

  control.valueChanges.pipe(
    debounceTime(600),
    distinctUntilChanged(),
    switchMap((value: string) => {

      const search = (value || '').trim();

      if (!search) {
        this.materialOptionsMap[index] = [];
        return of([]);
      }

      this.isSearchingMap[index] = true;

      return this.barcodeService.searchMaterialOptions(search).pipe(
        catchError(() => of([]))
      );
    })
  ).subscribe((res) => {
    this.materialOptionsMap[index] = res || [];
    this.isSearchingMap[index] = false;
  });
}

  private formatMaterialLabel(matId: any, shortDesc: string): string {
    const desc = (shortDesc || '').trim();
    return desc ? `${matId} · ${desc}` : `${matId}`;
  }

  selectMaterial(option: MaterialOption, index: number): void {
    const group = this.breakdownArray.at(index) as FormGroup;
    group.patchValue({
      materialSearch: this.formatMaterialLabel(option.matId, option.shortDesc),
      matId: option.matId,
      shortDesc: option.shortDesc,
      matType: option.matType,
    });
    this.materialOptionsMap[index] = [];
  }

  clearSelectedMaterial(index: number): void {
    const group = this.breakdownArray.at(index) as FormGroup;
    group.patchValue({
      materialSearch: '',
      matId: null,
      shortDesc: '',
      matType: '',
    });
    this.materialOptionsMap[index] = [];
  }

  get canSave(): boolean {
    if (this.currentUserId === null) return false;

     return this.breakdownArray.controls.length > 0 &&
    this.breakdownArray.controls.every(ctrl => {
      return ctrl.get('matId')?.value && ctrl.get('quantity')?.value;
    });
  }

  onSave(): void {
    if (this.currentUserId === null || !this.canSave || this.loading) return;

    const rawRows = this.breakdownArray.getRawValue() || [];

    const breakdown = rawRows
      .filter((row: any) => row.matId && row.quantity)
      .map((row: any) => ({
        matId: Number(row.matId),
        quantity: Number(row.quantity),
      }));

    const payload = {
      createdBy: this.currentUserId,
      ...(breakdown.length ? { breakdown } : {}),
    };

    this.loading = true;

    this.barcodeService.addBarcode(payload).subscribe({
      next: () => {
        this.loading = false;
        this.snackBar.open('Barcode created successfully', 'Close', {
          duration: 3000,
        });
        this.router.navigate(['/orders/barcode']);
      },
      error: (err) => {
        this.loading = false;
        const message =
          err?.error?.message?.[0] ||
          err?.error?.message ||
          'Failed to create barcode';
        this.snackBar.open(message, 'Close', {
          duration: 3500,
        });
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/orders/barcode']);
  }
  
}