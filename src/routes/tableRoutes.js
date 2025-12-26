import express from "express";
import { createTable, joinTable, getTableDetails, getActiveTables, leaveTable, resetTable } from "../controllers/tableController.js";

const router = express.Router();

router.post("/", createTable);
router.get("/", getActiveTables);
router.get("/:tableCode", getTableDetails);
router.post("/:tableCode/join", joinTable);
router.post("/:tableCode/leave", leaveTable);
router.post("/:tableCode/reset", resetTable);

export default router;
