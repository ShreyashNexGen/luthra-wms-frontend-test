import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';

/**
 * @description
 * AuthLayoutComponent provides a simple, minimal layout for authentication pages
 * (e.g., login, register). It typically doesn't include a full navigation or sidebar.
 *
 * This component is marked as standalone.
 */
@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet],
  template: `
    <div class="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-500 to-indigo-600 font-inter">
      <div class="bg-white p-8 rounded-lg shadow-xl w-full max-w-md">
        <h2 class="text-3xl font-bold text-center text-gray-800 mb-6">Welcome</h2>
        <!-- The router-outlet is where auth child routes (login/register) will be rendered -->
        <router-outlet></router-outlet>
      </div>
    </div>
  `,
  styleUrls: ['./auth-layout.component.scss']
})
export class AuthLayoutComponent { }
