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
      // These are now only accepted contacts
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
      const errorMsg = error.response?.data?.error || "Failed to send message";
      toast.error(errorMsg);
      
      // If error is about contact status, provide helpful message
      if (errorMsg.includes("contact request")) {
        toast.error("Please send a contact request first");
      }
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

    // Message action events
    socket.on("messageEdited", (data) => {
      const { messages } = get();
      set({
        messages: messages.map((msg) =>
          msg._id === data.messageId
            ? { ...msg, text: data.newText, isEdited: true, editHistory: data.editHistory }
            : msg
        ),
      });
    });

    socket.on("messageDeleted", (data) => {
      const { messages } = get();
      set({
        messages: messages.map((msg) =>
          msg._id === data.messageId
            ? { ...msg, isDeleted: true, text: "[Message deleted]" }
            : msg
        ),
      });
    });

    socket.on("messagePinned", (data) => {
      const { messages } = get();
      set({
        messages: messages.map((msg) =>
          msg._id === data.messageId ? { ...msg, isPinned: data.isPinned } : msg
        ),
      });
    });

    socket.on("reactionAdded", (data) => {
      const { messages } = get();
      set({
        messages: messages.map((msg) =>
          msg._id === data.messageId ? { ...msg, reactions: data.reactions } : msg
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

  // ============= MESSAGE ACTIONS =============
  
  editMessage: async (messageId, newText) => {
    try {
      const res = await axiosInstance.put(`/messages/${messageId}/edit`, {
        text: newText,
      });
      
      const { messages } = get();
      set({
        messages: messages.map((msg) =>
          msg._id === messageId ? res.data : msg
        ),
      });
      toast.success("Message edited");
    } catch (error) {
      console.error("Error editing message:", error);
      toast.error(error.response?.data?.error || "Failed to edit message");
    }
  },

  deleteMessage: async (messageId) => {
    try {
      await axiosInstance.delete(`/messages/${messageId}`);
      
      const { messages } = get();
      set({
        messages: messages.map((msg) =>
          msg._id === messageId ? { ...msg, isDeleted: true, text: "[Message deleted]" } : msg
        ),
      });
      toast.success("Message deleted");
    } catch (error) {
      console.error("Error deleting message:", error);
      toast.error(error.response?.data?.error || "Failed to delete message");
    }
  },

  starMessage: async (messageId) => {
    try {
      const res = await axiosInstance.put(`/messages/${messageId}/star`);
      
      const { messages } = get();
      set({
        messages: messages.map((msg) =>
          msg._id === messageId ? { ...msg, starredBy: res.data.isStarred ? [...(msg.starredBy || []), get().selectedUser._id] : msg.starredBy?.filter(id => id !== get().selectedUser._id) } : msg
        ),
      });
      toast.success(res.data.isStarred ? "Message starred" : "Message unstarred");
    } catch (error) {
      console.error("Error starring message:", error);
      toast.error("Failed to star message");
    }
  },

  pinMessage: async (messageId) => {
    try {
      const res = await axiosInstance.put(`/messages/${messageId}/pin`);
      
      const { messages } = get();
      set({
        messages: messages.map((msg) =>
          msg._id === messageId ? { ...msg, isPinned: res.data.isPinned } : msg
        ),
      });
      toast.success(res.data.isPinned ? "Message pinned" : "Message unpinned");
    } catch (error) {
      console.error("Error pinning message:", error);
      toast.error("Failed to pin message");
    }
  },

  addReaction: async (messageId, emoji) => {
    try {
      const res = await axiosInstance.post(`/messages/${messageId}/reaction`, {
        emoji,
      });
      
      const { messages } = get();
      set({
        messages: messages.map((msg) =>
          msg._id === messageId ? { ...msg, reactions: res.data.reactions } : msg
        ),
      });
    } catch (error) {
      console.error("Error adding reaction:", error);
      toast.error("Failed to add reaction");
    }
  },

  forwardMessage: async (messageId, forwardTo) => {
    try {
      await axiosInstance.post(`/messages/${messageId}/forward`, {
        forwardTo,
      });
      toast.success("Message forwarded");
    } catch (error) {
      console.error("Error forwarding message:", error);
      toast.error("Failed to forward message");
    }
  },

  setDisappearingMessage: async (messageId, expiryTime) => {
    try {
      await axiosInstance.put(`/messages/${messageId}/disappear`, {
        expiryTime,
      });
      toast.success("Message will disappear in " + expiryTime + " seconds");
    } catch (error) {
      console.error("Error setting disappearing message:", error);
      toast.error("Failed to set disappearing timer");
    }
  },

  getPinnedMessages: async (userId) => {
    try {
      const res = await axiosInstance.get(`/messages/pinned/${userId}`);
      return res.data;
    } catch (error) {
      console.error("Error fetching pinned messages:", error);
      return [];
    }
  },

  getStarredMessages: async () => {
    try {
      const res = await axiosInstance.get("/messages/starred/all");
      return res.data;
    } catch (error) {
      console.error("Error fetching starred messages:", error);
      return [];
    }
  },
}));
