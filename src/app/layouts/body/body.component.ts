import { Component, Input } from '@angular/core';
import { AuthService } from '@core/services/auth/auth.service';
import { NgClass } from '@angular/common';
import { RouterOutlet } from '@angular/router';

@Component({
    selector: 'app-body',
    templateUrl: './body.component.html',
    styleUrls: ['./body.component.scss'],
    imports: [NgClass, RouterOutlet]
})
export class BodyComponent {

  @Input() collapsed = false;
  @Input() screenWidth = 0;

  constructor(private authService: AuthService) {}

  getBodyClass(): string {
    let styleClass = '';
    if(this.authService.isAuthenticated() && this.collapsed && this.screenWidth > 768) {
      styleClass = 'body-trimmed';
    } else if(this.authService.isAuthenticated() && this.collapsed && this.screenWidth <= 768 && this.screenWidth > 0) {
      styleClass = 'body-md-screen';
    } else if (this.authService.isAuthenticated() && this.collapsed) {
      styleClass = 'body-trimmed';
    }
    
    return styleClass;
  }

  public dobeforeUnload():void{
    localStorage.removeItem('token');
  }
  
  public doUnload():void{
    this.dobeforeUnload();
  }
  isAuthenticated(): boolean {
    return this.authService.isAuthenticated();
  }
}
