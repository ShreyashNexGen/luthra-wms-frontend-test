import { Component, OnInit } from '@angular/core';
import { MatCard, MatCardContent } from '@angular/material/card';
import { RouterOutlet } from '@angular/router';

@Component({
    selector: 'app-auth',
    templateUrl: './auth.component.html',
    styleUrls: ['./auth.component.scss'],
    imports: [MatCard, MatCardContent, RouterOutlet]
})
export class AuthComponent implements OnInit {

  constructor() { 
    const token = localStorage.getItem('token');

    if (token) {
      localStorage.removeItem('token');
    }
  }

  ngOnInit() {
    localStorage.removeItem('token');
  }

}
