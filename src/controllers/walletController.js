import User from "../models/User.js";
import Transaction from "../models/Transaction.js";
import mongoose from "mongoose";

export const getWalletBalance = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      data: {
        balance: user.balance,
        userId: user._id,
      },
    });
  } catch (error) {
    console.error("Get wallet balance error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching wallet balance",
      error: error.message,
    });
  }
};

export const depositMoney = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { userId, amount, description } = req.body;

    if (!userId || !amount || amount <= 0) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Valid user ID and amount are required",
      });
    }

    const user = await User.findById(userId).session(session);
    if (!user) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const balanceBefore = user.balance;
    user.balance += amount;
    await user.save({ session, validateBeforeSave: false });

    // Create transaction record
    const transaction = await Transaction.create(
      [
        {
          userId: user._id,
          type: "deposit",
          amount,
          balanceBefore,
          balanceAfter: user.balance,
          description: description || "Wallet deposit",
          status: "completed",
        },
      ],
      { session }
    );

    await session.commitTransaction();

    res.status(200).json({
      success: true,
      message: "Money deposited successfully",
      data: {
        transaction: {
          id: transaction[0]._id,
          type: transaction[0].type,
          amount: transaction[0].amount,
          balanceBefore,
          balanceAfter: user.balance,
          createdAt: transaction[0].createdAt,
        },
        newBalance: user.balance,
      },
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("Deposit money error:", error);
    res.status(500).json({
      success: false,
      message: "Error depositing money",
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

export const withdrawMoney = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { userId, amount, description } = req.body;

    if (!userId || !amount || amount <= 0) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Valid user ID and amount are required",
      });
    }

    const user = await User.findById(userId).session(session);
    if (!user) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.balance < amount) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Insufficient balance",
      });
    }

    const balanceBefore = user.balance;
    user.balance -= amount;
    await user.save({ session, validateBeforeSave: false });

    // Create transaction record
    const transaction = await Transaction.create(
      [
        {
          userId: user._id,
          type: "withdraw",
          amount,
          balanceBefore,
          balanceAfter: user.balance,
          description: description || "Wallet withdrawal",
          status: "completed",
        },
      ],
      { session }
    );

    await session.commitTransaction();

    res.status(200).json({
      success: true,
      message: "Money withdrawn successfully",
      data: {
        transaction: {
          id: transaction[0]._id,
          type: transaction[0].type,
          amount: transaction[0].amount,
          balanceBefore,
          balanceAfter: user.balance,
          createdAt: transaction[0].createdAt,
        },
        newBalance: user.balance,
      },
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("Withdraw money error:", error);
    res.status(500).json({
      success: false,
      message: "Error withdrawing money",
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

export const getTransactionHistory = async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 20, skip = 0 } = req.query;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const transactions = await Transaction.find({ userId })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const totalTransactions = await Transaction.countDocuments({ userId });

    res.status(200).json({
      success: true,
      data: {
        transactions: transactions.map((txn) => ({
          id: txn._id,
          type: txn.type,
          amount: txn.amount,
          balanceBefore: txn.balanceBefore,
          balanceAfter: txn.balanceAfter,
          description: txn.description,
          relatedGameId: txn.relatedGameId,
          relatedTableCode: txn.relatedTableCode,
          status: txn.status,
          createdAt: txn.createdAt,
        })),
        pagination: {
          total: totalTransactions,
          limit: parseInt(limit),
          skip: parseInt(skip),
          hasMore: parseInt(skip) + parseInt(limit) < totalTransactions,
        },
      },
    });
  } catch (error) {
    console.error("Get transaction history error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching transaction history",
      error: error.message,
    });
  }
};
