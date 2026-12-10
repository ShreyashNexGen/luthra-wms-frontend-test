import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@environments/environment';

export interface QualityCheckUser {
  qcUserId: number;
  userId: number;
  username: string;
  name: string;
  email: string;
  mobile: string;
  userIsActive: boolean;
  remarks: string;
  isActive: boolean;
  createdBy: number;
  createdOn: string;
  updatedOn: string | null;
}

export interface QualityCheckUserListResponse {
  data: QualityCheckUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FilterQualityCheckUserParams {
  search?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export interface CreateQualityCheckUserDto {
  userId: number;
  remarks?: string;
  isActive?: boolean;
}

export interface UpdateQualityCheckUserDto {
  userId?: number;
  remarks?: string;
  isActive?: boolean;
}

@Injectable({ providedIn: 'root' })
export class QualityCheckUsersService {
  private readonly base = `${environment.apiUrl}/api/quality-check-users`;

  constructor(private http: HttpClient) {}

  getAll(filter: FilterQualityCheckUserParams = {}): Observable<QualityCheckUserListResponse> {
    const { page = 1, limit = 25, ...body } = filter;
    const params = new HttpParams()
      .set('page', String(page))
      .set('limit', String(limit));

    const cleanBody: Record<string, any> = {};
    if (body.search?.trim()) cleanBody['search'] = body.search.trim();
    if (body.isActive !== undefined) cleanBody['isActive'] = body.isActive;

    return this.http.post<QualityCheckUserListResponse>(`${this.base}/filter`, cleanBody, { params });
  }

  getActive(): Observable<QualityCheckUser[]> {
    return this.http.get<QualityCheckUser[]>(`${this.base}/active`);
  }

  getOne(id: number): Observable<QualityCheckUser> {
    return this.http.get<QualityCheckUser>(`${this.base}/${id}`);
  }

  create(dto: CreateQualityCheckUserDto): Observable<QualityCheckUser> {
    return this.http.post<QualityCheckUser>(this.base, dto);
  }

  update(id: number, dto: UpdateQualityCheckUserDto): Observable<QualityCheckUser> {
    return this.http.patch<QualityCheckUser>(`${this.base}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
