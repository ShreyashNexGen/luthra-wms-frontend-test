import { NgModule, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
// SHARED MODULE
import { SharedModule } from '../shared/shared.module';

import { AuthRoutingModule } from './auth-routing.module';
// AUTH LAYOUT
import { AuthComponent } from './auth.component';
// AUTH PAGES
import { LoginPage, RegisterPage } from './contents';
@NgModule({
    imports: [CommonModule, SharedModule, AuthRoutingModule, AuthComponent, LoginPage, RegisterPage],
})
export class AuthModule implements OnInit{
  constructor(
   
  ) {
    const token = localStorage.getItem('token');

    if (token) {
      localStorage.removeItem('token');
    }
  }

  ngOnInit() {
    localStorage.removeItem('token');
  }
}
