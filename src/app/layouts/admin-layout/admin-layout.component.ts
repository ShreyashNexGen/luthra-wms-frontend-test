import { Component, HostListener, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, RouterOutlet } from '@angular/router';
import { SidenavComponent } from '../sidenav/sidenav.component';
import { BodyComponent } from '../body/body.component';

interface SideNavToggle {
  screenWidth: number;
  collapsed: boolean;
}

/**
 * @description
 * AdminLayoutComponent serves as the dedicated layout for administrator-specific routes.
 * It might feature a different header, a more extensive admin-focused sidebar, and specific
 * branding for the admin panel.
 * The <router-outlet> within its template will render the content of the admin child routes
 * (e.g., AdminFilesComponent, RoleAndPermissionComponent).
 *
 * This component is marked as standalone.
 */
@Component({
  selector: 'app-admin-layout',
  standalone: true, // Mark as standalone
  imports: [CommonModule, RouterModule, SidenavComponent, BodyComponent], // Import necessary modules
  template: `
    <div>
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
  styleUrls: ['./admin-layout.component.scss'] // You can add specific styles here
})
export class AdminLayoutComponent implements OnInit {
  // Add any logic needed for the admin layout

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
  }
}
