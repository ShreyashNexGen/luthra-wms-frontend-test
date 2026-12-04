// src/app/components/notification-list/notification-list.component.ts
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common'; // Import CommonModule
import { NotificationsStore, Notification } from '../../signal-stores/notifications-store.service';

@Component({
  selector: 'app-notification-list',
  standalone: true,
  imports: [CommonModule], // Add CommonModule here
  template: `
    <div class="notification-popup">
      <div *ngIf="notifications().length === 0" class="no-notifications">
        No new notifications.
      </div>
      <ul *ngIf="notifications().length > 0" class="notification-items">
        <li *ngFor="let notification of notifications()"
            [class.read]="notification.readStatus"
            class="notification-item">
          <div class="message-content">
            <span class="type-icon" [ngClass]="notification.type"></span>
            <p>{{ notification.message }}</p>
          </div>
          <div class="actions">
            <button *ngIf="!notification.readStatus" (click)="markAsRead(notification.id)">Mark as Read</button>
            <button (click)="removeNotification(notification.id)">Dismiss</button>
          </div>
        </li>
      </ul>
      <div *ngIf="notifications().length > 0" class="popup-footer">
        <button (click)="removeAllNotifications()">Clear All</button>
      </div>
    </div>
  `,
  styleUrls: ['./notification-list.component.scss']
})
export class NotificationListComponent {
  readonly notificationsStore = inject(NotificationsStore);
  notifications = this.notificationsStore.notifications;

  markAsRead(id: number) {
    this.notificationsStore.markAsRead(id);
  }

  removeNotification(id: number) {
    this.notificationsStore.removeNotification(id);
  }

  removeAllNotifications() {
    this.notificationsStore.removeNotificationAll();
  }
}