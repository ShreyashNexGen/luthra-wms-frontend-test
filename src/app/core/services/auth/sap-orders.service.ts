import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SapOrdersService {
  private baseUrl = 'http://localhost:3000/api/sap-orders';

  constructor(private http: HttpClient) {}

  getAllOrders(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}`);
  }

  addOrder(order: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}`, order);
  }

  updateOrder(id: string, order: any): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/${id}`, order);
  }

}
