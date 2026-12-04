import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@environments/environment';

export interface SearchMatDto {
  matDesc: string;
}

/** Shared currency dropdown options — used by both Add and Edit material forms. */
export interface CurrencyOption {
  code: string;
  label: string;
  symbol: string;
}

export const CURRENCY_OPTIONS: CurrencyOption[] = [
  { code: 'INR', label: 'Indian Rupee', symbol: '₹' },
  { code: 'USD', label: 'US Dollar', symbol: '$' },
  { code: 'EUR', label: 'Euro', symbol: '€' },
  { code: 'GBP', label: 'British Pound', symbol: '£' },
  { code: 'JPY', label: 'Japanese Yen', symbol: '¥' },
  { code: 'AUD', label: 'Australian Dollar', symbol: 'A$' },
  { code: 'CAD', label: 'Canadian Dollar', symbol: 'C$' },
  { code: 'CNY', label: 'Chinese Yuan', symbol: '¥' },
  { code: 'CHF', label: 'Swiss Franc', symbol: 'Fr' },
  { code: 'SGD', label: 'Singapore Dollar', symbol: 'S$' },
  { code: 'AED', label: 'UAE Dirham', symbol: 'د.إ' },
];

/**
 * `matCategory` is now a fixed enum on the entity (Solid / Liquid only) —
 * this replaces the old free-text Mat Category input everywhere on the
 * frontend. `matType` stays free text and is unaffected by this change.
 * Keep this in sync with apps/api/src/material/enums/material-category.enum.ts.
 */
export enum MaterialCategory {
  SOLID = 'SOLID',
  LIQUID = 'LIQUID',
}

export interface MaterialCategoryOption {
  code: MaterialCategory;
  label: string;
}

export const MATERIAL_CATEGORY_OPTIONS: MaterialCategoryOption[] = [
  { code: MaterialCategory.SOLID, label: 'Solid' },
  { code: MaterialCategory.LIQUID, label: 'Liquid' },
];

export interface Material {
  matId: number;
  matNo?: string;
  plant: string;
  matCategory?: MaterialCategory | string;
  valuationType?: string;
  desc: string;
  matType: string;
  matGroup?: string;
  uom: string;
  purchasingGroup?: string;
  abcIndicator?: string;
  mrpType?: string;
  valuationClass?: string;
  priceControl?: string;
  unitrate?: number;
  currency?: string;
  priceUnit?: number;
  qty?: number;
  isActive: boolean;
  createdBy?: number;
  updatedBy?: number;
  createdOn?: string;
  updatedOn?: string;
}

export interface MaterialResponse {
  data: Material[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface MaterialFilter {
  matId?: string;
  matNo?: string;
  plant?: string;
  matType?: string;
  matCategory?: MaterialCategory | string;
  matGroup?: string;
  uom?: string;
  desc?: string;
  purchasingGroup?: string;
  valuationClass?: string;
  currency?: string;
  isActive?: boolean;
}

export interface CreateMaterialDto {
  matNo?: string;
  plant: string;
  matCategory?: MaterialCategory | string;
  valuationType?: string;
  desc: string;
  matType: string;
  matGroup?: string;
  uom: string;
  purchasingGroup?: string;
  abcIndicator?: string;
  mrpType?: string;
  valuationClass?: string;
  priceControl?: string;
  unitrate?: number;
  currency?: string;
  priceUnit?: number;
  qty?: number;
  createdBy?: number;
}

export interface UpdateMaterialDto {
  matNo?: string | null;
  plant?: string;
  matCategory?: MaterialCategory | string | null;
  valuationType?: string | null;
  desc?: string;
  matType?: string;
  matGroup?: string | null;
  uom?: string;
  purchasingGroup?: string | null;
  abcIndicator?: string | null;
  mrpType?: string | null;
  valuationClass?: string | null;
  priceControl?: string | null;
  unitrate?: number | null;
  currency?: string | null;
  priceUnit?: number | null;
  qty?: number | null;
  isActive?: boolean;
  updatedBy?: number;
}

@Injectable({ providedIn: 'root' })
export class MaterialService {
  private readonly baseUrl = `${environment.apiUrl}/api/material`;

  constructor(private http: HttpClient) {}

  /**
   * Used for FILTER / SEARCH payloads only.
   * Here it's correct to drop null/undefined/blank strings — an empty
   * filter field means "don't filter on this", not "search for empty string".
   */
  private cleanFilterObject<T>(obj: T): T {
    const cleaned: any = {};
    Object.keys(obj || {}).forEach((key) => {
      const value = (obj as any)[key];
      if (value === null || value === undefined) return;
      if (typeof value === 'string') {
        const trimmed = value.trim();
        if (trimmed !== '') cleaned[key] = trimmed;
      } else {
        cleaned[key] = value;
      }
    });
    return cleaned;
  }

  /**
   * Used for CREATE/UPDATE payloads.
   * Only drops keys that are `undefined` (meaning "field was never touched
   * / not part of this request"). Keeps `''` and `null` as-is, because those
   * are explicit signals from the user ("I cleared this field") that must
   * reach the backend, not get silently dropped.
   */
  private cleanWritePayload<T>(obj: T): T {
    const cleaned: any = {};
    Object.keys(obj || {}).forEach((key) => {
      const value = (obj as any)[key];
      if (value === undefined) return;
      cleaned[key] = typeof value === 'string' ? value.trim() : value;
    });
    return cleaned;
  }

  private buildParams(page: number, limit: number): HttpParams {
    return new HttpParams().set('page', page.toString()).set('limit', limit.toString());
  }

  getMaterials(filter: MaterialFilter = {}, page = 1, limit = 10): Observable<MaterialResponse> {
    const params = this.buildParams(page, limit);
    return this.http.post<MaterialResponse>(`${this.baseUrl}/filter`, this.cleanFilterObject(filter), { params });
  }

  getMaterial(matId: number): Observable<Material> {
    return this.http.get<Material>(`${this.baseUrl}/${matId}`);
  }

  addMaterial(dto: CreateMaterialDto): Observable<Material> {
    return this.http.post<Material>(this.baseUrl, this.cleanWritePayload(dto));
  }

  updateMaterial(matId: number, dto: UpdateMaterialDto): Observable<Material> {
    return this.http.patch<Material>(`${this.baseUrl}/${matId}`, this.cleanWritePayload(dto));
  }

  deleteMaterial(matId: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/${matId}`);
  }

  getMaterialById(id: number): Observable<Material> {
    return this.http.get<Material>(`${this.baseUrl}/${id}`);
  }

  searchMaterialOptions(matDesc: string): Observable<Material[]> {
    const search = (matDesc || '').trim();
    if (!search) {
      return new Observable((observer) => {
        observer.next([]);
        observer.complete();
      });
    }
    return this.http.post<Material[]>(`${this.baseUrl}/search-mat`, { matDesc: search });
  }
}