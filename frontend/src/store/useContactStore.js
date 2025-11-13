import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "./useAuthStore";

export const useContactStore = create((set, get) => ({
  contactRequests: [],
  contacts: [],
  privacySettings: {
    allowMessagesFromAnyone: true,
  },
  isLoadingRequests: false,
  isLoadingContacts: false,

  // Get all contact requests
  getContactRequests: async () => {
    set({ isLoadingRequests: true });
    try {
      const res = await axiosInstance.get("/contacts/requests");
      set({ contactRequests: res.data });
    } catch (error) {
      console.error("Error fetching contact requests:", error);
      toast.error(error.response?.data?.error || "Failed to fetch contact requests");
    } finally {
      set({ isLoadingRequests: false });
    }
  },

  // Get all contacts
  getContacts: async () => {
    set({ isLoadingContacts: true });
    try {
      const res = await axiosInstance.get("/contacts");
      set({ contacts: res.data });
    } catch (error) {
      console.error("Error fetching contacts:", error);
      toast.error(error.response?.data?.error || "Failed to fetch contacts");
    } finally {
      set({ isLoadingContacts: false });
    }
  },

  // Send a contact request
  sendContactRequest: async (receiverId, message = "") => {
    try {
      const res = await axiosInstance.post("/contacts/send-request", {
        receiverId,
        text: message || "Hi, I'd like to add you as a contact",
      });
      toast.success("Contact request sent!");
      return res.data;
    } catch (error) {
      console.error("Error sending contact request:", error);
      const errorMsg = error.response?.data?.error || "Failed to send contact request";
      toast.error(errorMsg);
      throw error;
    }
  },

  // Accept a contact request
  acceptContactRequest: async (requesterId) => {
    try {
      const res = await axiosInstance.post("/contacts/accept-request", {
        requesterId,
      });

      // Remove from requests and add to contacts
      set({
        contactRequests: get().contactRequests.filter(
          (req) => req._id.toString() !== requesterId.toString()
        ),
        contacts: [...get().contacts, res.data.contact],
      });

      toast.success("Contact request accepted!");
      return res.data;
    } catch (error) {
      console.error("Error accepting contact request:", error);
      toast.error(error.response?.data?.error || "Failed to accept contact request");
      throw error;
    }
  },

  // Reject a contact request
  rejectContactRequest: async (requesterId) => {
    try {
      await axiosInstance.post("/contacts/reject-request", {
        requesterId,
      });

      // Remove from requests
      set({
        contactRequests: get().contactRequests.filter(
          (req) => req._id.toString() !== requesterId.toString()
        ),
      });

      toast.success("Contact request rejected!");
    } catch (error) {
      console.error("Error rejecting contact request:", error);
      toast.error(error.response?.data?.error || "Failed to reject contact request");
      throw error;
    }
  },

  // Remove a contact
  removeContact: async (contactId) => {
    try {
      await axiosInstance.post("/contacts/remove", {
        contactId,
      });

      set({
        contacts: get().contacts.filter((contact) => contact._id.toString() !== contactId.toString()),
      });

      toast.success("Contact removed!");
    } catch (error) {
      console.error("Error removing contact:", error);
      toast.error(error.response?.data?.error || "Failed to remove contact");
      throw error;
    }
  },

  // Get privacy settings
  getPrivacySettings: async () => {
    try {
      const res = await axiosInstance.get("/contacts/privacy/settings");
      set({ privacySettings: res.data });
    } catch (error) {
      console.error("Error fetching privacy settings:", error);
    }
  },

  // Update privacy settings
  updatePrivacySettings: async (allowMessagesFromAnyone) => {
    try {
      const res = await axiosInstance.put("/contacts/privacy/settings", {
        allowMessagesFromAnyone,
      });
      set({ privacySettings: res.data });
      toast.success("Privacy settings updated!");
    } catch (error) {
      console.error("Error updating privacy settings:", error);
      toast.error("Failed to update privacy settings");
      throw error;
    }
  },

  // Subscribe to contact request events
  subscribeToContactEvents: () => {
    const socket = useAuthStore.getState().socket;

    socket.on("contactRequestReceived", (data) => {
      const { from, fromName, fromProfilePic, message } = data;

      // Add to contact requests if not already there
      const { contactRequests } = get();
      if (!contactRequests.find((req) => req._id === from)) {
        set({
          contactRequests: [
            ...contactRequests,
            {
              _id: from,
              fullName: fromName,
              profilePic: fromProfilePic,
            },
          ],
        });
      }

      toast.success(`${fromName} sent you a contact request!`);
    });

    socket.on("contactRequestAccepted", (data) => {
      const { acceptedBy, userName } = data;
      toast.success(`${userName} accepted your contact request!`);

      // Add to contacts
      const { contacts } = get();
      if (!contacts.find((c) => c._id === acceptedBy)) {
        set({
          contacts: [...contacts, { _id: acceptedBy, fullName: userName }],
        });
      }
    });

    socket.on("contactRequestRejected", () => {
      toast.error("Contact request was rejected");
    });
  },

  unsubscribeFromContactEvents: () => {
    const socket = useAuthStore.getState().socket;
    socket.off("contactRequestReceived");
    socket.off("contactRequestAccepted");
    socket.off("contactRequestRejected");
  },
}));
