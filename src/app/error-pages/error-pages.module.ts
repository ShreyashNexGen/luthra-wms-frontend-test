import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ErrorPagesRoutingModule } from './error-pages-routing.module';
// WRAPPER
import { ErrorPagesComponent } from './error-pages.component';
// PAGES
import { ForbiddenPage, NotfoundPage } from './contents';

@NgModule({
    imports: [CommonModule, ErrorPagesRoutingModule, ErrorPagesComponent, ForbiddenPage, NotfoundPage],
})
export class ErrorPagesModule {}
