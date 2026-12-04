import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Users, serachUserDto } from '@models/auth/users.model';
import { Observable } from 'rxjs';
import { ApiService } from '../common';
import { GlobalDataService } from '../common';
import { SnackMessageService } from '../notifcation';
import { HTTP_REQ } from '../../../models/common';
import { CookieService } from 'ngx-cookie-service';
import { Router } from '@angular/router';
import { ADDUSERS } from '@models/auth/users.model';

import { CoreService } from '@core/core.service';
import { environment } from '@environments/environment';
// let userData;

@Injectable({
  providedIn: 'root',
})
export class UsersService {
  private readonly apiUrl = environment.apiUrl;

  constructor(
    private apiService: ApiService,
    private snackMessage: SnackMessageService,
    private HttpClient: HttpClient,
    private _coreService: CoreService
  ) {}

  async getUsers(datas: any, item: any): Promise<any> {
    const payloadData = { name: item };
    const httpData: HTTP_REQ = {
      url: 'api/v1/users',
      body: payloadData,
      params: {
        page: datas.page.toString(),
        limit: datas.limit.toString(),
      },
    };
    const { success, error, data } = await this.apiService.post(httpData);
    if (success && data) {
      const userList: Users[] = data;
      return userList;
    } else {
      this.snackMessage.show({
        message: error?.message || 'Failure during get user list',
      });
      return [];
    }
  }
  async filterUser(datas: any, filterData: any): Promise<any> {
    const filData = { name: filterData };
    const httpData: HTTP_REQ = {
      url: 'api/v1/users/search',
      body: filData,
      params: {
        page: datas.page.toString(),
        limit: datas.limit.toString(),
      },
    };
    const { success, error, data } = await this.apiService.post(httpData);
    if (success && data) {
      const userList: Users[] = data;
      return userList;
    } else {
      this.snackMessage.show({
        message: error?.message || 'Failure during get user list',
      });
      return [];
    }
  }
  async checkLoginUser(id: any) {
    const httpData: HTTP_REQ = {
      url: `api/v1/users/searchrole/${id}`,
    };
    const { success, error, data } = await this.apiService.get(httpData);
    if (success) {
      return data;
    } else {
      this.snackMessage.show({
        message: error?.message || 'Failure during serach order data',
      });
      return { success: false, user: data };
    }
  }

  async getActiveUsers(): Promise<any> {
    const httpData: HTTP_REQ = { url: 'api/v1/users/active' };
    const { success, error, data } = await this.apiService.get(httpData);
    if (success && data) {
      const userList = data;
      return userList;
    } else {
      this.snackMessage.show({
        message: error?.message || 'Failure during get user list',
      });
      return [];
    }
  }

  getActiveUser(): Observable<any> {
    return this.HttpClient.get(`${this.apiUrl}/api/v1/users/active`);
  }
  getAllUsers(): Observable<any> {
    return this.HttpClient.get(`${this.apiUrl}/api/v1/users/alluser`);
  }

  addUser(formData: ADDUSERS): Promise<void> {
    return new Promise((resolve, reject) => {
      const postData = {
        email: formData.email,
        username: formData.username,
        name: formData.name,
        mobile: formData.mobile,
        password: formData.password,
      };

      const httpData: HTTP_REQ = {
        url: 'api/v1/users/register',
        body: postData,
      };

      this.apiService
        .post(httpData)
        .then(({ success, data, error }) => {
          if (success) {
            this._coreService.openSnackBar('Employee added successfully');
            this.snackMessage.show({ message: 'User added successfully' });
            resolve();
          } else {
            console.error('Error Object:', error); // Log the error object for debugging

            let errorMessage = 'Failure during add user';
            if (error) {
              if (typeof error.message === 'string') {
                errorMessage = error.message;
              } else if (
                error.message &&
                typeof error.message.message === 'string'
              ) {
                errorMessage = error.message.message; // Extract the actual error string
              } else {
                errorMessage = JSON.stringify(error); // Fallback to prevent [object Object]
              }
            }

            this.snackMessage.show({ message: errorMessage });
            reject(errorMessage);
          }
        })
        .catch((err) => {
          console.error('API call failed:', err);

          let errorMessage =
            'An unexpected error occurred. Please try again later.';
          if (err) {
            if (typeof err.message === 'string') {
              errorMessage = err.message;
            } else if (err.message && typeof err.message.message === 'string') {
              errorMessage = err.message.message;
            } else {
              errorMessage = JSON.stringify(err);
            }
          }

          this.snackMessage.show({ message: errorMessage });
          reject(errorMessage);
        });
    });
  }

  async updateUser(id: any, formData: ADDUSERS) {
    const postData = {
      email: formData.email,
      username: formData.username,
      name: formData.name,
      mobile: formData.mobile,
      isActive: formData.isActive,
    };

    const httpData: HTTP_REQ = { url: `api/v1/users/${id}`, body: postData };
    const { success, data, error } = await this.apiService.patch(httpData);
    const userError = data;
    if (success) {
      this.snackMessage.show({
        message: 'Employee Details updated successfully',
      });
    } else if (userError.status == '406') {
      this.snackMessage.show({
        message:
          error?.message ||
          'Failure during add user, Please choose another username',
      });
    } else {
      this.snackMessage.show({
        message: error?.message || 'Failure during updating user',
      });
    }
  }

  async updatePWd(id: any, password: any) {
    const httpData: HTTP_REQ = {
      url: `api/v1/users/resetpassword/${id}`,
      body: password,
    };
    const { success, data, error } = await this.apiService.patch(httpData);
    const userError = data;
    if (success) {
      this.snackMessage.show({
        message: 'User added successfully',
      });
    } else if (userError.status == '406') {
      this.snackMessage.show({
        message:
          error?.message ||
          'Failure during add user, Please choose another username',
      });
    } else {
      this.snackMessage.show({
        message: error?.message || 'Failure during add user',
      });
    }
  }

  async deleteUser(userName: ADDUSERS) {
    const httpData: HTTP_REQ = {
      url: `api/v1/users/${userName.username}`,
    };
    const { success, error, data } = await this.apiService.delete(httpData);
    if (success) {
      const deleteUser: ADDUSERS[] = data;
      return { success: true, deleteUser };
    } else {
      this.snackMessage.show({
        message: error?.message || 'Failure during delete user',
      });
      return { success: false, user: data };
    }
  }

  getUserById(id: number): Observable<any> {
    return this.HttpClient.get(`${this.apiUrl}/api/v1/users/id/${id}`);
  }

  searchUser(payload: serachUserDto): Observable<any> {
    return this.HttpClient.post(`${this.apiUrl}/api/v1/users/search`, payload);
  }
}
