import { ApplicationConfig, importProvidersFrom, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations'; // For BrowserAnimationsModule equivalent
import { ServiceWorkerModule, provideServiceWorker } from '@angular/service-worker'; // For ServiceWorker
import { environment } from './../environments/environment'; // Assuming environment file path

import { appRoutes } from './app.routes'; // Your main application routes (from previous Canvas)

// Import all components, directives, and pipes that were previously declared in AppModule
// In a standalone world, components/directives/pipes are imported directly where used,
// or if they are root-level components like AppComponent, they are bootstrapped.
// For shared components/directives/pipes, ensure they are 'standalone: true'
// and imported into the components that use them.
// For this app.config, we mainly focus on root-level providers.

// Core Guards and Services (ensure these are standalone and injectable)
import { LoginGuard, NotLoginGuard, AdminGuard, NotadminGuard } from './core/guards';
import { TranslationService } from './core/services/common/translation.service';
import { DateLocalePipe } from './pipes/date-locale.pipe'; // Pipes are now standalone or imported directly
import { TrimInputDirective } from'./Custom/trim-input.directive'; // Directives are now standalone or imported directly

// Material Modules (often provided via `importProvidersFrom` or individual `provide*` functions if available)
// For `MaterialExampleModule`, assuming it's a custom module grouping Material components,
// you might need to import individual Material modules into standalone components that use them,
// or keep `MaterialExampleModule` as an NgModule and use `importProvidersFrom`.
// For now, listing common material providers.
import { MatFormFieldModule } from '@angular/material/form-field'; // Individual module
import { MatIconModule } from '@angular/material/icon'; // Individual module

// PrimeNG Modules (often provided via `importProvidersFrom` for their modules)
import { TableModule } from 'primeng/table'; // PrimeNG TableModule

// Other third-party modules
import { NgPipesModule } from 'ngx-pipes';
import { FilterPipeModule } from 'ngx-filter-pipe';

// New: Import the ThemeStoreService
import { ThemeStore } from './core/signal-stores/theme-store.service';

// Locale registration (still done globally)
import { LOCALE_ID } from '@angular/core';
import { registerLocaleData, DatePipe } from '@angular/common';
import german from '@angular/common/locales/de';
import { provideStore } from '@ngrx/store';
import { httpInterceptorProviders } from '@core/interceptors';
registerLocaleData(german);

export function getCurrentLanguage(translation: TranslationService) {
  return translation.currentLanguage.code;
}

export const appConfig: ApplicationConfig = {
  providers: [
    // Provide Zone.js change detection (default for Angular 17+)
    provideZoneChangeDetection({ eventCoalescing: true }),
    // Provide the router with your defined application routes
    provideRouter(appRoutes),
    // Provide HTTP client with interceptors (equivalent to HttpClientModule and HttpInterceptors)
    provideHttpClient(withInterceptorsFromDi()),
    // Provide animations (equivalent to BrowserAnimationsModule)
    provideAnimations(),
    // Provide Service Worker (equivalent to ServiceWorkerModule.register)
    provideServiceWorker('ngsw-worker.js', {
        enabled: environment.production,
        registrationStrategy: 'registerWhenStable:30000',
    }),
    httpInterceptorProviders,
    // Provide your guards as services (they should be @Injectable({ providedIn: 'root' }))
    LoginGuard,
    AdminGuard,
    NotLoginGuard,
    NotadminGuard,
    // Provide other services
    TranslationService,
    DatePipe, // DatePipe is a service, not a pipe declaration here
    // New: Provide the ThemeStoreService
    ThemeStore,
    // Provide LOCALE_ID using a factory
    {
        provide: LOCALE_ID,
        useFactory: getCurrentLanguage,
        deps: [TranslationService],
    },
    // --- Third-Party Module Integration for Standalone ---
    // For modules that provide services or configurations, use `importProvidersFrom`.
    // For modules that provide components/directives/pipes, they should be imported
    // directly into the `imports` array of the standalone components that use them.
    // Example for Material modules if they provide global services/configurations
    // If MaterialExampleModule contains providers, use importProvidersFrom:
    // importProvidersFrom(MaterialExampleModule),
    // Otherwise, individual Material components/directives/pipes are imported directly
    // into the standalone components that use them.
    // For Material form fields and icons, they are typically used directly in templates
    // of standalone components, so their modules are imported in the component's `imports` array.
    // Example for PrimeNG TableModule if it provides global services/configurations
    importProvidersFrom(TableModule), // PrimeNG modules often need this for their services/directives
    // Example for ngx-pipes and ngx-filter-pipe if they provide global services/configurations
    // Often, these are used as pipes directly in templates, so their modules would be
    // imported in the `imports` array of the standalone components where they are used.
    // If they have root-level providers, use importProvidersFrom:
    importProvidersFrom(NgPipesModule),
    importProvidersFrom(FilterPipeModule),
    provideStore()
]
};
