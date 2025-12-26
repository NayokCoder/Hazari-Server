import User from "../models/User.js";
import Game from "../models/Game.js";

// Get all users
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("playerId name mobileNumber balance gamesWon gamesPlayed totalWinnings winRate createdAt")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      data: {
        users: users.map(user => ({
          id: user._id,
          playerId: user.playerId,
          name: user.name,
          mobileNumber: user.mobileNumber,
          balance: user.balance,
          gamesWon: user.gamesWon,
          gamesPlayed: user.gamesPlayed,
          totalWinnings: user.totalWinnings,
          winRate: user.winRate,
          createdAt: user.createdAt,
        })),
      },
    });
  } catch (error) {
    console.error("Get all users error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching users",
      error: error.message,
    });
  }
};

export const getUserProfile = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id,
          playerId: user.playerId,
          name: user.name,
          mobileNumber: user.mobileNumber,
          balance: user.balance,
          gamesWon: user.gamesWon,
          gamesPlayed: user.gamesPlayed,
          totalWinnings: user.totalWinnings,
          winRate: user.winRate,
          createdAt: user.createdAt,
        },
      },
    });
  } catch (error) {
    console.error("Get user profile error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching user profile",
      error: error.message,
    });
  }
};

export const getUserStats = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Get recent games
    const recentGames = await Game.find({
      "players.userId": id,
      status: "completed",
    })
      .sort({ completedAt: -1 })
      .limit(10)
      .select("tableCode winner matchFee prize completedAt");

    res.status(200).json({
      success: true,
      data: {
        stats: {
          balance: user.balance,
          gamesWon: user.gamesWon,
          gamesPlayed: user.gamesPlayed,
          totalWinnings: user.totalWinnings,
          winRate: user.winRate,
          avgWinnings: user.gamesWon > 0 ? (user.totalWinnings / user.gamesWon).toFixed(2) : 0,
        },
        recentGames: recentGames.map((game) => ({
          tableCode: game.tableCode,
          isWinner: game.winner?.userId?.toString() === id,
          matchFee: game.matchFee,
          prize: game.prize,
          completedAt: game.completedAt,
        })),
      },
    });
  } catch (error) {
    console.error("Get user stats error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching user stats",
      error: error.message,
    });
  }
};

export const updateUserProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (name) {
      user.name = name;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: {
        user: {
          id: user._id,
          playerId: user.playerId,
          name: user.name,
          mobileNumber: user.mobileNumber,
        },
      },
    });
  } catch (error) {
    console.error("Update user profile error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating profile",
      error: error.message,
    });
  }
};

export const incrementRoundWins = async (req, res) => {
  try {
    const { id } = req.params;
    const { field = "perfectRounds", amount = 1 } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Allowed fields to increment
    const allowedFields = ["perfectRounds", "zeroRounds"];
    if (!allowedFields.includes(field)) {
      return res.status(400).json({
        success: false,
        message: `Invalid field. Allowed fields: ${allowedFields.join(", ")}`,
      });
    }

    // Increment the field
    user[field] = (user[field] || 0) + amount;
    await user.save({ validateBeforeSave: false });

    console.log(`✅ Incremented ${field} for user ${user.name}: ${user[field]}`);

    res.status(200).json({
      success: true,
      message: `${field} incremented successfully`,
      data: {
        [field]: user[field],
      },
    });
  } catch (error) {
    console.error("Increment round wins error:", error);
    res.status(500).json({
      success: false,
      message: "Error incrementing round wins",
      error: error.message,
    });
  }
};
