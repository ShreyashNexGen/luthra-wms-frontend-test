import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@environments/environment';

export enum LocationStatus {
  EMPTY        = 'EMPTY',
  EMPTY_PALLET = 'EMPTY_PALLET',
  OCCUPIED     = 'OCCUPIED',
  RESERVED     = 'RESERVED',
  BLOCKED      = 'BLOCKED',
  MAINTENANCE  = 'MAINTENANCE',
}

export enum LocationSide {
  LEFT  = 'L0',
  RIGHT = 'R1',
}

export interface Location {
  locationId:      number;
  stackerNumber:   number;   // integer
  columnNumber:    number;   // integer
  rowNumber:       number;   // integer
  direction:       LocationSide;
  dipNumber:       string;
  locationCode:    string;
  locationStatus:  LocationStatus;
  palletPresent:   boolean;
  materialPresent: boolean;
  palletId:        number;
  type:            string;
  createdOn?:      string;
  updatedOn?:      string;
}

export interface LocationFilter {
  locationId?:      number;
  stackerNumber?:   number | string;
  columnNumber?:    number | string;
  rowNumber?:       number | string;
  direction?:       LocationSide | string;
  dipNumber?:       string;
  locationCode?:    string;
  locationStatus?:  LocationStatus | string;
  palletPresent?:   boolean | string;
  materialPresent?: boolean | string;
  palletId?:        number | string;
}

export interface UpdateLocationPayload {
  locationStatus?:  LocationStatus;
  palletPresent?:   boolean;
  materialPresent?: boolean;
  palletId?:        number;
}

export interface LocationListResponse {
  data:       Location[];
  total:      number;
  page:       number;
  limit:      number;
  totalPages: number;
}

export interface LocationStats {
  total:       number;
  empty:       number;
  occupied:    number;
  blocked:     number;
  reserved:    number;
  maintenance: number;
  emptyPallet: number;
}

@Injectable({ providedIn: 'root' })
export class LocationService {
  private readonly base = `${environment.apiUrl}/api/location`;

  constructor(private http: HttpClient) {}

  getLocations(
    filters: LocationFilter = {},
    page  = 1,
    limit = 10,
  ): Observable<LocationListResponse> {
    const params = new HttpParams()
      .set('page',  String(page))
      .set('limit', String(limit));

    return this.http.post<LocationListResponse>(
      `${this.base}/filter`,
      filters,
      { params },
    );
  }

  getLocationById(locationId: number): Observable<Location> {
    return this.http.get<Location>(`${this.base}/${locationId}`);
  }

  updateLocation(locationId: number, payload: UpdateLocationPayload): Observable<Location> {
    return this.http.patch<Location>(`${this.base}/${locationId}`, payload);
  }

  getSummaryStats(): Observable<LocationStats> {
    return this.http.get<LocationStats>(`${this.base}/stats`);
  }
}