import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@environments/environment';
import { of } from 'rxjs';
// ── Import full Material type ─────────────────────────────────
import { Material } from './material.service';

// ─── Enums ───────────────────────────────────────────────────────────────────
export enum BarcodeStatus {
  INBOUND = 'inbound',
  OUTBOUND = 'outbound',
  PENDING = 'pending',
  COMPLETED = 'completed',
}

export enum BarcodeStockStatus {
  AVAILABLE = 'available',
  CONSUMED = 'consumed',
}

// ─── Interfaces ───────────────────────────────────────────────────────────────
export interface Barcode {
  id: number;
  barcodeName: string;
  storageLocation: string | null;
  barcodeStatus: BarcodeStatus;
  stockStatus: BarcodeStockStatus;
  createdBy: number;
  createdByUsername?: string;
  updatedBy: number | null;
  createdOn: Date;
  updatedOn: Date | null;
  breakdowns?: BarcodeBreakdown[];
}

export interface BarcodeBreakdown {
  id: number;
  barcodeId?: number;
  barcodeName?: string;

  matId: number;
  matShortDesc?: string;
  matType?: string;

  quantity: number;
  quantityDispatched: number;
  remainingQuantity?: number;

  matData?: Material; // ← now uses the full Material type
}

export interface BarcodeFilter {
  barcodeId?: number;
  barcodeName?: string;
  matDesc?: string;
  storageLocation?: string;
  barcodeStatus?: BarcodeStatus | '';
  stockStatus?: BarcodeStockStatus | '';
  fromDate?: string;
  toDate?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface MaterialSearchFilter {
  barcodeId?: string;
  barcodeName?: string;
  barcodeStatus?: string;
  stockStatus?: string;
  storageLocation?: string;
  matShortDesc?: string;
  fromDate?: string;
  toDate?: string;
}

export interface MaterialSearchRow {
  id: number;
  barcodeId: number;
  barcodeName: string;
  barcodeStatus: string;
  stockStatus: string;
  storageLocation: string;
  matId: number;
  matShortDesc?: string;
  matType?: string;
  quantity: number;
  quantityDispatched?: number;
  remainingQuantity?: number;
  barcodeCreatedOn?: string;
  createdByUsername?: string;
}

// ─── DTOs ─────────────────────────────────────────────────────────────────────
export interface CreateBarcodePayload {
  createdBy: number;
  breakdown?: {
    matId: number;
    quantity: number;
  }[];
}

export interface UpdateBreakdownCreatePayload {
  matId: number;
  quantity: number;
}

export interface UpdateBreakdownItemPayload {
  id: number;
  matId?: number;
  quantity?: number;
  quantityDispatched?: number;
}

export interface UpdateBarcodePayload {
  storageLocation?: string;
  barcodeStatus?: BarcodeStatus;
  stockStatus?: BarcodeStockStatus;
  updatedBy: number;
  breakdown?: {
    create?: UpdateBreakdownCreatePayload[];
    update?: UpdateBreakdownItemPayload[];
    delete?: number[];
  };
}

export interface MaterialOption {
  matId: number;
  shortDesc: string;
  matType: string;
}

// ─── Service ──────────────────────────────────────────────────────────────────
@Injectable({ providedIn: 'root' })
export class BarcodeService {
  private readonly base = `${environment.apiUrl}/api/barcode`;

  constructor(private http: HttpClient) {}

  // ── Barcodes ──────────────────────────────────────────────────────────────

  getBarcodes(
    filters: BarcodeFilter,
    page: number,
    limit: number,
  ): Observable<PaginatedResponse<Barcode>> {
    const params = new HttpParams()
      .set('page', page)
      .set('limit', limit);

    return this.http.post<PaginatedResponse<Barcode>>(
      `${this.base}/filter`,
      filters,
      { params },
    );
  }

  getBarcodeById(id: number): Observable<Barcode> {
    return this.http.get<Barcode>(`${this.base}/${id}`);
  }

  getBarcodeForEdit(id: number): Observable<Barcode> {
    return this.http.get<Barcode>(`${this.base}/edit/${id}`);
  }

  addBarcode(dto: CreateBarcodePayload): Observable<Barcode> {
    return this.http.post<Barcode>(this.base, dto);
  }

  updateBarcode(id: number, dto: UpdateBarcodePayload): Observable<Barcode> {
    return this.http.patch<Barcode>(`${this.base}/${id}`, dto);
  }

  deleteBarcode(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.base}/${id}`);
  }

  // ── Breakdown ─────────────────────────────────────────────────────────────

  getBarcodeBreakdown(barcodeId: number): Observable<Barcode> {
    return this.http.get<Barcode>(`${this.base}/${barcodeId}`);
  }

  // ── Search Materials ─────────────────────────────────────────────────────

  searchMaterials(
    filters: MaterialSearchFilter,
    page = 1,
    limit = 10,
  ): Observable<PaginatedResponse<MaterialSearchRow>> {
    const params = new HttpParams()
      .set('page', page)
      .set('limit', limit);

    return this.http.post<PaginatedResponse<MaterialSearchRow>>(
      `${this.base}/breakdown/filter`,
      filters,
      { params },
    );
  }



searchMaterialOptions(search: any): Observable<MaterialOption[]> {

  
  const cleaned = String(search ?? '').trim();

 
  if (!cleaned || cleaned.toLowerCase() === 'nan') {
    return of([]);
  }


  return this.http.post<MaterialOption[]>(
    `${environment.apiUrl}/api/material/search-mat`,
    { matDesc: cleaned }
  );
}
}