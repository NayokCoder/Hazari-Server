import express from "express";
import {
  sendInvitation,
  getUserInvitations,
  acceptInvitation,
  rejectInvitation,
  getTableInvitations,
} from "../controllers/invitationController.js";

const router = express.Router();

// Send invitation
router.post("/", sendInvitation);

// Get user's invitations
router.get("/user/:playerId", getUserInvitations);

// Get table invitations
router.get("/table/:tableCode", getTableInvitations);

// Accept invitation
router.put("/:invitationId/accept", acceptInvitation);

// Reject invitation
router.put("/:invitationId/reject", rejectInvitation);

export default router;
