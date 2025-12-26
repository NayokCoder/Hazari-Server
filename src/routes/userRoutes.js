import express from "express";
import { getAllUsers, getUserProfile, getUserStats, updateUserProfile, incrementRoundWins } from "../controllers/userController.js";

const router = express.Router();

// Get all users - must be before /:id routes
router.get("/", getAllUsers);

router.get("/:id", getUserProfile);
router.get("/:id/stats", getUserStats);
router.put("/:id", updateUserProfile);
router.post("/:id/increment-round-wins", incrementRoundWins);

export default router;
