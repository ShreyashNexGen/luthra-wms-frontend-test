import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';

export interface BreadcrumbItem {
  label: string;
  route?: string | any[];
  queryParams?: Record<string, any>;
  icon?: string;
  active?: boolean;
  onClick?: () => void;
}

@Component({
  selector: 'app-breadcrumb-header',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="page-header-wrap">
      <div class="page-header">
        <div class="page-header-left">
          <nav class="breadcrumb-bar" aria-label="breadcrumb">
            <ng-container *ngFor="let item of items; let i = index; let last = last">
              <span class="breadcrumb-sep" *ngIf="i > 0">›</span>
              <div
                class="breadcrumb-pill"
                [class.active]="isItemActive(item, last)"
                [style.cursor]="isClickable(item, last) ? 'pointer' : 'default'"
                (click)="handleItemClick(item, last)">
                <mat-icon *ngIf="item.icon">{{ item.icon }}</mat-icon>
                <span>{{ item.label }}</span>
              </div>
            </ng-container>
            <ng-container *ngIf="tag">
              <span class="breadcrumb-sep">›</span>
              <span class="voucher-tag">{{ tag }}</span>
            </ng-container>
          </nav>
        </div>
        <div class="page-header-right">
          <ng-content></ng-content>
        </div>
      </div>
    </div>
  `,
})
export class BreadcrumbHeaderComponent {
  @Input() items: BreadcrumbItem[] = [];
  @Input() tag?: string;

  constructor(private router: Router) {}

  isItemActive(item: BreadcrumbItem, last: boolean): boolean {
    return item.active ?? (last && !this.tag);
  }

  isClickable(item: BreadcrumbItem, last: boolean): boolean {
    return !this.isItemActive(item, last) && !!(item.route || item.onClick);
  }

  handleItemClick(item: BreadcrumbItem, last: boolean): void {
    if (this.isItemActive(item, last)) return;
    if (item.onClick) {
      item.onClick();
      return;
    }
    if (item.route) {
      const commands = Array.isArray(item.route) ? item.route : [item.route];
      this.router.navigate(commands, item.queryParams ? { queryParams: item.queryParams } : undefined);
    }
  }
}
