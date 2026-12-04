import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@environments/environment';

export enum PalletStatus {
  EMPTY      = 'EMPTY',
  LOADED     = 'LOADED',
  DAMAGED    = 'DAMAGED',
  IN_TRANSIT = 'IN_TRANSIT',
}

export interface Pallet {
  id:                number;
  palletCode:        string;
  palletType:        string;
  palletStatus:      PalletStatus;
  currentLocationId: number | null;
  locationCode?:     string | null;   // joined from location relation
  currentWeight:     number;
  maxWeight:         number;
  createdOn?:        string;
  updatedOn?:        string;
}

export interface PalletFilter {
  id?:             number;
  palletCode?:     string;
  palletType?:     string;
  palletStatus?:   PalletStatus | string;
  /**
   * Combined location search — pass either a numeric ID ("42")
   * or a full / partial location code ("LOC-001").
   * Replaces the old `currentLocationId` + `locationCode` pair.
   */
  locationSearch?: string;
}

export interface CreatePalletPayload {
  palletCode:         string;
  palletType:         string;
  palletStatus?:      PalletStatus;
  currentLocationId?: number | null;
  currentWeight?:     number;
  maxWeight:          number;
}

export interface UpdatePalletPayload {
  palletCode?:        string;
  palletType?:        string;
  palletStatus?:      PalletStatus;
  currentLocationId?: number | null;
  currentWeight?:     number;
  maxWeight?:         number;
}

export interface PalletListResponse {
  data:       Pallet[];
  total:      number;
  page:       number;
  limit:      number;
  totalPages: number;
}

export interface PalletStats {
  total:     number;
  empty:     number;
  loaded:    number;
  damaged:   number;
  inTransit: number;
}

@Injectable({ providedIn: 'root' })
export class PalletsService {
  private readonly base = `${environment.apiUrl}/api/pallets`;

  constructor(private http: HttpClient) {}

  getPallets(
    filters: PalletFilter = {},
    page  = 1,
    limit = 10,
  ): Observable<PalletListResponse> {
    const params = new HttpParams()
      .set('page',  String(page))
      .set('limit', String(limit));

    return this.http.post<PalletListResponse>(`${this.base}/filter`, filters, { params });
  }

  getPalletById(id: number): Observable<Pallet> {
    return this.http.get<Pallet>(`${this.base}/${id}`);
  }

  createPallet(payload: CreatePalletPayload): Observable<Pallet> {
    return this.http.post<Pallet>(this.base, payload);
  }

  updatePallet(id: number, payload: UpdatePalletPayload): Observable<Pallet> {
    return this.http.patch<Pallet>(`${this.base}/${id}`, payload);
  }

  getSummaryStats(): Observable<PalletStats> {
    return this.http.get<PalletStats>(`${this.base}/stats`);
  }
}