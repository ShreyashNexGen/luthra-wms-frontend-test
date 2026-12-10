import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { v4 as uuidv4 } from 'uuid';
import { CookieService } from 'ngx-cookie-service';
import { ApiService, GlobalDataService } from '../common';
import { SnackMessageService } from '../notifcation';
import { HTTP_REQ } from '@models/common';
import { LOGIN_FORM_DATA, PROFILE, REGISTER_FORM_DATA } from '@models/auth';
import { JwtHelperService } from '@auth0/angular-jwt';
import { environment } from '../../../../environments/environment';
import {
  BehaviorSubject,
  catchError,
  Observable,
  retry,
  throwError,
} from 'rxjs';
import { HttpClient } from '@angular/common/http';

export let decodedName: any;
export let decodedId: any;
export let userName: any;
export let loginToken: any;
export let refreshToken: any;
export let expires: any;
export const env: any = environment;

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private loggedIn = new BehaviorSubject<boolean>(false);
  private shouldRecompile = new BehaviorSubject<string>('');
  private readonly apiUrl = environment.apiUrl;

  constructor(
    private cookieService: CookieService,
    private router: Router,
    private apiService: ApiService,
    private snackMessage: SnackMessageService,
    private globalDataService: GlobalDataService,
    public http: HttpClient
  ) {
    const helper = new JwtHelperService();
    const decoded = helper.decodeToken(loginToken);
  }

  // REGISTER
  async register(formData: REGISTER_FORM_DATA) {
    delete formData.passwordConfirm;
    const userUUID = uuidv4();
    const httpData: HTTP_REQ = {
      url: 'register',
      body: {
        email: formData.email,
        password: formData.password,
        id: userUUID,
      },
    };
    const { success, data, error } = await this.apiService.post(httpData);

    if (success && data?.token) {
      this.setCookies(data?.token, formData?.email);
      const profileHttpData: HTTP_REQ = {
        url: 'profiles',
        body: {
          userId: userUUID,
          email: formData.email,
          name: formData.name,
          role: 1,
        },
      };
      const profileResult = await this.apiService.post(profileHttpData);
      if (profileResult?.success) {
        this.router.navigate(['']);
      }
    } else {
      this.snackMessage.show({
        message: error?.message || 'Failure during register',
      });
    }
  }

  async login(formData: LOGIN_FORM_DATA) {
    try {
      const postData = {
        username: formData.email,
        password: formData.password,
      };
      const httpData: HTTP_REQ = { url: 'api/v1/auth/login', body: postData };

      console.log('Sending login request:', httpData);
      const response = await this.apiService.post(httpData);
      console.log('Login API response:', response);

      if (!response) {
        throw new Error('No response received from server.');
      }

      const { success, data, error } = response;

      if (!success || !data?.token) {
        throw new Error(
          error?.message?.message ||
            error?.message ||
            'Invalid username or password.'
        );
      }

      loginToken = data.token;
      refreshToken = data.refreshToken;
      const helper = new JwtHelperService();

      const decodedToken = helper.decodeToken(loginToken);
      decodedName = decodedToken.name;
      decodedId = decodedToken.id;

      localStorage.setItem('token', loginToken);
      localStorage.setItem('decodedName', decodedName);
      localStorage.setItem('decodedId', decodedId);

      this.setCookies(data.token, data.refreshToken, formData.email);
      this.loggedIn.next(true);

      const userResponse = await this.apiService.get({
        url: `api/v1/users/searchrole/${decodedId}`,
      });

      console.log('User role response:', userResponse);

      if (userResponse?.success) {
        localStorage.setItem(
          'all',
          userResponse.data.includes('all') ? '1' : '0'
        );
        this.shouldRecompile.next(
          userResponse.data.includes('all') ? 'all' : 'no'
        );
        return { success: true, data: userResponse.data };
      }

      throw new Error(
        userResponse?.error?.message?.message ||
          userResponse?.error?.message ||
          'Failed to fetch user role.'
      );
    } catch (error) {
      console.error('Login failed:', error);
      return {
        success: false,
        message:
          typeof error === 'string'
            ? error
            : error.message || 'An error occurred during login.',
      };
    }
  }

  // GET CURRENT LOGGED IN USER data
  public wholeUserData: any;
  async userProfile(): Promise<PROFILE | null> {
    const httpData: HTTP_REQ = { url: 'api/v1/users/user' };
    const { success, error, data } = await this.apiService.get(httpData);
    this.wholeUserData = data;
    if (success && data) {
      const { roles, ...filterUserData } = data;
      filterUserData['role'] = roles.pop().id;
      const userInfo: PROFILE = filterUserData;
      this.globalDataService.currentUser$.next(userInfo);
      return userInfo;
    } else {
      return null;
    }
  }

  // LOGOUT
  logOut() {
    this.cookieService.delete('token', '/');
    this.cookieService.delete('refreshToken', '/');
    this.cookieService.delete('email', '/');
    this.cookieService.deleteAll();
    localStorage.removeItem('token');
    localStorage.removeItem('decodedName');
    localStorage.removeItem('decodedId');
    localStorage.removeItem('all');
    this.globalDataService.currentUser$.next(null);
    this.loggedIn.next(false);
    this.shouldRecompile.next('');
    this.router.navigate(['/auth']);
  }

  private setCookies(
    oAuthToken: string,
    oAuthRefreshToken?: string,
    email?: string
  ) {
    expires = this.globalDataService.getCookieExpiryTimeByMinutes(
      env.WEB_TOKEN_EXPIRE_TIME
    );
    this.cookieService.set('token', oAuthToken, { path: '/', expires });
    if (oAuthRefreshToken) {
      expires = this.globalDataService.getCookieExpiryTimeByMinutes(
        env.WEB_REFRESH_TOKEN_EXPIRE_TIME
      );
      this.cookieService.set('refreshToken', oAuthRefreshToken, {
        path: '/',
        expires,
      });
    }
    if (email) {
      this.cookieService.set('email', email, { path: '/', expires });
    }
  }

  getToken(): any {
    return localStorage.getItem('token');
  }

  isAuthenticated(): boolean {
    return this.getToken() !== null;
  }

  get isLoggedIn() {
    return this.loggedIn.asObservable();
  }

  get isRecompileNeeded() {
    return this.shouldRecompile.asObservable();
  }

  checkLoginUsr(userId): Observable<any> {
    return this.http
      .get<any>(`${this.apiUrl}/api/v1/users/searchrole/${userId}`)
      .pipe(
        retry({ delay: 2000, count: 3 }), // Retry with 2-second delay, 3 times max
        catchError((error) => {
          return throwError(() => new Error(error));
        })
      );
    // const httpData: HTTP_REQ = {
    //   url: api/v1/users/searchrole/${userId},
    // };
    // return this.apiRxService.get(httpData);
  }
}
