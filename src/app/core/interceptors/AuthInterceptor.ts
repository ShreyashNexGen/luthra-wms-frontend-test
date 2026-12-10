import { Injectable } from '@angular/core';
import { HttpRequest, HttpHandler, HttpEvent, HttpInterceptor, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { delay, map } from 'rxjs/operators';
import { CookieService } from 'ngx-cookie-service';
// SERVICES
import { LoadingSpinnerService } from '../../core/services/common';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(
    private cookieService: CookieService,
    private spinnerService: LoadingSpinnerService
  ) {}
  intercept(
    req: HttpRequest<any>,
    next: HttpHandler
  ): Observable<HttpEvent<any>> {
    // ADD TOKEN TO REQUEST HEADER
    this.spinnerService.addQuene();
    const token =
      (this.cookieService.check('token')
        ? this.cookieService.get('token')
        : null) || localStorage.getItem('token');
    const clonedRequest = token
      ? req.clone({
          headers: req.headers.set('Authorization', 'Bearer ' + token),
        })
      : req;
    // ! REQUEST DELAYED FOR SHOWING SPINNER
    return next.handle(clonedRequest).pipe(delay(1),
      map<HttpEvent<any>, any>((evt: HttpEvent<any>) => {
        if (evt instanceof HttpResponse) {
          // spinner
          this.spinnerService.removeQuene();
        }
        return evt;
      })
    );
  }
}
