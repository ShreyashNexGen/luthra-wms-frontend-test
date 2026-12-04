import { Component, inject, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { MatCard } from '@angular/material/card';
import { NotificationsStore } from '../core/signal-stores/notifications-store.service';

@Component({
    selector: 'app-dashboard',
    templateUrl: './dashboard.component.html',
    styleUrls: ['./dashboard.component.scss'],
    imports: [MatCard]
})
export class DashboardComponent implements OnInit {
  private notificationsStore = inject(NotificationsStore);
  username: any;
  constructor(private titleService: Title) {
    this.username = localStorage.getItem('decodedName');
    
  }
  ngOnInit(){
    this.titleService.setTitle( `${'ERP-Welcome ' + this.username}` );
    // location.reload();
  }

  /*notify() {
    const msg = {
      id: '123',
      message: 'Operation completed',
      type: 'success' as 'success', // 👈 assert literal type
      timestamp: Date.now(),
      readStatus: false
    };    
    this.notificationsStore.addNotification(msg);
  }*/

  addSuccessMessage() {
    this.notificationsStore.addNotification('Operation completed successfully!', 'success');
  }

  addErrorMessage() {
    this.notificationsStore.addNotification('An error occurred.', 'error');
  }

  clearAll() {
    this.notificationsStore.removeNotificationAll();
  }

}