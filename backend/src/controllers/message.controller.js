import User from "../models/user.model.js";
import Message from "../models/message.model.js";

import cloudinary from "../lib/cloudinary.js";
import { getReceiverSocketId, io } from "../lib/socket.js";

export const getUsersForSidebar = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;
    
    // Get the logged-in user to fetch their accepted contacts
    const user = await User.findById(loggedInUserId).populate("contacts", "-password");

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Return only accepted contacts, not all users
    res.status(200).json(user.contacts);
  } catch (error) {
    console.error("Error in getUsersForSidebar: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    const myId = req.user._id;

    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: userToChatId },
        { senderId: userToChatId, receiverId: myId },
      ],
    });

    res.status(200).json(messages);
  } catch (error) {
    console.log("Error in getMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { text, image } = req.body;
    const { id: receiverId } = req.params;
    const senderId = req.user._id;

    // Check if sender and receiver are accepted contacts
    const sender = await User.findById(senderId);
    const receiver = await User.findById(receiverId);

    if (!receiver) {
      return res.status(404).json({ error: "User not found" });
    }

    // Check if they are in each other's contact list (accepted contacts)
    const isSenderInReceiverContacts = receiver.contacts.includes(senderId);
    const isReceiverInSenderContacts = sender.contacts.includes(receiverId);

    if (!isSenderInReceiverContacts || !isReceiverInSenderContacts) {
      return res.status(403).json({ 
        error: "You can only message accepted contacts. Please send a contact request first." 
      });
    }

    let imageUrl;
    if (image) {
      // Upload base64 image to cloudinary
      const uploadResponse = await cloudinary.uploader.upload(image);
      imageUrl = uploadResponse.secure_url;
    }

    const newMessage = new Message({
      senderId,
      receiverId,
      text,
      image: imageUrl,
      isRead: false,
    });

    await newMessage.save();

    const receiverSocketId = getReceiverSocketId(receiverId);
    if (receiverSocketId) {
      // Emit new message event
      io.to(receiverSocketId).emit("newMessage", newMessage);
      
      // Emit notification for unread message
      io.to(receiverSocketId).emit("messageNotification", {
        messageId: newMessage._id,
        senderId: senderId,
        text: text || "📸 Image sent",
        timestamp: newMessage.createdAt,
        status: "arrived",
        isRead: false,
      });
    }

    res.status(201).json(newMessage);
  } catch (error) {
    console.log("Error in sendMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const markMessageAsRead = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user._id;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    if (message.receiverId.toString() !== userId.toString()) {
      return res.status(403).json({ error: "Not authorized to mark this message as read" });
    }

    message.isRead = true;
    await message.save();

    const senderSocketId = getReceiverSocketId(message.senderId);
    if (senderSocketId) {
      io.to(senderSocketId).emit("messageRead", {
        messageId: messageId,
        status: "read",
      });
    }

    res.status(200).json(message);
  } catch (error) {
    console.log("Error in markMessageAsRead controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user._id;
    const { senderId } = req.query;

    const unreadCount = await Message.countDocuments({
      receiverId: userId,
      senderId: senderId,
      isRead: false,
    });

    res.status(200).json({ unreadCount });
  } catch (error) {
    console.log("Error in getUnreadCount controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ============= EDIT MESSAGE =============
export const editMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { text } = req.body;
    const userId = req.user._id;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    if (message.senderId.toString() !== userId.toString()) {
      return res.status(403).json({ error: "Only sender can edit the message" });
    }

    if (message.isDeleted) {
      return res.status(400).json({ error: "Cannot edit deleted message" });
    }

    // Store old text in edit history
    if (message.text) {
      message.editHistory.push({
        oldText: message.text,
        editedAt: new Date(),
      });
    }

    message.text = text;
    message.isEdited = true;
    await message.save();

    // Emit edit event to both users
    const receiverSocketId = getReceiverSocketId(message.receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("messageEdited", {
        messageId: message._id,
        newText: text,
        isEdited: true,
        editHistory: message.editHistory,
      });
    }

    res.status(200).json(message);
  } catch (error) {
    console.log("Error in editMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ============= DELETE MESSAGE =============
export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user._id;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    if (message.senderId.toString() !== userId.toString()) {
      return res.status(403).json({ error: "Only sender can delete the message" });
    }

    message.isDeleted = true;
    message.deletedAt = new Date();
    message.text = "[Message deleted]";
    message.image = null;
    await message.save();

    // Emit delete event to both users
    const receiverSocketId = getReceiverSocketId(message.receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("messageDeleted", {
        messageId: message._id,
        isDeleted: true,
      });
    }

    res.status(200).json({ success: true, messageId });
  } catch (error) {
    console.log("Error in deleteMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ============= STAR MESSAGE =============
export const starMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user._id;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    const isStarred = message.starredBy.includes(userId);

    if (isStarred) {
      // Remove star
      message.starredBy = message.starredBy.filter((id) => id.toString() !== userId.toString());
    } else {
      // Add star
      message.starredBy.push(userId);
    }

    await message.save();

    res.status(200).json({ success: true, messageId, isStarred: !isStarred });
  } catch (error) {
    console.log("Error in starMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ============= PIN MESSAGE =============
export const pinMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user._id;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    // Check if user is part of this conversation
    if (
      message.senderId.toString() !== userId.toString() &&
      message.receiverId.toString() !== userId.toString()
    ) {
      return res.status(403).json({ error: "Not authorized to pin this message" });
    }

    message.isPinned = !message.isPinned;
    message.pinnedAt = message.isPinned ? new Date() : null;
    message.pinnedBy = message.isPinned ? userId : null;
    await message.save();

    // Emit pin event to both users
    const receiverSocketId = getReceiverSocketId(
      message.senderId.toString() === userId.toString() ? message.receiverId : message.senderId
    );
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("messagePinned", {
        messageId: message._id,
        isPinned: message.isPinned,
      });
    }

    res.status(200).json({ success: true, messageId, isPinned: message.isPinned });
  } catch (error) {
    console.log("Error in pinMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ============= ADD REACTION =============
export const addReaction = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { emoji } = req.body;
    const userId = req.user._id;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    let reaction = message.reactions.find((r) => r.emoji === emoji);

    if (!reaction) {
      // Create new reaction
      reaction = { emoji, addedBy: [userId] };
      message.reactions.push(reaction);
    } else {
      // Toggle reaction
      const userReacted = reaction.addedBy.includes(userId);
      if (userReacted) {
        reaction.addedBy = reaction.addedBy.filter((id) => id.toString() !== userId.toString());
        if (reaction.addedBy.length === 0) {
          message.reactions = message.reactions.filter((r) => r.emoji !== emoji);
        }
      } else {
        reaction.addedBy.push(userId);
      }
    }

    await message.save();

    // Emit reaction event to both users
    const receiverSocketId = getReceiverSocketId(
      message.senderId.toString() === userId.toString() ? message.receiverId : message.senderId
    );
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("reactionAdded", {
        messageId: message._id,
        reactions: message.reactions,
      });
    }

    res.status(200).json({ success: true, reactions: message.reactions });
  } catch (error) {
    console.log("Error in addReaction controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ============= FORWARD MESSAGE =============
export const forwardMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { forwardTo } = req.body;
    const userId = req.user._id;

    const originalMessage = await Message.findById(messageId);

    if (!originalMessage) {
      return res.status(404).json({ error: "Message not found" });
    }

    // Create forwarded message
    const forwardedMessage = new Message({
      senderId: userId,
      receiverId: forwardTo,
      text: originalMessage.text,
      image: originalMessage.image,
      forwardedFrom: originalMessage._id,
      isRead: false,
    });

    await forwardedMessage.save();

    const receiverSocketId = getReceiverSocketId(forwardTo);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newMessage", forwardedMessage);
      io.to(receiverSocketId).emit("messageNotification", {
        messageId: forwardedMessage._id,
        senderId: userId,
        text: forwardedMessage.text || "📸 Image forwarded",
        timestamp: forwardedMessage.createdAt,
        status: "arrived",
        isRead: false,
      });
    }

    res.status(201).json(forwardedMessage);
  } catch (error) {
    console.log("Error in forwardMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ============= SET DISAPPEARING MESSAGE =============
export const setDisappearingMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { expiryTime } = req.body; // in seconds
    const userId = req.user._id;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    if (message.senderId.toString() !== userId.toString()) {
      return res.status(403).json({ error: "Only sender can set disappearing timer" });
    }

    message.isDisappearing = true;
    message.expiresAt = new Date(Date.now() + expiryTime * 1000);
    await message.save();

    res.status(200).json({ success: true, expiresAt: message.expiresAt });
  } catch (error) {
    console.log("Error in setDisappearingMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ============= GET PINNED MESSAGES =============
export const getPinnedMessages = async (req, res) => {
  try {
    const { userId } = req.params;
    const loggedInUserId = req.user._id;

    const pinnedMessages = await Message.find({
      isPinned: true,
      $or: [
        { senderId: loggedInUserId, receiverId: userId },
        { senderId: userId, receiverId: loggedInUserId },
      ],
    });

    res.status(200).json(pinnedMessages);
  } catch (error) {
    console.log("Error in getPinnedMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// ============= GET STARRED MESSAGES =============
export const getStarredMessages = async (req, res) => {
  try {
    const userId = req.user._id;

    const starredMessages = await Message.find({
      starredBy: userId,
    });

    res.status(200).json(starredMessages);
  } catch (error) {
    console.log("Error in getStarredMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
