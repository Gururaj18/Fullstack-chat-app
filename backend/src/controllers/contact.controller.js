import User from "../models/user.model.js";
import Message from "../models/message.model.js";
import { getReceiverSocketId, io } from "../lib/socket.js";

// Get all contact requests for the logged-in user
export const getContactRequests = async (req, res) => {
  try {
    const userId = req.user._id;

    // Get users who have sent contact requests to the current user
    const user = await User.findById(userId).populate("contactRequests", "-password");

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.status(200).json(user.contactRequests || []);
  } catch (error) {
    console.error("Error in getContactRequests:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Send a contact request (first message)
export const sendContactRequest = async (req, res) => {
  try {
    const { text, receiverId } = req.body;
    const senderId = req.user._id;

    if (!receiverId) {
      return res.status(400).json({ error: "Receiver ID is required" });
    }

    // Check if users are already contacts
    const sender = await User.findById(senderId);
    const receiver = await User.findById(receiverId);

    if (!receiver) {
      return res.status(404).json({ error: "User not found" });
    }

    // Check if already contacts
    if (sender.contacts.includes(receiverId)) {
      return res.status(400).json({ error: "Already in contacts" });
    }

    // Check if request already exists
    if (receiver.contactRequests.includes(senderId)) {
      return res.status(400).json({ error: "Request already sent" });
    }

    // Create a contact request message
    const contactRequestMessage = new Message({
      senderId,
      receiverId,
      text: text || "Hi, I'd like to add you as a contact",
      isContactRequest: true,
      contactRequestStatus: "pending",
    });

    await contactRequestMessage.save();

    // Add to receiver's contact requests
    receiver.contactRequests.push(senderId);
    await receiver.save();

    // Add to sender's sent contact requests
    sender.sentContactRequests.push(receiverId);
    await sender.save();

    // Emit socket event
    const receiverSocketId = getReceiverSocketId(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("contactRequestReceived", {
        from: sender._id,
        fromName: sender.fullName,
        fromProfilePic: sender.profilePic,
        message: contactRequestMessage,
      });
    }

    res.status(201).json(contactRequestMessage);
  } catch (error) {
    console.error("Error in sendContactRequest:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Accept a contact request
export const acceptContactRequest = async (req, res) => {
  try {
    const { requesterId } = req.body;
    const userId = req.user._id;

    const user = await User.findById(userId);
    const requester = await User.findById(requesterId);

    if (!requester) {
      return res.status(404).json({ error: "User not found" });
    }

    // Remove from contact requests
    user.contactRequests = user.contactRequests.filter(
      (id) => id.toString() !== requesterId.toString()
    );

    // Add to contacts
    if (!user.contacts.includes(requesterId)) {
      user.contacts.push(requesterId);
    }

    // Also add current user to requester's contacts
    if (!requester.contacts.includes(userId)) {
      requester.contacts.push(userId);
    }

    // Remove from requester's sent requests
    requester.sentContactRequests = requester.sentContactRequests.filter(
      (id) => id.toString() !== userId.toString()
    );

    await user.save();
    await requester.save();

    // Update contact request message status
    const contactMsg = await Message.findOneAndUpdate(
      {
        senderId: requesterId,
        receiverId: userId,
        isContactRequest: true,
      },
      { contactRequestStatus: "accepted" },
      { new: true }
    );

    // Emit socket event to requester
    const requesterSocketId = getReceiverSocketId(requesterId);
    if (requesterSocketId) {
      io.to(requesterSocketId).emit("contactRequestAccepted", {
        acceptedBy: userId,
        userName: user.fullName,
        userProfilePic: user.profilePic,
      });
    }

    res.status(200).json({ success: true, contact: requester });
  } catch (error) {
    console.error("Error in acceptContactRequest:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Reject/Decline a contact request
export const rejectContactRequest = async (req, res) => {
  try {
    const { requesterId } = req.body;
    const userId = req.user._id;

    const user = await User.findById(userId);
    const requester = await User.findById(requesterId);

    if (!requester) {
      return res.status(404).json({ error: "User not found" });
    }

    // Remove from contact requests
    user.contactRequests = user.contactRequests.filter(
      (id) => id.toString() !== requesterId.toString()
    );

    // Remove from requester's sent requests
    requester.sentContactRequests = requester.sentContactRequests.filter(
      (id) => id.toString() !== userId.toString()
    );

    await user.save();
    await requester.save();

    // Update contact request message status
    await Message.findOneAndUpdate(
      {
        senderId: requesterId,
        receiverId: userId,
        isContactRequest: true,
      },
      { contactRequestStatus: "rejected" },
      { new: true }
    );

    // Emit socket event to requester
    const requesterSocketId = getReceiverSocketId(requesterId);
    if (requesterSocketId) {
      io.to(requesterSocketId).emit("contactRequestRejected", {
        rejectedBy: userId,
      });
    }

    res.status(200).json({ success: true });
  } catch (error) {
    console.error("Error in rejectContactRequest:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Get all users for Add Contact menu
export const getAllUsersForAddContact = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;

    // Get all users except the logged-in user
    const allUsers = await User.find(
      { _id: { $ne: loggedInUserId } },
      "-password" // Exclude password field
    ).select("_id fullName email profilePic");

    res.status(200).json(allUsers);
  } catch (error) {
    console.error("Error in getAllUsersForAddContact:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Get all contacts
export const getContacts = async (req, res) => {
  try {
    const userId = req.user._id;

    const user = await User.findById(userId).populate("contacts", "-password");

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.status(200).json(user.contacts || []);
  } catch (error) {
    console.error("Error in getContacts:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Remove a contact
export const removeContact = async (req, res) => {
  try {
    const { contactId } = req.body;
    const userId = req.user._id;

    const user = await User.findById(userId);
    const contact = await User.findById(contactId);

    if (!contact) {
      return res.status(404).json({ error: "Contact not found" });
    }

    // Remove from both users' contact lists
    user.contacts = user.contacts.filter((id) => id.toString() !== contactId.toString());
    contact.contacts = contact.contacts.filter((id) => id.toString() !== userId.toString());

    await user.save();
    await contact.save();

    res.status(200).json({ success: true });
  } catch (error) {
    console.error("Error in removeContact:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Update privacy settings
export const updatePrivacySettings = async (req, res) => {
  try {
    const userId = req.user._id;
    const { allowMessagesFromAnyone } = req.body;

    const user = await User.findByIdAndUpdate(
      userId,
      {
        "privacySettings.allowMessagesFromAnyone": allowMessagesFromAnyone,
      },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.status(200).json(user.privacySettings);
  } catch (error) {
    console.error("Error in updatePrivacySettings:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Get privacy settings
export const getPrivacySettings = async (req, res) => {
  try {
    const userId = req.user._id;

    const user = await User.findById(userId).select("privacySettings");

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.status(200).json(user.privacySettings);
  } catch (error) {
    console.error("Error in getPrivacySettings:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
