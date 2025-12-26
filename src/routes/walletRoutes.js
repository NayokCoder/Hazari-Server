import express from "express";
import { getWalletBalance, depositMoney, withdrawMoney, getTransactionHistory } from "../controllers/walletController.js";

const router = express.Router();

router.get("/:userId", getWalletBalance);
router.post("/deposit", depositMoney);
router.post("/withdraw", withdrawMoney);
router.get("/:userId/transactions", getTransactionHistory);

export default router;
