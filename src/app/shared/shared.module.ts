import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

// ANGULAR FORM MODULES
import {FormsModule, ReactiveFormsModule } from '@angular/forms';
// SHARED ANGULAR MATERIAL MODULES
import { MatButtonModule } from '@angular/material/button';
// import { MatInputModule } from '@angular/material/input';
import {  MatCardModule } from '@angular/material/card';
// import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import {MatExpansionModule} from '@angular/material/expansion';
import { MatSidenavModule } from '@angular/material/sidenav';
import {MatListModule} from '@angular/material/list';
// import { FileUploaderComponent } from './components/file-uploader/file-uploader.component';
import { MatTableModule } from '@angular/material/table';

import { MatGridListModule } from '@angular/material/grid-list';
import { MatOptionModule } from '@angular/material/core';
import { MatSelectModule } from '@angular/material/select';
import {MatPaginatorModule } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';

import {MatInputModule} from '@angular/material/input';
import {MatFormFieldModule} from '@angular/material/form-field';

@NgModule({
    imports: [CommonModule,
        MatTableModule,
        ReactiveFormsModule,
        MatCardModule,
        MatListModule,
        MatButtonModule,
        MatInputModule,
        MatFormFieldModule,
        MatIconModule,
        MatExpansionModule,
        MatSidenavModule,
        MatCardModule,
        MatButtonModule,
        MatGridListModule,
        MatOptionModule,
        MatSelectModule,
        MatPaginatorModule,
        MatSortModule,
        FormsModule],// FileUploaderComponent],
    exports: [
        // FORM MODULES
        MatTableModule,
        ReactiveFormsModule,
        // ANGULAR MATERIAL MODULES
        MatButtonModule,
        MatCardModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        MatExpansionModule,
        MatSidenavModule,
        MatListModule,
        MatButtonModule
    ],
})
export class SharedModule {}
