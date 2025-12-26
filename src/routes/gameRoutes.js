import express from "express";
import { startGame, addRound, completeGame, getGameDetails, getGameHistory, getActiveGame } from "../controllers/gameController.js";

const router = express.Router();

router.post("/", startGame);
router.get("/:gameId", getGameDetails);
router.post("/:gameId/rounds", addRound);
router.put("/:gameId/complete", completeGame);
router.get("/history/:userId", getGameHistory);
router.get("/table/:tableCode/active", getActiveGame);

export default router;
