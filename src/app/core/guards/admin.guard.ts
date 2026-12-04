import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, Route, Router, RouterStateSnapshot, UrlSegment, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';

// SERVICES
// import { PoOverviewService } from '@core/services/auth/poOverview.service';
import { UsersService } from '@core/services/auth/users.service';

@Injectable({
  providedIn: 'root',
})

export class AdminGuard  {
  userIsAdmin:any;
  constructor(private authService: UsersService, private router: Router) {}
  // CHECK IF IS ADMIN FROM SERVER
  private async isAdmin(): Promise<boolean | UrlTree> {
    const currentUser = await this.authService.checkLoginUser(
      localStorage.getItem('decodedId')
    );
    const userIsAdmin =
      currentUser && currentUser.includes('all') === true ? true : false;
    if (!userIsAdmin) {
      return this.router.createUrlTree(['/error/401']);
    }
    return userIsAdmin;
  }
  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ):
    | Observable<boolean | UrlTree>
    | Promise<boolean | UrlTree>
    | boolean
    | UrlTree {
    return this.isAdmin();
  }
  canActivateChild(
    childRoute: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ):
    | Observable<boolean | UrlTree>
    | Promise<boolean | UrlTree>
    | boolean
    | UrlTree {
    return this.isAdmin();
  }
  canLoad(
    route: Route,
    segments: UrlSegment[]
  ):
    | Observable<boolean | UrlTree>
    | Promise<boolean | UrlTree>
    | boolean
    | UrlTree {
    return this.isAdmin();
  }
}
