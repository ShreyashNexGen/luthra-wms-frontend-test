import { Injectable } from '@angular/core';
// FOR HTTP REQ
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { catchError, retry, shareReplay } from 'rxjs/operators';
// FOR DIFFRENT DEPLOYMENT OPTIONS
import { environment } from '../../../../environments/environment';
// HTTP MODELS
import { HTTP_REQ, HTTP_RES } from '../../../models/common';
import { Observable, throwError } from 'rxjs';
// @Injectable({
//   providedIn: 'root',
// })
export class ApiRxService {
  // API URL
  // private readonly apiUrl = environment.apiUrl;
  // constructor(private http: HttpClient) { }
  // // GET REQUEST
  // public get(httpData: HTTP_REQ) {
  //   const httpOptions = this.generateHttpOptions(
  //     httpData.params,
  //     httpData.headers
  //   );
  //   return this.http.get<any>(`${this.apiUrl}/${httpData.url}`, httpOptions)
  //   .pipe(
  //     retry({ delay: 2000, count: 3 }), // Retry with 2-second delay, 3 times max
  //     catchError((error) => {
  //       return throwError(() => new Error(error)); 
  //     })
  //   );
  // }
  // // POST REQUEST
  // public  post(httpData: HTTP_REQ) {
  //   const httpOptions = this.generateHttpOptions(
  //     httpData.params,
  //     httpData.headers
  //   );
  //   return this.http.post<any>(`${this.apiUrl}/${httpData.url}`,httpData.body, httpOptions)
  //   .pipe(
  //     retry({ delay: 2000, count: 3 }), // Retry with 2-second delay, 3 times max
  //     catchError((error) => {
  //       return throwError(() => new Error(error)); 
  //     })
  //   );
  // }
  // // PUT REQUEST
  // public  put(httpData: HTTP_REQ) {
  //   const httpOptions = this.generateHttpOptions(
  //     httpData.params,
  //     httpData.headers
  //   );
  //   return this.http.put<any>(`${this.apiUrl}/${httpData.url}`,httpData.body, httpOptions)
  //   .pipe(
  //     retry({ delay: 2000, count: 3 }), // Retry with 2-second delay, 3 times max
  //     catchError((error) => {
  //       return throwError(() => new Error(error)); 
  //     })
  //   );
  // }

  // // PATCH REQUEST
  // public  patch(httpData: HTTP_REQ) {
  //   const httpOptions = this.generateHttpOptions(
  //     httpData.params,
  //     httpData.headers
  //   );
  //   return this.http.patch<any>(`${this.apiUrl}/${httpData.url}`,httpData.body, httpOptions)
  //   .pipe(
  //     retry({ delay: 2000, count: 3 }), // Retry with 2-second delay, 3 times max
  //     catchError((error) => {
  //       return throwError(() => new Error(error)); 
  //     })
  //   );
  // }

  // // DELETE REQUEST
  // public  delete(httpData: HTTP_REQ) {
  //   return this.http.delete<any>(`${this.apiUrl}/${httpData.url}`,httpData.body)
  //   .pipe(
  //     retry({ delay: 2000, count: 3 }), // Retry with 2-second delay, 3 times max
  //     catchError((error) => {
  //       return throwError(() => new Error(error)); 
  //     })
  //   );
  // }
  // // DYNAMIC HTTP OPTIONS
  // public generateHttpOptions(params: any, headers: any) {
  // //private generateHttpOptions(params: any, headers: any) {
  //   const httpOptions: any = {};
  //   if (params) {
  //     let httpParams = new HttpParams();
  //     for (const key in params) {
  //       if (Object.prototype.hasOwnProperty.call(params, key)) {
  //         const paramValue = params[key];
  //         httpParams = httpParams.append(key, paramValue);
  //       }
  //     }
  //     httpOptions.params = httpParams;
  //   }
  //   if (headers) {
  //     let httpHeaders = new HttpHeaders();
  //     for (const key in headers) {
  //       if (Object.prototype.hasOwnProperty.call(headers, key)) {
  //         const headerValue = headers[key];
  //         httpHeaders = httpHeaders.append(key, headerValue);
  //       }
  //     }
  //     httpOptions.headers = httpHeaders;
  //   }
  //   return httpOptions;
  // }
}
