import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subject, takeUntil } from 'rxjs';

import { VoucherOverviewService } from 'src/app/core/services/auth/voucher-overview.service';
import { PreinboundService } from 'src/app/core/services/auth/preinbound.service';
import { QcStatus, PreinboundDetail, InboundStep } from '../../preinbound.model';
import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';

@Component({
  selector: 'app-quality-check-overview',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, MatSnackBarModule, MatProgressSpinnerModule, MatTooltipModule, BreadcrumbHeaderComponent],
  templateUrl: './quality-check-overview.component.html',
  styleUrls: ['./quality-check-overview.component.scss'],
})
export class QualityCheckOverviewComponent implements OnInit, OnDestroy {
  voucherId!: number;
  voucher: any | null = null;
  lines: PreinboundDetail[] = [];
  isLoading = false;
  isSaving = false;
  hasUnsavedChanges = false;
  checkedBy = '';

  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', route: '/dashboard' },
    { label: 'Inbound', route: '/inbound/preinbound', queryParams: { step: InboundStep.PREINBOUND } },
    { label: 'Preinbound', route: '/inbound/preinbound', queryParams: { step: InboundStep.PREINBOUND } },
    { label: 'Quality Check', route: '/inbound/preinbound', queryParams: { step: InboundStep.QUALITY_CHECK }, active: true },
  ];

  QcStatus = QcStatus;
  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    public router: Router,
    private overviewSvc: VoucherOverviewService,
    private preinboundSvc: PreinboundService,
    private snack: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.voucherId = Number(this.route.snapshot.paramMap.get('voucherId'));
    if (!this.voucherId || isNaN(this.voucherId)) {
      this.snack.open('Invalid voucher reference', 'Close', { duration: 3000 });
      this.router.navigate(['/inbound/preinbound']);
      return;
    }
    this.loadData();
  }

  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  loadData(): void {
    this.isLoading = true;
    this.overviewSvc.getVoucherOverview(this.voucherId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.voucher = res;
          this.lines = (res.preinboundDetails ?? []).map((d: PreinboundDetail) => ({
            ...d,
            qcStatus: d.qcStatus ?? QcStatus.PENDING,
            acceptedQuantity: d.acceptedQuantity ?? 0,
            rejectedQuantity: d.rejectedQuantity ?? 0,
          }));
          this.checkedBy = res.qualityCheckInspectorName || this.lines.find(l => l.qcCheckedBy)?.qcCheckedBy || '';
          this.hasUnsavedChanges = false;
          this.isLoading = false;
        },
        error: () => {
          this.isLoading = false;
          this.snack.open('Failed to load voucher for Quality Check', 'Close', { duration: 3000 });
        },
      });
  }

  // Locked once the voucher has moved past Quality Check — mirrors the
  // backend's immutability rule so the UI doesn't let you try and fail.
  get isLocked(): boolean {
    if (!this.voucher) return false;
    const order = this.voucher.stageOrder ?? this.voucher.currentStep;
    return Number(order) > 1;
  }

  markDirty(): void {
    if (!this.isLocked) {
      this.hasUnsavedChanges = true;
    }
  }

  setLineStatus(line: PreinboundDetail, status: QcStatus): void {
    if (this.isLocked) return;
    line.qcStatus = status;
    this.hasUnsavedChanges = true;
    const received = Number(line.receivedQuantity || 0);

    switch (status) {
      case QcStatus.PASSED:
        line.acceptedQuantity = received;
        line.rejectedQuantity = 0;
        break;
      case QcStatus.FAILED:
        line.acceptedQuantity = 0;
        line.rejectedQuantity = received;
        break;
      case QcStatus.PARTIAL:
        // Seed a sensible starting split the operator can adjust; both
        // sides must stay > 0 and sum to receivedQuantity.
        line.acceptedQuantity = line.acceptedQuantity && line.acceptedQuantity > 0 && line.acceptedQuantity < received
          ? line.acceptedQuantity
          : Math.floor(received / 2) || 0;
        line.rejectedQuantity = Number((received - (line.acceptedQuantity || 0)).toFixed(3));
        break;
      case QcStatus.PENDING:
      case QcStatus.HOLD:
        line.acceptedQuantity = 0;
        line.rejectedQuantity = 0;
        break;
    }
  }

  // Keeps rejectedQuantity in sync when the operator edits acceptedQuantity
  // directly on a PARTIAL line.
  onAcceptedQuantityChange(line: PreinboundDetail): void {
    const received = Number(line.receivedQuantity || 0);
    let accepted = Number(line.acceptedQuantity || 0);
    if (accepted < 0) accepted = 0;
    if (accepted > received) accepted = received;
    line.acceptedQuantity = accepted;
    line.rejectedQuantity = Number((received - accepted).toFixed(3));
    this.hasUnsavedChanges = true;
  }

  get pendingCount(): number { return this.lines.filter(l => l.qcStatus === QcStatus.PENDING).length; }
  get passedCount():  number { return this.lines.filter(l => l.qcStatus === QcStatus.PASSED).length; }
  get failedCount():  number { return this.lines.filter(l => l.qcStatus === QcStatus.FAILED).length; }
  get partialCount(): number { return this.lines.filter(l => l.qcStatus === QcStatus.PARTIAL).length; }
  get holdCount():    number { return this.lines.filter(l => l.qcStatus === QcStatus.HOLD).length; }

  // HOLD counts alongside PENDING as "not yet decided" for the summary banner.
  get undecidedCount(): number { return this.pendingCount + this.holdCount; }

  get overallStatus(): string {
    if (this.undecidedCount > 0) return 'PENDING';
    if (this.failedCount > 0 && this.passedCount === 0 && this.partialCount === 0) return 'FAILED';
    if (this.partialCount > 0) return 'PARTIAL';
    return 'PASSED';
  }

  getQcClass(status?: QcStatus | string): string {
    const map: Record<string, string> = {
      PENDING: 'bdg-qc-pending',
      PASSED:  'bdg-qc-pass',
      FAILED:  'bdg-qc-fail',
      PARTIAL: 'bdg-qc-partial',
      HOLD:    'bdg-qc-hold',
    };
    return map[status ?? 'PENDING'] ?? 'bdg-qc-pending';
  }

  // Mirrors the backend's per-line validation so the operator gets instant
  // feedback instead of a round-trip 400.
  private validateLines(): string | null {
    for (const line of this.lines) {
      const received = Number(line.receivedQuantity || 0);
      const accepted = Number(line.acceptedQuantity || 0);
      const rejected = Number(line.rejectedQuantity || 0);

      if (line.qcStatus === QcStatus.FAILED && !line.qcRemarks?.trim()) {
        return `Remarks are required for Mat ID ${line.matId} (Failed).`;
      }
      if (line.qcStatus === QcStatus.HOLD && !line.qcRemarks?.trim()) {
        return `Remarks are required for Mat ID ${line.matId} (Hold).`;
      }
      if (line.qcStatus === QcStatus.PARTIAL) {
        if (!line.qcRemarks?.trim()) {
          return `Remarks are required for Mat ID ${line.matId} (Partial).`;
        }
        if (accepted <= 0 || rejected <= 0) {
          return `Mat ID ${line.matId}: Partial needs both an accepted and rejected quantity greater than 0.`;
        }
      }
      if (
        [QcStatus.PASSED, QcStatus.FAILED, QcStatus.PARTIAL].includes(line.qcStatus as QcStatus) &&
        Math.abs(accepted + rejected - received) > 1e-6
      ) {
        return `Mat ID ${line.matId}: Accepted + Rejected must equal Received Quantity (${received}).`;
      }
    }
    return null;
  }

  saveResults(): void {
    if (this.isLocked) {
      this.snack.open('This voucher has already advanced past Quality Check.', 'Close', { duration: 3000 });
      return;
    }
    const validationError = this.validateLines();
    if (validationError) {
      this.snack.open(validationError, 'Close', { duration: 4000 });
      return;
    }

    this.isSaving = true;
    const dto = {
      qcCheckedBy: this.checkedBy || undefined,
      results: this.lines.map(l => ({
        preinboundDetailId: l.preinboundDetailId,
        qcStatus: l.qcStatus!,
        acceptedQuantity: l.acceptedQuantity,
        rejectedQuantity: l.rejectedQuantity,
        qcRemarks: l.qcRemarks,
      })),
    };
    this.preinboundSvc.submitQualityCheck(this.voucherId, dto)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isSaving = false;
          this.hasUnsavedChanges = false;
          this.snack.open('Quality Check results saved.', 'Close', { duration: 2500 });
          this.loadData();
        },
        error: (err) => {
          this.isSaving = false;
          const raw = err?.error?.message ?? err?.message?.message ?? err?.message;
          const msg = Array.isArray(raw) ? raw.join(' ') : (typeof raw === 'string' && raw.trim() ? raw : 'Failed to save Quality Check results');
          this.snack.open(msg, 'Close', { duration: 3000 });
        },
      });
  }

  advanceToPalletization(): void {
    if (this.hasUnsavedChanges) {
      this.snack.open('Please save your Quality Check results before advancing.', 'Close', { duration: 3000 });
      return;
    }
    if (this.undecidedCount > 0) {
      this.snack.open(`${this.undecidedCount} line(s) still pending or on hold.`, 'Close', { duration: 3000 });
      return;
    }
    this.preinboundSvc.palletize(this.voucherId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.snack.open('Advanced to Palletization.', 'Close', { duration: 2500 });
          this.router.navigate(['/inbound/preinbound'], {
            queryParams: { step: InboundStep.PALLETIZATION },
          });
        },
        error: (err) => {
          const raw = err?.error?.message ?? err?.message?.message ?? err?.message;
          const msg = Array.isArray(raw) ? raw.join(' ') : (typeof raw === 'string' && raw.trim() ? raw : 'Failed to advance to Palletization');
          this.snack.open(msg, 'Close', { duration: 3000 });
        },
      });
  }
}