import {
  animate,
  keyframes,
  style,
  transition,
  trigger,
} from '@angular/animations';
import {
  Component,
  Output,
  EventEmitter,
  HostListener,
  Input,
  ChangeDetectorRef,
  inject,
  signal,
  computed, DoCheck, OnInit, OnDestroy,
} from '@angular/core';

import { Router, RouterLinkActive, RouterLink } from '@angular/router';
import { fadeInOut, INavbarData } from './helper';
import { navbarData } from './nav-data';
import { AuthService } from '@core/services/auth/auth.service';
import { PROFILE } from '@models/auth';
import { Subscription } from 'rxjs';

// SAVE TOKEN TO COOKIES
import { CookieService } from 'ngx-cookie-service';
import Swal from 'sweetalert2';
import { CommonModule, NgClass } from '@angular/common';
import { SublevelMenuComponent } from './sublevel-menu.component';
import { MatMenuTrigger, MatMenu } from '@angular/material/menu';
import { MatIcon } from '@angular/material/icon';
import { MatBadge } from '@angular/material/badge';

import { NotificationsStore } from '@core/signal-stores/notifications-store.service';
import { NotificationListComponent } from '@core/components/notification/notification-list.component';

interface SideNavToggle {
  screenWidth: number;
  collapsed: boolean;
}

@Component({
    selector: 'app-sidenav',
    templateUrl: './sidenav.component.html',
    styleUrls: ['./sidenav.component.scss'],
    animations: [
        fadeInOut,
        trigger('rotate', [
            transition(':enter', [
                animate('1000ms', keyframes([
                    style({ transform: 'rotate(0deg)', offset: '0' }),
                    style({ transform: 'rotate(2turn)', offset: '1' }),
                ])),
            ]),
        ]),
    ],
    imports: [CommonModule, NgClass, RouterLinkActive, RouterLink, SublevelMenuComponent, MatMenuTrigger, MatMenu, MatIcon, MatBadge, NotificationListComponent]
})
export class SidenavComponent implements DoCheck, OnInit, OnDestroy {
  @Output() onToggleSideNav = new EventEmitter<SideNavToggle>();
  @Input() loggedIn: boolean;

  readonly notificationsStore = inject(NotificationsStore);

  collapsed = false;
  screenWidth = 0;
  navData = navbarData;
  multiple = false;
  isAdmin = false;
  subscriptions: Subscription[] = [];

  @HostListener('window:resize', ['$event'])
  onResize(event: any) {
    this.screenWidth = window.innerWidth;
    if (this.screenWidth <= 768) {
      this.collapsed = false;
      this.onToggleSideNav.emit({
        collapsed: this.collapsed,
        screenWidth: this.screenWidth,
      });
    }
  }
  number = 100;
  constructor(
    public router: Router,
    private authService: AuthService,
    private cookieService: CookieService,

  
  ) {}
  public username: any;
  private userId: any;
  octalId: string;
  toOctal(num: number): string {
    return num.toString(8);
  }
  ngDoCheck(): void {
    this.username = localStorage.getItem('decodedName');
    this.userId = localStorage.getItem('decodedId');
    if (this.userId) {
      const octalValue = this.toOctal(this.userId); // Convert userId to octal

      // Pad the octal value with leading zeros depending on its length
      this.octalId = octalValue.padStart(4, '0'); // Pad to 4 digits (0001, 0010, etc.)
    }
  }

  onUserLogin() {
    this.router.navigate(['/']);
  }

  async ngOnInit(): Promise<void> {
    this.subscriptions.push(
      this.authService.isLoggedIn.subscribe((loggedIn: boolean) => {
        this.loggedIn = loggedIn;
        if (loggedIn) {
          this.onUserLogin();
        }
      })
    );

    this.subscriptions.push(
      this.authService.isRecompileNeeded.subscribe((recompile: string) => {
        if (recompile === 'all' || localStorage.getItem('all') === '1') {
          this.isAdmin = true;
        }
        if (recompile === 'no' || localStorage.getItem('all') === '0') {
          this.isAdmin = false;
        }
      })
    );
    if (this.authService.isAuthenticated()) {
      this.screenWidth = window.innerWidth;
      this.currentUser = this.authService.userProfile();
    }
    // this.getTicketStatus()
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((sub) => sub.unsubscribe());
  }

  toggleCollapse(): void {
    this.collapsed = !this.collapsed;
    this.onToggleSideNav.emit({
      collapsed: this.collapsed,
      screenWidth: this.screenWidth,
    });
  }

  closeSidenav(): void {
    this.collapsed = false;
    this.onToggleSideNav.emit({
      collapsed: this.collapsed,
      screenWidth: this.screenWidth,
    });
  }

  handleClick(item: INavbarData): void {
    this.shrinkItems(item);
    item.expanded = !item.expanded;
    if (!item.expanded) {
      this.collapseChildren(item);
    }
  }

  getActiveClass(data: INavbarData): string {
    return this.router.url.includes(data.routeLink) ? 'active' : '';
  }

  shrinkItems(item: INavbarData): void {
    if (!this.multiple) {
      for (const modelItem of this.navData) {
        if (item !== modelItem && modelItem.expanded) {
          modelItem.expanded = false;
          this.collapseChildren(modelItem);
        }
      }
    }
  }

  private collapseChildren(item: INavbarData): void {
    if (!item.items?.length) return;
    for (const child of item.items) {
      child.expanded = false;
      this.collapseChildren(child);
    }
  }

  searchTerm = '';

  public tokenValue;

  currentUser!: Promise<PROFILE | null>;

  logOut() {
    Swal.fire({
      icon: 'info',
      title: 'Logged Out',
      text: 'You have successfully logged out.',
      showConfirmButton: false,
      timer: 2000, // Automatically close after 2 seconds
    });
    this.authService.logOut();
    sessionStorage.clear();
    localStorage.clear();
    this.cookieService.deleteAll();
    localStorage.removeItem('token');
    localStorage.removeItem('decodedName');
    localStorage.removeItem('decodedId');
    localStorage.removeItem('authToken');
    localStorage.removeItem('email');
    localStorage.removeItem('attendancedata');
    localStorage.removeItem('all');
    this.userId = null;
    this.username = null;
  }

  isAuthenticated(): boolean {
    return this.authService.isAuthenticated();
  }

  getInitials(): string {
    const nameParts = this.username.split(' ');
    let initials = '';

    nameParts.forEach((part) => {
      if (part && part.length > 0) {
        initials += part[0].toUpperCase(); // Get the first letter and capitalize
      }
    });

    return initials;
  }

  myDocuments() {}
  ticketAssignedData;
  ticketRaisedByData;
  // getTicketStatus() {
  //   this.ticketService
  //     .getTickets(Number(localStorage.getItem('decodedId')))
  //     .subscribe((data) => {
  //       this.ticketAssignedData = data.ticketCountAssigned;
  //       this.ticketRaisedByData = data.ticketCountsRaisedBy;
  //       console.log(data, 'data');
  //     });
  // }


  // Signal to control the visibility of the notification popup
  showNotifications = signal(false);

  // Corrected: Computed signal for unread notifications count
  // Access the signal's value directly by calling it (e.g., this.notificationsStore.notifications())
  unreadCount = computed(() =>
    this.notificationsStore.notifications().filter(n => !n.readStatus).length
  );


  toggleNotifications() {
    this.showNotifications.update(value => !value);
    console.log('this.showNotifications:',this.showNotifications)
  }
}
