import { Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subject, takeUntil } from 'rxjs';
import { trigger, transition, style, animate } from '@angular/animations';
import Swal from 'sweetalert2';

import { PreinboundService } from 'src/app/core/services/auth/preinbound.service';
import { InboundStep } from '../../preinbound.model';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';

interface LocalStagedMaterial {
  preinboundDetailId: number;
  matId:              number;
  batchNo:            string;
  quantity:           number;
  inboundDelivery:    string;
  shortDesc?:         string;
  uom?:               string;
}

interface CommittedPalletItem {
  inboundDetailId: number;
  matId:           number;
  batchNo:         string;
  quantity:        number;
  inboundDelivery: string;
  shortDesc?:      string;
  uom?:            string;
}

@Component({
  selector: 'app-initiate-putaway',
  standalone: true,
  imports: [CommonModule, FormsModule, MatProgressSpinnerModule, MatTooltipModule, BreadcrumbHeaderComponent],
  templateUrl: './initiate-putaway.component.html',
  styleUrls: ['./initiate-putaway.component.scss'],
  animations: [
    trigger('stageFade', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(10px)' }),
        animate('220ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
      transition(':leave', [
        animate('160ms ease-in', style({ opacity: 0, transform: 'translateY(-6px)' })),
      ]),
    ]),
  ],
})
export class InitiatePutawayComponent implements OnDestroy {

  palletCodeInput   = '';
  activePalletId: number | null = null;
  materialScanInput = '';
  remarksInput      = '';
  isScanning        = false;
  isSubmitting      = false;

  scannedRows: LocalStagedMaterial[] = [];
  existingRows: CommittedPalletItem[] = [];

  private destroy$ = new Subject<void>();

  // ─────────────────────────────────────────────────────────────────────
  // Small centralized alert helpers. Toasts are for quiet confirmations
  // (added, updated, pallet switched); compact modal alerts are for
  // anything that stopped the operator's action — QC rejections,
  // validation errors, server errors — so they can't be missed the way
  // a snackbar can, but without the oversized default SweetAlert2 modal.
  // ─────────────────────────────────────────────────────────────────────

  // NestJS's ValidationPipe returns `message` as string[] for DTO
  // validation failures, while our own BadRequestException(...) calls
  // (e.g. the QC-not-cleared check) return a plain string. Handle both so
  // the operator always sees the real backend reason, never a fallback.
  private extractErrorMessage(err: any, fallback: string): string {
    const candidates = [
      err?.error?.message,
      err?.message?.message,
      err?.error,
      err?.message,
    ];
    for (const raw of candidates) {
      if (Array.isArray(raw) && raw.length) return raw.join(' ');
      if (typeof raw === 'string' && raw.trim()) return raw;
    }
    return fallback;
  }

  private toastSuccess(message: string): void {
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: message,
      showConfirmButton: false,
      timer: 2000,
      timerProgressBar: true,
      customClass: { popup: 'swal-compact-toast' },
    });
  }

  private toastInfo(message: string): void {
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'info',
      title: message,
      showConfirmButton: false,
      timer: 2200,
      timerProgressBar: true,
      customClass: { popup: 'swal-compact-toast' },
    });
  }

  private alertError(message: string, title = 'Action Blocked'): void {
    Swal.fire({
      icon: 'error',
      title,
      text: message,
      confirmButtonColor: '#dc2626',
      width: 360,
      customClass: {
        popup: 'swal-compact-modal',
        title: 'swal-compact-title',
        htmlContainer: 'swal-compact-text',
        confirmButton: 'swal-compact-btn',
      },
    });
  }

  private alertWarning(message: string, title = 'Heads up'): void {
    Swal.fire({
      icon: 'warning',
      title,
      text: message,
      confirmButtonColor: '#d97706',
      width: 360,
      customClass: {
        popup: 'swal-compact-modal',
        title: 'swal-compact-title',
        htmlContainer: 'swal-compact-text',
        confirmButton: 'swal-compact-btn',
      },
    });
  }

  private async confirmDialog(text: string, confirmText = 'Yes, proceed'): Promise<boolean> {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Are you sure?',
      text,
      showCancelButton: true,
      confirmButtonText: confirmText,
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#64748b',
      width: 360,
      customClass: {
        popup: 'swal-compact-modal',
        title: 'swal-compact-title',
        htmlContainer: 'swal-compact-text',
        confirmButton: 'swal-compact-btn',
        cancelButton: 'swal-compact-btn',
      },
    });
    return result.isConfirmed;
  }

  constructor(
    public router: Router,
    private svc: PreinboundService,
  ) {}

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onPalletCodeChange(): void {
    this.activePalletId = null;
  }

  onPalletScan(afterResolved?: () => void): void {
    const palletCode = this.palletCodeInput.trim();
    if (!palletCode || this.isScanning) return;

    this.isScanning = true;
    this.svc.processPalletScan({ scanValue: palletCode })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.isScanning = false;
          if (res.type !== 'PALLET_CONTEXT') {
            this.alertWarning('The entered value is not a valid pallet barcode.', 'Invalid Barcode');
            return;
          }
          this.activePalletId = res.palletId;
          this.palletCodeInput = res.palletCode || palletCode;

          this.existingRows = res.existingItems?.map(item => ({
            inboundDetailId: item.inboundDetailId,
            matId:           item.matId,
            batchNo:         item.batchNo || '',
            quantity:        item.quantity,
            inboundDelivery: item.inboundDelivery,
            shortDesc:       item.matData?.shortDesc,
            uom:             item.matData?.uom,
          })) || [];
          this.scannedRows = [];

          this.toastSuccess(`Pallet ${this.palletCodeInput} selected (ID ${res.palletId}).`);
          afterResolved?.();
        },
        error: (err) => {
          this.isScanning = false;
          this.activePalletId = null;
          this.alertError(
            this.extractErrorMessage(err, 'Unable to resolve the pallet barcode.'),
            'Pallet Lookup Failed',
          );
        },
      });
  }

  /**
   * Fired on every scan (Enter key or button click). The same input field
   * handles both pallet codes and material barcodes — the backend tells us
   * which one it was via res.type.
   */
  onMaterialScan(): void {
    const rawInput = this.materialScanInput.trim();
    if (!rawInput) return;

    if (!this.activePalletId) {
      if (!this.palletCodeInput.trim()) {
        this.alertWarning('Scan or enter a pallet code first.', 'No Active Pallet');
        return;
      }
      this.onPalletScan(() => this.onMaterialScan());
      return;
    }

    this.isScanning = true;

    this.svc.processPalletScan({
      scanValue: rawInput,
      currentPalletId: this.activePalletId || undefined,
    })
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (res) => {
        this.isScanning = false;
        this.materialScanInput = '';

        if (res.type === 'PALLET_CONTEXT') {
          this.activePalletId = res.palletId;
          this.palletCodeInput = res.palletCode || rawInput;

          this.existingRows = res.existingItems?.map(item => ({
            inboundDetailId: item.inboundDetailId,
            matId:           item.matId,
            batchNo:         item.batchNo || '',
            quantity:        item.quantity,
            inboundDelivery: item.inboundDelivery,
            shortDesc:       item.matData?.shortDesc,
            uom:             item.matData?.uom,
          })) || [];
          this.scannedRows = [];

          this.toastInfo(`Pallet context switched to ID: ${res.palletId}`);

        } else if (
          (res.type === 'MATERIAL_ADDED' || res.type === 'MATERIAL_DUPLICATE')
          && res.scannedMaterial
        ) {
          const mat = res.scannedMaterial;

          const existingIndex = this.scannedRows.findIndex(r =>
            r.preinboundDetailId === mat.preinboundDetailId &&
            r.batchNo === (mat.batchNo || '')
          );

          if (existingIndex !== -1) {
            this.scannedRows[existingIndex] = {
              ...this.scannedRows[existingIndex],
              quantity:        mat.quantity,
            };
            this.toastInfo(`Material ${mat.matId} already on pallet — quantity updated to ${mat.quantity}.`);
          } else {
            this.scannedRows.push({
              preinboundDetailId: mat.preinboundDetailId,
              matId:              mat.matId,
              batchNo:            mat.batchNo || '',
              quantity:           mat.quantity,
              inboundDelivery:    mat.inboundDelivery,
              shortDesc:          mat.shortDesc,
              uom:                mat.uom,
            });
            this.toastSuccess(`Material ${mat.matId} added to pallet.`);
          }
        }
      },
      error: (err) => {
        this.isScanning = false;
        this.materialScanInput = '';

        const serverMessage = this.extractErrorMessage(err, 'Failed to resolve scanning sequence identity.');

        // QC-related rejections get a distinct title so operators immediately
        // recognize it's a quality hold, not a generic scan/barcode error.
        const isQcRejection = /quality check|cleared|qc/i.test(serverMessage);

        this.alertError(serverMessage, isQcRejection ? 'Quality Check Not Cleared' : 'Scan Failed');
      }
    });
  }

  removeLocalRow(index: number): void {
    this.scannedRows.splice(index, 1);
  }

  async clearStagedWorkspace(): Promise<void> {
    if (this.scannedRows.length > 0) {
      const confirmed = await this.confirmDialog('Discard your unsaved scanning manifest grid layout?', 'Yes, discard');
      if (!confirmed) return;
    }
    this.palletCodeInput   = '';
    this.activePalletId    = null;
    this.materialScanInput = '';
    this.remarksInput      = '';
    this.scannedRows       = [];
    this.existingRows      = [];
  }

  /** Leaves the active pallet session and drops back to the centered entry stage. */
  async switchPallet(): Promise<void> {
    if (this.scannedRows.length > 0) {
      const confirmed = await this.confirmDialog('Discard your unsaved scanning manifest and switch pallet?', 'Yes, switch');
      if (!confirmed) return;
    }
    this.palletCodeInput   = '';
    this.activePalletId    = null;
    this.materialScanInput = '';
    this.remarksInput      = '';
    this.scannedRows       = [];
    this.existingRows      = [];
  }

  submitStagedManifest(): void {
    const activePalletId = this.activePalletId;
    if (!activePalletId) {
      this.alertWarning('A valid Target Pallet ID assignment must be defined.', 'Missing Pallet');
      return;
    }
    if (this.scannedRows.length === 0) {
      this.alertWarning('Staged manifest data is empty.', 'Nothing to Commit');
      return;
    }

    for (const item of this.scannedRows) {
      if (item.quantity <= 0) {
        this.alertWarning('Ensure all lines maintain non-zero quantities.', 'Invalid Quantity');
        return;
      }
    }

    this.isSubmitting = true;

    this.svc.submitPalletManifest({
      palletId: activePalletId,
      remarks:  this.remarksInput,
      items:    this.scannedRows
    })
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (res) => {
        this.isSubmitting  = false;
        this.scannedRows   = [];
        this.existingRows  = [];
        this.palletCodeInput = '';
        this.activePalletId = null;
        this.remarksInput  = '';
        Swal.fire({
          icon: 'success',
          title: 'Manifest Committed',
          text: res.message || 'Workload committed successfully.',
          confirmButtonColor: '#2563eb',
          timer: 1800,
          timerProgressBar: true,
          width: 360,
          customClass: {
            popup: 'swal-compact-modal',
            title: 'swal-compact-title',
            htmlContainer: 'swal-compact-text',
            confirmButton: 'swal-compact-btn',
          },
        }).then(() => {
          this.router.navigate(['/inbound/preinbound'], {
            queryParams: { step: InboundStep.PUTAWAY },
          });
        });
      },
      error: (err) => {
        this.isSubmitting = false;
        const serverMessage = this.extractErrorMessage(err, 'Error occurred while saving transaction.');
        const isQcRejection = /quality check|cleared|qc/i.test(serverMessage);
        this.alertError(serverMessage, isQcRejection ? 'Quality Check Not Cleared' : 'Commit Failed');
      }
    });
  }

  get breadcrumbs(): BreadcrumbItem[] {
    return [
      { label: 'Home', icon: 'home', route: '/dashboard' },
      { label: 'Inbound', route: '/inbound/preinbound', queryParams: { step: InboundStep.PREINBOUND } },
      { label: 'Preinbound', route: '/inbound/preinbound', queryParams: { step: InboundStep.PREINBOUND } },
      { label: 'Palletization', route: '/inbound/preinbound', queryParams: { step: InboundStep.PALLETIZATION } },
      { label: 'Initiate Putaway Orders', active: !this.activePalletId },
    ];
  }

  get hasStagedChanges(): boolean {
    return this.scannedRows.length > 0 &&
           this.scannedRows.every(row => row.quantity > 0);
  }
}