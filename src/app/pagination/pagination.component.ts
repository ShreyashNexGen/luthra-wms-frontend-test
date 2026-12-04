import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { MatIconButton, MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { NgClass } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

@Component({
    selector: 'app-pagination',
    templateUrl: './pagination.component.html',
    styleUrls: ['./pagination.component.scss'],
    imports: [MatIconButton, MatIcon, MatButton, NgClass, ReactiveFormsModule, FormsModule]
})
export class PaginationComponent implements OnInit {
  @Input() currentPage = 1;
  @Input() lastPage = 1;
  @Input() message = '';
  @Output() pageChanged = new EventEmitter<number>();
  pageInput: number;

  constructor() {}

  ngOnInit() {
  }

  getStartPoint(): number {
    return Math.max(1, this.currentPage - 1);
  }

  getEndPoint(): number {
    return Math.min(this.currentPage + 1, this.lastPage - 1);
  }

  onPageChange(page: number): void {
    if (page >= 1 && page <= this.lastPage) {
      this.pageChanged.emit(page);
    }
  }

  goToPage(): void {
    const goInput = document.getElementById('goInput') as HTMLInputElement;
    goInput.value = '';
    if (this.pageInput >= 1 && this.pageInput <= this.lastPage) {
      this.onPageChange(this.pageInput);
    }
  }

  range(start: number, end: number): number[] {
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }
}
