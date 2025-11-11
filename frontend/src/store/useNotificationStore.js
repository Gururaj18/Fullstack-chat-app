import { create } from "zustand";

export const useNotificationStore = create((set, get) => ({
  notifications: {},
  unreadCounts: {},

  addNotification: (userId, notification) => {
    set((state) => ({
      notifications: {
        ...state.notifications,
        [userId]: [...(state.notifications[userId] || []), notification],
      },
    }));
  },

  clearNotifications: (userId) => {
    set((state) => ({
      notifications: {
        ...state.notifications,
        [userId]: [],
      },
      unreadCounts: {
        ...state.unreadCounts,
        [userId]: 0,
      },
    }));
  },

  removeNotification: (userId, notificationId) => {
    set((state) => ({
      notifications: {
        ...state.notifications,
        [userId]: state.notifications[userId].filter((n) => n.messageId !== notificationId),
      },
    }));
  },

  setUnreadCount: (userId, count) => {
    set((state) => ({
      unreadCounts: {
        ...state.unreadCounts,
        [userId]: count,
      },
    }));
  },

  incrementUnreadCount: (userId) => {
    set((state) => ({
      unreadCounts: {
        ...state.unreadCounts,
        [userId]: (state.unreadCounts[userId] || 0) + 1,
      },
    }));
  },

  decrementUnreadCount: (userId) => {
    set((state) => ({
      unreadCounts: {
        ...state.unreadCounts,
        [userId]: Math.max(0, (state.unreadCounts[userId] || 0) - 1),
      },
    }));
  },

  getNotifications: (userId) => get().notifications[userId] || [],

  getUnreadCount: (userId) => get().unreadCounts[userId] || 0,
}));
