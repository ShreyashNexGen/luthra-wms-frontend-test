import { signalStore, withState, withMethods } from '@ngrx/signals';
import type { WritableSignal } from '@angular/core';

interface ThemeState {
  isDarkMode: boolean;
}

export const ThemeStore = signalStore(
  { providedIn: 'root' },

  withState<ThemeState>({
    isDarkMode: false,
  }),

  withMethods((store) => ({
    loadDarkModePreference(): void {
      const stored = localStorage?.getItem('darkMode');
      const isDark = stored === 'true';
      // Update using writable signal from the STATE_SOURCE
      store[Symbol.for('STATE_SOURCE')].isDarkMode.set(isDark);
      this.applyThemeClass(isDark);
    },

    toggleDarkMode(): void {
      // Access the writable signal from the STATE_SOURCE
      const writableIsDark: WritableSignal<boolean> = store[Symbol.for('STATE_SOURCE')].isDarkMode;
      const newMode = !writableIsDark();
      localStorage?.setItem('darkMode', newMode.toString());
      writableIsDark.set(newMode);
      this.applyThemeClass(newMode);
    },

    applyThemeClass(isDark: boolean): void {
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', isDark);
      }
    }
  }))
);

export type ThemeStoreType = InstanceType<typeof ThemeStore>;
