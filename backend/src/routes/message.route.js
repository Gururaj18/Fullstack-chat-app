import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  getMessages,
  getUsersForSidebar,
  sendMessage,
  markMessageAsRead,
  getUnreadCount,
  editMessage,
  deleteMessage,
  starMessage,
  pinMessage,
  addReaction,
  forwardMessage,
  setDisappearingMessage,
  getPinnedMessages,
  getStarredMessages,
} from "../controllers/message.controller.js";

const router = express.Router();

// Basic message routes
router.get("/users", protectRoute, getUsersForSidebar);
router.post("/send/:id", protectRoute, sendMessage);
router.put("/:messageId/read", protectRoute, markMessageAsRead);
router.get("/unread/count", protectRoute, getUnreadCount);
router.get("/:id", protectRoute, getMessages);

// Message action routes
router.put("/:messageId/edit", protectRoute, editMessage);
router.delete("/:messageId", protectRoute, deleteMessage);
router.put("/:messageId/star", protectRoute, starMessage);
router.put("/:messageId/pin", protectRoute, pinMessage);
router.post("/:messageId/reaction", protectRoute, addReaction);
router.post("/:messageId/forward", protectRoute, forwardMessage);
router.put("/:messageId/disappear", protectRoute, setDisappearingMessage);

// Get special messages
router.get("/pinned/:userId", protectRoute, getPinnedMessages);
router.get("/starred/all", protectRoute, getStarredMessages);

export default router;
