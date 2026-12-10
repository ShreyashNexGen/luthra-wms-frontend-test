import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { Material, MaterialService } from '@core/services/auth/material.service';

import { BreadcrumbHeaderComponent, BreadcrumbItem } from '@shared/breadcrumb-header/breadcrumb-header.component';
@Component({
  selector: 'app-material-view',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    BreadcrumbHeaderComponent,
  ],
  templateUrl: './material-view.component.html',
  styleUrls: ['./material-view.component.scss'],
})
export class MaterialViewComponent implements OnInit {
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', icon: 'home', onClick: () => this.onBack() },
    { label: 'Material', onClick: () => this.onBack() },
    { label: 'Overview', active: true },
  ];
  matId!: number;
  material: Material | null = null;
  loading = true;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private materialService: MaterialService,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.matId = Number(this.route.snapshot.paramMap.get('id'));
    this.materialService.getMaterialById(this.matId).subscribe({
      next: (data) => {
        this.material = data;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.snackBar.open('Failed to load material', 'Close', { duration: 3000 });
        this.router.navigate(['/master/material']);
      },
    });
  }

  onEdit(): void {
    this.router.navigate(['/master/material', this.matId, 'edit']);
  }

  onBack(): void {
    this.router.navigate(['/master/material']);
  }
}