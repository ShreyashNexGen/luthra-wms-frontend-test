import { Component, Input, OnInit, computed, inject, signal } from '@angular/core';
// SERVICES
import { AuthService } from '@core/services/auth/auth.service';
// MODELS
import { PROFILE } from '@models/auth';
// SAVE TOKEN TO COOKIES
import { CookieService } from 'ngx-cookie-service';
import { NgIf, AsyncPipe } from '@angular/common';
import { MatIconButton, MatButton } from '@angular/material/button';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { MatMenuTrigger, MatMenu, MatMenuItem } from '@angular/material/menu';
import { NotificationsStore } from '@core/signal-stores/notifications-store.service';
import { NotificationListComponent } from '@core/components/notification/notification-list.component';

@Component({
    selector: 'app-header',
    templateUrl: './header.component.html',
    styleUrls: ['./header.component.scss'],
    imports: [NgIf, MatIconButton, MatTooltip, RouterLink, MatIcon, MatMenuTrigger, MatMenu, MatMenuItem, MatButton, AsyncPipe, NotificationListComponent]
})
export class HeaderComponent implements OnInit {
  readonly notificationsStore = inject(NotificationsStore);

  @Input() loggedIn: boolean;
  searchTerm = '';

  public username;
  public tokenValue;
  // onSearch() {}

  currentUser!: Promise<PROFILE | null>;
  constructor(
    private authService: AuthService,
    private cookieService: CookieService
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.userProfile();
    localStorage.getItem('decodedName');
    this.username = localStorage.getItem('decodedName');
  }
  logOut() {
    this.authService.logOut();
    localStorage.removeItem('token');
    localStorage.removeItem('decodedName');
    localStorage.removeItem('decodedId');
    localStorage.removeItem('authToken');
    localStorage.removeItem('email');
    localStorage.removeItem('clientId');
  }

  isAuthenticated(): boolean {
    return this.authService.isAuthenticated();
  }


  // Signal to control the visibility of the notification popup
  showNotifications = signal(false);

  // Corrected: Computed signal for unread notifications count
  // Access the signal's value directly by calling it (e.g., this.notificationsStore.notifications())
  unreadCount = computed(() =>
    this.notificationsStore.notifications().filter(n => !n.readStatus).length
  );


  toggleNotifications() {
    this.showNotifications.update(value => !value);
  }
}
