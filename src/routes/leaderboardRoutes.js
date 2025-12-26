import express from "express";
import { getGlobalLeaderboard, getUserRank, getRecentGames } from "../controllers/leaderboardController.js";

const router = express.Router();

router.get("/", getGlobalLeaderboard);
router.get("/user/:userId", getUserRank);
router.get("/recent-games", getRecentGames);

export default router;
