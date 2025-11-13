import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  getContactRequests,
  sendContactRequest,
  acceptContactRequest,
  rejectContactRequest,
  getContacts,
  removeContact,
  updatePrivacySettings,
  getPrivacySettings,
  getAllUsersForAddContact,
} from "../controllers/contact.controller.js";

const router = express.Router();

// Contact Requests
router.get("/requests", protectRoute, getContactRequests);
router.post("/send-request", protectRoute, sendContactRequest);
router.post("/accept-request", protectRoute, acceptContactRequest);
router.post("/reject-request", protectRoute, rejectContactRequest);

// Contacts
router.get("/", protectRoute, getContacts);
router.get("/all", protectRoute, getAllUsersForAddContact);
router.post("/remove", protectRoute, removeContact);

// Privacy Settings
router.get("/privacy/settings", protectRoute, getPrivacySettings);
router.put("/privacy/settings", protectRoute, updatePrivacySettings);

export default router;
