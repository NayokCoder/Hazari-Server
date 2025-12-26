import Game from "../models/Game.js";
import Table from "../models/Table.js";
import User from "../models/User.js";
import Transaction from "../models/Transaction.js";
import mongoose from "mongoose";
// import { io } from "../server.js"; // Removed for serverless deployment

export const startGame = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { tableCode } = req.body;

    const table = await Table.findOne({ tableCode }).session(session);
    if (!table) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: "Table not found",
      });
    }

    if (table.status !== "playing") {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Table is not ready to start game",
      });
    }

    if (table.players.length < 4) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Need 4 players to start game",
      });
    }

    // Check if game already exists for this table
    const existingGame = await Game.findOne({ tableCode, status: "active" }).session(session);
    if (existingGame) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Game already in progress for this table",
      });
    }

    // Create game
    const game = await Game.create(
      [
        {
          tableCode,
          tableId: table._id,
          matchFee: table.matchFee,
          prize: table.prize,
          initialGamePoint: table.gamePoint,
          currentGamePoint: table.gamePoint,
          players: table.players.map((p) => ({
            userId: p.userId,
            name: p.name,
            position: p.position,
            totalScore: 0,
            isAuthor: p.isAuthor,
          })),
          status: "active",
          winningThreshold: table.gamePoint,
          isExtended: false,
          extensionCount: 0,
          rounds: [],
        },
      ],
      { session }
    );

    table.currentGameId = game[0]._id;
    await table.save({ session });

    await session.commitTransaction();

    const gameData = {
      id: game[0]._id,
      tableCode: game[0].tableCode,
      matchFee: game[0].matchFee,
      prize: game[0].prize,
      initialGamePoint: game[0].initialGamePoint,
      currentGamePoint: game[0].currentGamePoint,
      players: game[0].players,
      status: game[0].status,
      winningThreshold: game[0].winningThreshold,
      isExtended: game[0].isExtended,
      extensionCount: game[0].extensionCount,
      createdAt: game[0].createdAt,
    };

    // Emit socket event for game start - Disabled for serverless
    // io.to(`table-${tableCode}`).emit("game-started", gameData);

    res.status(201).json({
      success: true,
      message: "Game started successfully",
      data: {
        game: gameData,
      },
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("Start game error:", error);
    res.status(500).json({
      success: false,
      message: "Error starting game",
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

export const addRound = async (req, res) => {
  try {
    const { gameId } = req.params;
    const { roundData } = req.body; // { players: [{userId, name, points}] }

    const game = await Game.findById(gameId);
    if (!game) {
      return res.status(404).json({
        success: false,
        message: "Game not found",
      });
    }

    if (game.status !== "active") {
      return res.status(400).json({
        success: false,
        message: "Game is not active",
      });
    }

    // Validate total points must be 360
    const totalPoints = roundData.players.reduce((sum, p) => sum + p.points, 0);
    if (totalPoints !== 360) {
      return res.status(400).json({
        success: false,
        message: `Total points must be 360. Current total: ${totalPoints}`,
      });
    }

    // Add round
    const roundNumber = game.rounds.length + 1;
    game.rounds.push({
      roundNumber,
      players: roundData.players,
      totalPoints: 360,
      createdAt: new Date(),
    });

    // Update player scores
    roundData.players.forEach((roundPlayer) => {
      const gamePlayer = game.players.find((p) => p.userId.toString() === roundPlayer.userId);
      if (gamePlayer) {
        gamePlayer.totalScore += roundPlayer.points;
      }
    });

    // Update user stats for perfect rounds (360) and zero rounds (0)
    for (const roundPlayer of roundData.players) {
      if (roundPlayer.points === 360) {
        // Perfect round - update user's perfectRounds count
        await User.findByIdAndUpdate(roundPlayer.userId, { $inc: { perfectRounds: 1 } });
      } else if (roundPlayer.points === 0) {
        // Zero round - update user's zeroRounds count
        await User.findByIdAndUpdate(roundPlayer.userId, { $inc: { zeroRounds: 1 } });
      }
    }

    // Check for winner using dynamic game point logic
    const playersAtOrAboveThreshold = game.players.filter((p) => p.totalScore >= game.currentGamePoint);

    if (playersAtOrAboveThreshold.length > 0) {
      if (playersAtOrAboveThreshold.length === 1) {
        // Single winner reached current game point
        game.status = "completed";
        game.completedAt = new Date();
        const winner = playersAtOrAboveThreshold[0];
        const finalRoundPlayer = roundData.players.find((p) => p.userId === winner.userId.toString());
        game.winner = {
          userId: winner.userId,
          name: winner.name,
          finalScore: winner.totalScore,
          finalRoundPoints: finalRoundPlayer?.points || 0,
          winAmount: game.prize - game.matchFee,
        };
      } else {
        // Multiple players (2+) reached current game point, extend by 500
        game.currentGamePoint += 500;
        game.winningThreshold = game.currentGamePoint;
        game.isExtended = true;
        game.extensionCount += 1;
      }
    }

    await game.save();

    const gameData = {
      id: game._id,
      tableCode: game.tableCode,
      players: game.players,
      rounds: game.rounds,
      status: game.status,
      winner: game.winner,
      initialGamePoint: game.initialGamePoint,
      currentGamePoint: game.currentGamePoint,
      winningThreshold: game.winningThreshold,
      isExtended: game.isExtended,
      extensionCount: game.extensionCount,
    };

    // Emit socket event for round update - Disabled for serverless
    // io.to(`table-${game.tableCode}`).emit("round-added", gameData);

    res.status(200).json({
      success: true,
      message: "Round added successfully",
      data: {
        game: gameData,
      },
    });
  } catch (error) {
    console.error("Add round error:", error);
    res.status(500).json({
      success: false,
      message: "Error adding round",
      error: error.message,
    });
  }
};

export const completeGame = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { gameId } = req.params;

    const game = await Game.findById(gameId).session(session);
    if (!game) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: "Game not found",
      });
    }

    if (game.status !== "completed") {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Game is not ready to be completed",
      });
    }

    if (!game.winner || !game.winner.userId) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "No winner declared",
      });
    }

    // Award prize to winner
    const winner = await User.findById(game.winner.userId).session(session);
    if (winner) {
      const balanceBefore = winner.balance;
      winner.balance += game.winner.winAmount;
      winner.gamesWon += 1;
      winner.gamesPlayed += 1;
      winner.totalWinnings += game.winner.winAmount;
      await winner.save({ session, validateBeforeSave: false });

      // Create win transaction
      await Transaction.create(
        [
          {
            userId: winner._id,
            type: "game_win",
            amount: game.winner.winAmount,
            balanceBefore,
            balanceAfter: winner.balance,
            description: `Won game ${game.tableCode}`,
            relatedGameId: game._id,
            relatedTableCode: game.tableCode,
            status: "completed",
          },
        ],
        { session }
      );
    }

    // Update games played for all players
    for (const player of game.players) {
      if (player.userId.toString() !== game.winner.userId.toString()) {
        const user = await User.findById(player.userId).session(session);
        if (user) {
          user.gamesPlayed += 1;
          await user.save({ session, validateBeforeSave: false });
        }
      }
    }

    // Get table for auto-reset
    const table = await Table.findOne({ tableCode: game.tableCode }).session(session);

    // Auto-start new game with same players
    const newGame = await Game.create(
      [
        {
          tableCode: game.tableCode,
          tableId: table._id,
          matchFee: table.matchFee,
          prize: table.prize,
          initialGamePoint: table.gamePoint,
          currentGamePoint: table.gamePoint,
          players: table.players.map((p) => ({
            userId: p.userId,
            name: p.name,
            position: p.position,
            totalScore: 0,
            isAuthor: p.isAuthor,
          })),
          status: "active",
          winningThreshold: table.gamePoint,
          isExtended: false,
          extensionCount: 0,
          rounds: [],
        },
      ],
      { session }
    );

    // Update table with new game ID, keep status as "playing"
    table.currentGameId = newGame[0]._id;
    table.status = "playing";
    await table.save({ session });

    await session.commitTransaction();

    console.log("✅ Game completed, winner awarded, new game auto-started:", newGame[0]._id);

    const completedGameData = {
      id: game._id,
      tableCode: game.tableCode,
      winner: game.winner,
      prize: game.prize,
      matchFee: game.matchFee,
      totalRounds: game.rounds.length,
      completedAt: game.completedAt,
    };

    const newGameData = {
      id: newGame[0]._id,
      tableCode: newGame[0].tableCode,
      initialGamePoint: newGame[0].initialGamePoint,
      currentGamePoint: newGame[0].currentGamePoint,
      players: newGame[0].players,
      status: newGame[0].status,
    };

    // Emit socket event for game completion and new game start - Disabled for serverless
    // io.to(`table-${game.tableCode}`).emit("game-completed", {
    //   completedGame: completedGameData,
    //   newGame: newGameData,
    // });

    res.status(200).json({
      success: true,
      message: "Game completed successfully, new game started",
      data: {
        completedGame: completedGameData,
        newGame: newGameData,
      },
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("Complete game error:", error);
    res.status(500).json({
      success: false,
      message: "Error completing game",
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

export const getGameDetails = async (req, res) => {
  try {
    const { gameId } = req.params;

    const game = await Game.findById(gameId).populate("players.userId", "name");

    if (!game) {
      return res.status(404).json({
        success: false,
        message: "Game not found",
      });
    }

    res.status(200).json({
      success: true,
      data: {
        game: {
          id: game._id,
          tableCode: game.tableCode,
          matchFee: game.matchFee,
          prize: game.prize,
          initialGamePoint: game.initialGamePoint,
          currentGamePoint: game.currentGamePoint,
          players: game.players,
          rounds: game.rounds,
          status: game.status,
          winner: game.winner,
          winningThreshold: game.winningThreshold,
          isExtended: game.isExtended,
          extensionCount: game.extensionCount,
          totalRounds: game.totalRounds,
          createdAt: game.createdAt,
          completedAt: game.completedAt,
        },
      },
    });
  } catch (error) {
    console.error("Get game details error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching game details",
      error: error.message,
    });
  }
};

export const getGameHistory = async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 10, skip = 0 } = req.query;

    const games = await Game.find({
      "players.userId": userId,
      status: "completed",
    })
      .sort({ completedAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const totalGames = await Game.countDocuments({
      "players.userId": userId,
      status: "completed",
    });

    res.status(200).json({
      success: true,
      data: {
        games: games.map((game) => ({
          id: game._id,
          tableCode: game.tableCode,
          matchFee: game.matchFee,
          prize: game.prize,
          isWinner: game.winner?.userId?.toString() === userId,
          winner: game.winner,
          totalRounds: game.totalRounds,
          completedAt: game.completedAt,
        })),
        pagination: {
          total: totalGames,
          limit: parseInt(limit),
          skip: parseInt(skip),
          hasMore: parseInt(skip) + parseInt(limit) < totalGames,
        },
      },
    });
  } catch (error) {
    console.error("Get game history error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching game history",
      error: error.message,
    });
  }
};

export const getActiveGame = async (req, res) => {
  try {
    const { tableCode } = req.params;

    const game = await Game.findOne({ tableCode, status: "active" });

    if (!game) {
      return res.status(404).json({
        success: false,
        message: "No active game found for this table",
      });
    }

    res.status(200).json({
      success: true,
      data: {
        game: {
          id: game._id,
          tableCode: game.tableCode,
          matchFee: game.matchFee,
          prize: game.prize,
          initialGamePoint: game.initialGamePoint,
          currentGamePoint: game.currentGamePoint,
          players: game.players,
          rounds: game.rounds,
          status: game.status,
          winningThreshold: game.winningThreshold,
          isExtended: game.isExtended,
          extensionCount: game.extensionCount,
          totalRounds: game.totalRounds,
        },
      },
    });
  } catch (error) {
    console.error("Get active game error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching active game",
      error: error.message,
    });
  }
};
