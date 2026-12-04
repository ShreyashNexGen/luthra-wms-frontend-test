import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, Route, Router, RouterStateSnapshot, UrlSegment, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { UsersService } from '@core/services/auth/users.service';

@Injectable({
  providedIn: 'root',
})
export class NotadminGuard  {
  userIsNotAdmin:any;
  constructor(private authService: UsersService, private router: Router) {}

  private async isNotAdmin(): Promise<boolean | UrlTree> {
    const currentUser = await this.authService.checkLoginUser(
      localStorage.getItem('decodedId')
    );

    const userIsNotAdmin =
      currentUser && currentUser.includes('all') === false ? true : false;
    if (!userIsNotAdmin) {
      return this.router.createUrlTree(['/error/401']);
    }
    return userIsNotAdmin;
  }

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ):
    | Observable<boolean | UrlTree>
    | Promise<boolean | UrlTree>
    | boolean
    | UrlTree {
    return this.isNotAdmin();
  }
  canActivateChild(
    childRoute: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ):
    | Observable<boolean | UrlTree>
    | Promise<boolean | UrlTree>
    | boolean
    | UrlTree {
    return this.isNotAdmin();
  }
  canLoad(
    route: Route,
    segments: UrlSegment[]
  ):
    | Observable<boolean | UrlTree>
    | Promise<boolean | UrlTree>
    | boolean
    | UrlTree {
    return this.isNotAdmin();
  }
}
