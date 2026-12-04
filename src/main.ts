import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

/**
 * @description
 * This is the entry point of your Angular standalone application.
 * It uses `bootstrapApplication` to bootstrap the root `AppComponent`
 * with the configuration defined in `appConfig`.
 */
bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));
