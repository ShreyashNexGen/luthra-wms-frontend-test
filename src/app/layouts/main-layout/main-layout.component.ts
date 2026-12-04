import { Component, HostListener, OnInit , inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, RouterOutlet } from '@angular/router';
import { SidenavComponent } from '../sidenav/sidenav.component';
import { BodyComponent } from '../body/body.component';

// Assuming these components are standalone or imported via an NgModule
// You will need to ensure these components are accessible.
// If they are standalone, import them directly:

interface SideNavToggle {
  screenWidth: number;
  collapsed: boolean;
}

/**
 * @description
 * MainLayoutComponent serves as the primary layout for authenticated users.
 * It now integrates the user's existing `app-sidenav` and `app-body` components
 * to manage the overall application layout, including navigation and content area.
 * It also includes dark mode functionality, now managed using Angular Signals.
 *
 * The <router-outlet> within the `app-body` component's template (which is not defined here,
 * but assumed to be present in app-body.component.ts) will render the content of the child routes
 * (e.g., DashboardComponent, UsersComponent).
 *
 * This component is marked as standalone, meaning it doesn't need to be declared in an NgModule.
 */
@Component({
  selector: 'app-main-layout',
  standalone: true, // Mark as standalone
  imports: [
    CommonModule,
    RouterModule,
    SidenavComponent, // Import the Sidenav component
    BodyComponent // Import the Body component
  ],
  template: `
    <div [ngClass]="isDarkMode() ? 'dark-theme' : 'light-theme'">
      <!-- Sidenav component, toggling based on event -->
      <app-sidenav (onToggleSideNav)="onToggleSideNav($event)"></app-sidenav>

      <!-- Body component, receiving collapsed state and screen width -->
      <app-body
        [collapsed]="isSideNavCollapsed()"
        [screenWidth]="screenWidth()"
      >
        <!-- The router-outlet should ideally be within the app-body component's template -->
        <!-- This is a placeholder. Ensure your AppBodyComponent template has a <router-outlet> -->
        <!-- For example, in app-body.component.ts template: <div class="body-content"><router-outlet></router-outlet></div> -->
      </app-body>
    </div>
  `,
  styleUrls: ['./main-layout.component.scss'] // You can add specific styles here
})
export class MainLayoutComponent implements OnInit {  
  // States now managed using Angular Signals
  isDarkMode = signal<boolean>(false);
  isSideNavCollapsed = signal<boolean>(false);
  screenWidth = signal<number>(0);

  // Listen for window resize events to update screenWidth signal
  @HostListener('window:resize', ['$event'])
  onResize(event: Event) {
    this.screenWidth.set(window.innerWidth);
  }

  ngOnInit(): void {
    // Initialize screenWidth signal on component load
    this.screenWidth.set(window.innerWidth);
    // Load dark mode preference from local storage and set the signal
    const storedDarkMode = localStorage.getItem('darkMode');
    this.isDarkMode.set(storedDarkMode === 'true');
  }

  /**
   * Handles the toggle event emitted by the Sidenav component.
   * Updates the collapsed state and screen width signals.
   * @param data The SideNavToggle event data containing screenWidth and collapsed state.
   */
  onToggleSideNav(data: SideNavToggle): void {
    this.isSideNavCollapsed.set(data.collapsed);
    this.screenWidth.set(data.screenWidth);
  }

  /**
   * Toggles the dark mode setting.
   * Updates the isDarkMode signal and persists to local storage.
   */
  toggleDarkMode(): void {
    this.isDarkMode.update(currentMode => !currentMode); // Use update for toggling
    localStorage.setItem('darkMode', this.isDarkMode().toString());
    // You might also add/remove a 'dark' class from the document body or html element
    // document.documentElement.classList.toggle('dark', this.isDarkMode());
  }
}
