import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
    selector: 'app-error-pages',
    templateUrl: './error-pages.component.html',
    styleUrls: ['./error-pages.component.scss'],
    imports: [RouterOutlet]
})
export class ErrorPagesComponent implements OnInit {

  constructor() { }

  ngOnInit(): void {
  }

}
