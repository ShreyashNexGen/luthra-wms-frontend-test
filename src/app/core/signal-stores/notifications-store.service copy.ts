import { patchState, signalStore, withState, withMethods } from '@ngrx/signals';

interface Notification {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
  timestamp: number | any;
  readStatus: boolean;
}

interface NotificationsState {
  notifications: Notification[];
}

const initialState: NotificationsState = {
  notifications: [],
};


export const NotificationsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store) => ({
    addNotification(notification: Notification) {
      patchState(store, (state) => ({
        notifications: [...state.notifications, notification],
      }));
    },
    markAsRead(id: string) {
      patchState(store, (state) => ({
        notifications: state.notifications.map((n) =>
          n.id === id ? { ...n, readStatus: true } : n
        ),
      }));
    },
    removeNotification(id: string) {
      patchState(store, (state) => ({
        notifications: state.notifications.filter((n) => n.id !== id),
      }));
    },

    removeNotificationAll() {
      patchState(store, () => ({
        notifications: [],
      }));
    },
  }))
);