import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@environments/environment';
@Injectable({
  providedIn: 'root'
})
export class RoleService {
  private readonly apiUrl = environment.apiUrl;            
  constructor(private HttpClient:HttpClient) { }

  getRole():Observable<any>{
    return this.HttpClient.get(`${this.apiUrl}/api/v1/roles`)
  }

  getActivityGroup():Observable<any>{
    return this.HttpClient.get(`${this.apiUrl}/api/v1/activitygroup`)
  }

  addRole(data:any):Observable<any>{
    return this.HttpClient.post(`${this.apiUrl}/api/v1/roles`,data)
  }

  getRoleById(id:number):Observable<any>{
    return this.HttpClient.get(`${this.apiUrl}/api/v1/roles/${id}`)
  }

  updateRole(id:number,data:any):Observable<any>{
    return this.HttpClient.patch(`${this.apiUrl}/api/v1/roles/${id}`,data)
  }
  updateUserRole(id:number,data:any):Observable<any>{
    return this.HttpClient.patch(`${this.apiUrl}/api/v1/users/assignrole/${id}`,data)
  }

  deleteRole(id:number):Observable<any>{
    return this.HttpClient.delete(`${this.apiUrl}/api/v1/roles/${id}`)
  }
}
