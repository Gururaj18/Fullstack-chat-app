import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "./useAuthStore";
import { useNotificationStore } from "./useNotificationStore";

export const useChatStore = create((set, get) => ({
  messages: [],
  users: [],
  selectedUser: null,
  isUsersLoading: false,
  isMessagesLoading: false,

  getUsers: async () => {
    set({ isUsersLoading: true });
    try {
      const res = await axiosInstance.get("/messages/users");
      set({ users: res.data });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isUsersLoading: false });
    }
  },

  getMessages: async (userId) => {
    set({ isMessagesLoading: true });
    try {
      const res = await axiosInstance.get(`/messages/${userId}`);
      set({ messages: res.data });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isMessagesLoading: false });
    }
  },

  sendMessage: async (messageData) => {
    const { selectedUser, messages } = get();
    try {
      const res = await axiosInstance.post(`/messages/send/${selectedUser._id}`, messageData);
      set({ messages: [...messages, res.data] });
    } catch (error) {
      toast.error(error.response.data.message);
    }
  },

  markMessageAsRead: async (messageId) => {
    try {
      await axiosInstance.put(`/messages/${messageId}/read`);
      
      const { selectedUser } = get();
      const { messages } = get();
      
      set({
        messages: messages.map((msg) =>
          msg._id === messageId ? { ...msg, isRead: true } : msg
        ),
      });

      useNotificationStore.getState().decrementUnreadCount(selectedUser._id);
    } catch (error) {
      console.error("Error marking message as read:", error);
    }
  },

  subscribeToMessages: () => {
    const { selectedUser } = get();
    if (!selectedUser) return;

    const socket = useAuthStore.getState().socket;

    socket.on("newMessage", (newMessage) => {
      const isMessageSentFromSelectedUser = newMessage.senderId === selectedUser._id;
      if (!isMessageSentFromSelectedUser) return;

      set({
        messages: [...get().messages, newMessage],
      });

      // Mark message as read if user is actively viewing the chat
      if (!newMessage.isRead) {
        get().markMessageAsRead(newMessage._id);
      }
    });

    socket.on("messageRead", (data) => {
      const { messages } = get();
      set({
        messages: messages.map((msg) =>
          msg._id === data.messageId ? { ...msg, isRead: true } : msg
        ),
      });
    });
  },

  subscribeToNotifications: () => {
    const socket = useAuthStore.getState().socket;
    
    socket.on("messageNotification", (notification) => {
      const { selectedUser } = get();
      const isSenderInCurrentChat = notification.senderId === selectedUser?._id;

      // Only add notification if chat is NOT currently active
      if (!isSenderInCurrentChat) {
        useNotificationStore.getState().addNotification(notification.senderId, notification);
        useNotificationStore.getState().incrementUnreadCount(notification.senderId);
        
        console.log("Notification received:", notification);
      } else {
        console.log("Chat is active, no notification needed");
      }
    });
  },

  unsubscribeFromMessages: () => {
    const socket = useAuthStore.getState().socket;
    socket.off("newMessage");
    socket.off("messageRead");
  },

  unsubscribeFromNotifications: () => {
    const socket = useAuthStore.getState().socket;
    socket.off("messageNotification");
  },

  setSelectedUser: (selectedUser) => set({ selectedUser }),
}));
