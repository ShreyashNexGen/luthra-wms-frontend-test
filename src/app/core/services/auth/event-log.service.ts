import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '@environments/environment';

@Injectable({ providedIn: 'root' })
export class EventLogService {
  private base = `${environment.apiUrl}/api/v1/eventlog`;

  constructor(private http: HttpClient) {}

  /** POST /v1/eventlog?page=&limit= — fetch filtered event logs */
  getLog(
    pagination: { page: number; limit: number },
    body: any
  ): Observable<any> {
    const params = new HttpParams()
      .set('page', pagination.page.toString())
      .set('limit', pagination.limit.toString());

    return this.http.post(this.base, body, { params });
  }
}