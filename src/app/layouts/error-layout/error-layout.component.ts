import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, RouterOutlet } from '@angular/router'; // Import RouterModule for the "Go to Home" link

/**
 * @description
 * ErrorLayoutComponent provides a simple layout for error pages (e.g., 404 Not Found).
 * It's designed to be distinct from the main application layout.
 *
 * This component is marked as standalone.
 */
@Component({
  selector: 'app-error-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterOutlet], // Import RouterModule for routerLink
  template: `
    <div class="flex items-center justify-center min-h-screen bg-red-100 font-inter">
      <div class="text-center p-8 rounded-lg shadow-xl bg-white">
        <h1 class="text-6xl font-bold text-red-600 mb-4">Oops!</h1>
        <!-- The router-outlet is where error child routes (e.g., NotFoundComponent) will be rendered -->
        <router-outlet></router-outlet>
        <p class="mt-6 text-gray-600">Something went wrong.</p>
        <a routerLink="/" class="mt-4 inline-block bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-md transition-colors">Go to Home</a>
      </div>
    </div>
  `,
  styleUrls: ['./error-layout.component.scss']
})
export class ErrorLayoutComponent { }
