import { Injectable } from '@angular/core';
import { HttpEvent, HttpInterceptor, HttpHandler, HttpRequest, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, from } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { CookieService } from 'ngx-cookie-service';
// SERVICES
import { ApiService, GlobalDataService, LoadingSpinnerService } from '../../core/services/common';
// MODELS
import { HTTP_REQ } from '@models/common';
import { JwtHelperService } from '@auth0/angular-jwt';
import {environment} from "../../../environments/environment";

export let expires:any;
export const env:any = environment;

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  private isRefreshing = false;
  constructor(private spinnerService: LoadingSpinnerService, 
    private apiService: ApiService,
    private cookieService: CookieService,
    private globalDataService:GlobalDataService
    ) {}
  intercept(
    request: HttpRequest<any>,
    next: HttpHandler
  ): Observable<HttpEvent<any>> {
    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          from(this.handle401Error(request, next));
      }
        let errorMessage = '';
        if (error.error instanceof ErrorEvent) {
          //  frontend error
          errorMessage = `Error:${error.error.message}`;
        } else {
          // backend error
          errorMessage = error.error || error.message;
        }
        this.spinnerService.removeQuene();
        return throwError({ status: error.status, message: errorMessage });
      })
    );
  }

  private async handle401Error(req: HttpRequest<any>, next: HttpHandler) {
    if (!this.isRefreshing) {
      this.isRefreshing = true;
    //const newRequest = await await this.someService.asyncChange(request);
    const httpData: HTTP_REQ = { url: 'api/v1/auth/refeshtoken', body: {refreshToken:this.cookieService.get('refreshToken')} };
    const { success, data, error } = await this.apiService.post(httpData);
    if (!success || !data?.token) {
      return throwError(() => error);
      this.isRefreshing = false;
    }
    const newToken = data.token;
    const helper = new JwtHelperService();
    const decodedToken = await helper.decodeToken(newToken);
    const decodedName = await decodedToken.name;
    const decodedId = await decodedToken.id;
    localStorage.setItem('token', newToken);
    this.setTokenOnCookies(newToken);
    //  Update Refresh Token time
    this.setRefreshTokenTimeOnCookies();
    const clonedRequest = this.cookieService.check('token')
      ? req.clone({
          headers: req.headers.set(
            'Authorization',
            'Bearer ' + this.cookieService.get('token')
          ),
        })
      : req;
     // this.globalDataService.currentUser$.next(true);
    this.isRefreshing = false;
    return next.handle(clonedRequest).toPromise();
  }
}
private setTokenOnCookies(oAuthToken: string) {
  // JSON-SERVER TOKEN EXPIRES
  expires =  this.globalDataService.getCookieExpiryTimeByMinutes(env.WEB_TOKEN_EXPIRE_TIME);
  this.cookieService.set('token', oAuthToken, {
    path: '/',
    expires,
  });
}

private setRefreshTokenTimeOnCookies() {
    // JSON-SERVER REFRESH TOKEN EXPIRES
    expires =  this.globalDataService.getCookieExpiryTimeByMinutes(env.WEB_REFRESH_TOKEN_EXPIRE_TIME);
    this.cookieService.set('refreshToken', this.cookieService.get('refreshToken'), {
      path: '/',
      expires,
    });
  }
}