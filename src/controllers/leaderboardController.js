import Game from "../models/Game.js";
import User from "../models/User.js";

export const getGlobalLeaderboard = async (req, res) => {
  try {
    const { limit = 50, sortBy = "totalWinnings" } = req.query;

    let sortCriteria = {};
    switch (sortBy) {
      case "gamesWon":
        sortCriteria = { gamesWon: -1 };
        break;
      case "winRate":
        sortCriteria = { gamesWon: -1, gamesPlayed: 1 };
        break;
      case "totalWinnings":
      default:
        sortCriteria = { totalWinnings: -1 };
    }

    const users = await User.find({ gamesPlayed: { $gt: 0 } })
      .sort(sortCriteria)
      .limit(parseInt(limit))
      .select("name gamesWon gamesPlayed totalWinnings");

    const leaderboard = users.map((user, index) => ({
      rank: index + 1,
      userId: user._id,
      name: user.name,
      gamesWon: user.gamesWon,
      gamesPlayed: user.gamesPlayed,
      totalWinnings: user.totalWinnings,
      winRate: user.winRate,
    }));

    res.status(200).json({
      success: true,
      data: {
        leaderboard,
      },
    });
  } catch (error) {
    console.error("Get leaderboard error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching leaderboard",
      error: error.message,
    });
  }
};

export const getUserRank = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Calculate rank based on total winnings
    const higherRankedUsers = await User.countDocuments({
      totalWinnings: { $gt: user.totalWinnings },
      gamesPlayed: { $gt: 0 },
    });

    const rank = higherRankedUsers + 1;

    res.status(200).json({
      success: true,
      data: {
        rank,
        userId: user._id,
        name: user.name,
        gamesWon: user.gamesWon,
        gamesPlayed: user.gamesPlayed,
        totalWinnings: user.totalWinnings,
        winRate: user.winRate,
      },
    });
  } catch (error) {
    console.error("Get user rank error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching user rank",
      error: error.message,
    });
  }
};

export const getRecentGames = async (req, res) => {
  try {
    const { limit = 20 } = req.query;

    const games = await Game.find({ status: "completed" })
      .sort({ completedAt: -1 })
      .limit(parseInt(limit))
      .populate("winner.userId", "name")
      .select("tableCode winner matchFee prize totalRounds completedAt");

    res.status(200).json({
      success: true,
      data: {
        games: games.map((game) => ({
          tableCode: game.tableCode,
          winner: {
            name: game.winner?.name,
            finalScore: game.winner?.finalScore,
            winAmount: game.winner?.winAmount,
          },
          matchFee: game.matchFee,
          prize: game.prize,
          totalRounds: game.totalRounds,
          completedAt: game.completedAt,
        })),
      },
    });
  } catch (error) {
    console.error("Get recent games error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching recent games",
      error: error.message,
    });
  }
};
