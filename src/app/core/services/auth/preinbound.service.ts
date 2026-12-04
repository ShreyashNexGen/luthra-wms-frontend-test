import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@environments/environment';
import {
  Preinbound,
  PreinboundListResponse,
  PipelineStats,
  PreinboundStatus,
  PreinboundType,
  InboundStep,
  PreinboundEntry,
} from 'src/app/feature/InBound/preinbound/preinbound.model';

// UPDATED: Include 'entry' and allow status to accept an array for multi-select
export interface PreinboundFilterParams {
  search?:    string;
  status?:    PreinboundStatus | PreinboundStatus[] | string | string[]; 
  type?:      PreinboundType | '';
  entry?:     PreinboundEntry | string | '';                         
  orderDate?: string;
  storageLocation?: string;
  step?:      InboundStep | null;
  page?:      number;
  limit?:     number;
}

export interface CreateMaterialDetailDto {
  itemNo:       string;
  materialCode: string;
  quantity:     number;
  unit:         string;
  batch:        string;
}

export interface CreatePreinboundDto {
  manifestQuotation: string;
  monthlyQuotation:  string;
  salesDocument:     string;
  materialDocument:  string;
  inboundDelivery:   string;
  supplier:          string;
  materialDetails:   CreateMaterialDetailDto[];
  voucherNo?:        string;
  pbNo?:             string;
  type?:             PreinboundType;
  entry?:            PreinboundEntry;
  status?:           PreinboundStatus;
  currentStep?:      InboundStep;
  createdBy?:        string | number;
  orderDate?:        string;
  details?:          any[];
}

// Unified structural payload structure returned from the single-scan pipeline
export interface PalletScanPayload {
  scanValue: string;
  currentPalletId?: number;
}

export interface PalletScanResponse {
  // PALLET_CONTEXT   = scanned value was a pallet barcode
  // MATERIAL_ADDED   = scanned value was a new material barcode not yet on this pallet
  // MATERIAL_DUPLICATE = scanned value was a material already in this pallet's open session
  type: 'PALLET_CONTEXT' | 'MATERIAL_ADDED' | 'MATERIAL_DUPLICATE';
  palletId: number;
  palletCode?: string;
  palletStatus?: string;
  existingItems?: Array<{
    inboundDetailId: number;
    matId: number;
    batchNo: string;
    quantity: number;
    voucherNo: string;
    matData: { shortDesc: string; uom: string };
  }>;
  scannedMaterial?: {
    preinboundDetailId: number;
    matId:              number;
    batchNo:            string | null;
    quantity:           number;
    voucherNo:          string;
    pbNo:               string;
    shortDesc?:         string;   // populated from material master
    uom?:               string;   // populated from material master
  };
}

// Atomic submit model structural contract
export interface PalletSubmissionDto {
  palletId: number;
  remarks?: string;
  items: Array<{
    preinboundDetailId: number;
    matId: number;
    batchNo?: string;
    quantity: number;
    voucherNo: string;
  }>;
}

@Injectable({ providedIn: 'root' })
export class PreinboundService {

  private readonly base = `${environment.apiUrl}/api/preinbound`;

  constructor(private http: HttpClient) {}

  // ── PREINBOUND LIST CORE ────────────────────────────────────────────────

  getAll(filter: PreinboundFilterParams): Observable<PreinboundListResponse> {
    const { page, limit, ...body } = filter;
    let params = new HttpParams()
      .set('page',  String(page  ?? 1))
      .set('limit', String(limit ?? 25));

    const cleanBody = Object.fromEntries(
      Object.entries(body).filter(([, v]) => v !== undefined && v !== '' && v !== null),
    );

    return this.http.post<PreinboundListResponse>(`${this.base}/filter`, cleanBody, { params });
  }

  getOne(id: number): Observable<Preinbound> {
    return this.http.get<Preinbound>(`${this.base}/${id}`);
  }

  create(dto: CreatePreinboundDto): Observable<Preinbound> {
    return this.http.post<Preinbound>(this.base, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  getPipelineStats(): Observable<PipelineStats> {
    return this.http.get<PipelineStats>(`${this.base}/stats/pipeline`);
  }

  // ── STEP ADVANCEMENT MODULES ──────────────────────────────────────────

  palletize(id: number): Observable<Preinbound> {
    return this.http.patch<Preinbound>(`${this.base}/${id}/palletize`, {});
  }

  finalizePallet(inboundId: number): Observable<any> {
    return this.http.patch<any>(`${this.base}/pallet/${inboundId}/finalize`, {});
  }

  // ── MATERIAL HISTORY & OVERVIEWS ──────────────────────────────────────

  getMaterialInboundHistory(preinboundDetailId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/detail/${preinboundDetailId}/inbound-history`);
  }

  getPutawayOverviewDetails(preinboundId: number): Observable<any> {
    return this.http.get<any>(`${this.base}/${preinboundId}/putaway-overview`);
  }

  // ══════════════════════════════════════════════════════════════════════
  // SIMPLIFIED PALLET-DRIVEN PUTAWAY IMPLEMENTATIONS
  // ══════════════════════════════════════════════════════════════════════

  /**
   * Single scan endpoint. Processes either a Pallet Barcode or a Material Barcode dynamically.
   */
  processPalletScan(payload: PalletScanPayload): Observable<PalletScanResponse> {
    return this.http.post<PalletScanResponse>(`${this.base}/pallet-scan`, payload);
  }

  /**
   * Single submit endpoint. Persists the complete pallet context array atomically to the database.
   */
  submitPalletManifest(dto: PalletSubmissionDto): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(`${this.base}/pallet-submit`, dto);
  }

  updatePutaway(inboundId: number, dto: any): Observable<any> {
    return this.http.patch<any>(`${this.base}/putaway/${inboundId}`, dto); 
  }

  deletePutaway(inboundId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/putaway/${inboundId}`, { body: {} });
  }
    advanceToQualityCheck(id: number): Observable<Preinbound> {
    return this.http.patch<Preinbound>(`${this.base}/${id}/quality-check`, {});
  }

  submitQualityCheck(
    id: number,
    dto: { qcCheckedBy?: string; results: { preinboundDetailId: number; qcStatus: string; qcRemarks?: string }[] },
  ): Observable<any> {
    return this.http.patch<any>(`${this.base}/${id}/quality-check/submit`, dto);
  }
}
