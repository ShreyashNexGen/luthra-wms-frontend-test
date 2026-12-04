// src/app/store/notifications.store.ts
import { patchState, signalStore, withState, withMethods } from '@ngrx/signals';

export interface Notification {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
  timestamp: number | any;
  readStatus: boolean;
}

interface NotificationsState {
  notifications: Notification[];
  nextId: number;
}

const initialState: NotificationsState = {
  notifications: [],
  nextId: 1,
};

export const NotificationsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store) => ({
    addNotification(message: string, type: 'success' | 'error' | 'info') {
      const newNotification: Notification = {
        id: store.nextId(),
        message,
        type,
        timestamp: Date.now(),
        readStatus: false,
      };

      patchState(store, (state) => ({
        notifications: [...state.notifications, newNotification],
        nextId: state.nextId + 1,
      }));
    },
    markAsRead(id: number) {
      patchState(store, (state) => ({
        notifications: state.notifications.map((n) =>
          n.id === id ? { ...n, readStatus: true } : n
        ),
      }));
    },
    removeNotification(id: number) {
      patchState(store, (state) => ({
        notifications: state.notifications.filter((n) => n.id !== id),
      }));
    },
    removeNotificationAll() {
      patchState(store, () => ({
        notifications: [],
        nextId: 1,
      }));
    },
  }))
);