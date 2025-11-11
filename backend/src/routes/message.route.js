import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { getMessages, getUsersForSidebar, sendMessage, markMessageAsRead, getUnreadCount } from "../controllers/message.controller.js";

const router = express.Router();

router.get("/users", protectRoute, getUsersForSidebar);
router.post("/send/:id", protectRoute, sendMessage);
router.put("/:messageId/read", protectRoute, markMessageAsRead);
router.get("/unread/count", protectRoute, getUnreadCount);
router.get("/:id", protectRoute, getMessages);

export default router;
