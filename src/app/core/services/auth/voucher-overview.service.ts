// src/app/core/services/auth/voucher-overview.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import {
  PreinboundStatus,
  PreinboundType,
  InboundStep,
  PreinboundDetail,
  VoucherDetail,
} from 'src/app/feature/InBound/preinbound/preinbound.model';

// Re-export for components that import directly from this service
export { PreinboundDetail, VoucherDetail };

export interface BulkPreinboundDetailMutationPayload {
  create?: Partial<PreinboundDetail>[];
  update?: {
    id:               number;              // preinboundDetailId
    matId?:           number;
    batchNo?:         string;
    receivedQuantity?: number;
  }[];
  delete?: number[];                       // array of preinboundDetailId values
}

export interface UpdateVoucherOverviewPayload {
  status?:      PreinboundStatus;
  orderDate?:   string;
  currentStep?: InboundStep;
  breakdown?:   BulkPreinboundDetailMutationPayload;
}

@Injectable({ providedIn: 'root' })
export class VoucherOverviewService {
  private base = `${environment.apiUrl}/api/preinbound`;

  constructor(private http: HttpClient) {}

  getVoucherOverview(preinboundId: number): Observable<VoucherDetail> {
    return this.http.get<VoucherDetail>(`${this.base}/${preinboundId}/voucher-overview`);
  }

  updateVoucherOverview(
    preinboundId: number,
    payload: UpdateVoucherOverviewPayload,
  ): Observable<VoucherDetail> {
    return this.http.patch<VoucherDetail>(
      `${this.base}/${preinboundId}/voucher-overview`,
      payload,
    );
  }
}
