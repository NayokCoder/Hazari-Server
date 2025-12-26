import Table from "../models/Table.js";
import User from "../models/User.js";
import Transaction from "../models/Transaction.js";
import Game from "../models/Game.js";
import mongoose from "mongoose";
// import { io } from "../server.js"; // Removed for serverless deployment

// Generate unique table code
const generateTableCode = () => {
  const prefix = "HGS";
  const randomNum = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${randomNum}`;
};

export const createTable = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { userId, matchFee, gamePoint, tableCode: requestedTableCode } = req.body;

    console.log("📋 Create Table Request:", { userId, matchFee, gamePoint, tableCode: requestedTableCode });

    if (!userId || matchFee == null || matchFee < 0 || gamePoint == null || gamePoint < 0) {
      await session.abortTransaction();
      console.error("❌ Validation failed:", { userId, matchFee, gamePoint });
      return res.status(400).json({
        success: false,
        message: "User ID, match fee, and game point are required",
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

    // Allow creating table even with zero balance - no balance check

    // Use tableCode from client if provided, otherwise generate one
    let tableCode;
    if (requestedTableCode) {
      // Check if the requested table code already exists
      const existing = await Table.findOne({ tableCode: requestedTableCode }).session(session);
      if (existing) {
        await session.abortTransaction();
        return res.status(400).json({
          success: false,
          message: "Table code already exists",
        });
      }
      tableCode = requestedTableCode;
    } else {
      // Generate unique table code
      let isUnique = false;
      while (!isUnique) {
        tableCode = generateTableCode();
        const existing = await Table.findOne({ tableCode }).session(session);
        if (!isUnique) isUnique = true;
      }
    }

    const prize = matchFee * 4;

    // Create table
    const table = await Table.create(
      [
        {
          tableCode,
          author: user._id,
          matchFee,
          prize,
          gamePoint,
          status: "waiting",
          players: [
            {
              userId: user._id,
              name: user.name,
              position: 1,
              isAuthor: true,
              joinedAt: new Date(),
            },
          ],
        },
      ],
      { session }
    );

    // Deduct match fee from user balance
    const balanceBefore = user.balance;
    user.balance -= matchFee;
    await user.save({ session, validateBeforeSave: false });

    // Create transaction record
    await Transaction.create(
      [
        {
          userId: user._id,
          type: "game_fee",
          amount: matchFee,
          balanceBefore,
          balanceAfter: user.balance,
          description: `Match fee for table ${tableCode}`,
          relatedTableCode: tableCode,
          status: "completed",
        },
      ],
      { session }
    );

    await session.commitTransaction();

    console.log("✅ Table created successfully:", table[0].tableCode);

    const tableData = {
      id: table[0]._id,
      tableCode: table[0].tableCode,
      matchFee: table[0].matchFee,
      prize: table[0].prize,
      gamePoint: table[0].gamePoint,
      status: table[0].status,
      players: table[0].players,
      currentPlayers: table[0].players.length,
      maxPlayers: table[0].maxPlayers,
      createdAt: table[0].createdAt,
    };

    // Emit socket event for table update - Disabled for serverless
    // io.to(`table-${table[0].tableCode}`).emit("table-updated", tableData);

    res.status(201).json({
      success: true,
      message: "Table created successfully",
      data: {
        table: tableData,
        newBalance: user.balance,
      },
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("❌ Create table error:", error);
    console.error("❌ Error details:", error.message);
    res.status(500).json({
      success: false,
      message: "Error creating table",
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

export const joinTable = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { tableCode } = req.params;
    const { userId } = req.body;

    if (!userId) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "User ID is required",
      });
    }

    const table = await Table.findOne({ tableCode }).session(session);
    if (!table) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: "Table not found",
      });
    }

    if (table.status !== "waiting") {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Table is not accepting new players",
      });
    }

    if (table.players.length >= table.maxPlayers) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Table is full",
      });
    }

    // Check if user already in table
    const alreadyJoined = table.players.some((p) => p.userId.toString() === userId);
    if (alreadyJoined) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "You are already in this table",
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

    // Allow joining even with zero balance - no balance check

    // Add player to table
    const position = table.players.length + 1;
    table.players.push({
      userId: user._id,
      name: user.name,
      position,
      isAuthor: false,
      joinedAt: new Date(),
    });

    // If table is full, change status to playing
    if (table.players.length === table.maxPlayers) {
      table.status = "playing";
    }

    await table.save({ session });

    // Deduct match fee
    const balanceBefore = user.balance;
    user.balance -= table.matchFee;
    await user.save({ session, validateBeforeSave: false });

    // Create transaction record
    await Transaction.create(
      [
        {
          userId: user._id,
          type: "game_fee",
          amount: table.matchFee,
          balanceBefore,
          balanceAfter: user.balance,
          description: `Match fee for table ${tableCode}`,
          relatedTableCode: tableCode,
          status: "completed",
        },
      ],
      { session }
    );

    await session.commitTransaction();

    const tableData = {
      id: table._id,
      tableCode: table.tableCode,
      matchFee: table.matchFee,
      prize: table.prize,
      gamePoint: table.gamePoint,
      status: table.status,
      players: table.players,
      currentPlayers: table.players.length,
      maxPlayers: table.maxPlayers,
    };

    // Emit socket event for table update - Disabled for serverless
    // io.to(`table-${tableCode}`).emit("table-updated", tableData);

    res.status(200).json({
      success: true,
      message: "Successfully joined table",
      data: {
        table: tableData,
        newBalance: user.balance,
      },
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("Join table error:", error);
    res.status(500).json({
      success: false,
      message: "Error joining table",
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

export const getTableDetails = async (req, res) => {
  try {
    const { tableCode } = req.params;

    const table = await Table.findOne({ tableCode }).populate("players.userId", "name mobileNumber").populate("author", "name playerId");

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Table not found",
      });
    }

    res.status(200).json({
      success: true,
      data: {
        table: {
          id: table._id,
          tableCode: table.tableCode,
          author: table.author,
          matchFee: table.matchFee,
          prize: table.prize,
          gamePoint: table.gamePoint,
          status: table.status,
          players: table.players,
          currentPlayers: table.players.length,
          maxPlayers: table.maxPlayers,
          isFull: table.isFull,
          createdAt: table.createdAt,
        },
      },
    });
  } catch (error) {
    console.error("Get table details error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching table details",
      error: error.message,
    });
  }
};

export const getActiveTables = async (req, res) => {
  try {
    const { status = "waiting", limit = 20 } = req.query;

    const tables = await Table.find({ status })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .populate("author", "name");

    res.status(200).json({
      success: true,
      data: {
        tables: tables.map((table) => ({
          id: table._id,
          tableCode: table.tableCode,
          matchFee: table.matchFee,
          prize: table.prize,
          gamePoint: table.gamePoint,
          status: table.status,
          authorName: table.author?.name,
          currentPlayers: table.players.length,
          maxPlayers: table.maxPlayers,
          isFull: table.isFull,
          createdAt: table.createdAt,
        })),
      },
    });
  } catch (error) {
    console.error("Get active tables error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching tables",
      error: error.message,
    });
  }
};

export const leaveTable = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { tableCode } = req.params;
    const { userId } = req.body;

    const table = await Table.findOne({ tableCode }).session(session);
    if (!table) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: "Table not found",
      });
    }

    if (table.status === "playing") {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Cannot leave table while game is in progress",
      });
    }

    const playerIndex = table.players.findIndex((p) => p.userId.toString() === userId);
    if (playerIndex === -1) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "You are not in this table",
      });
    }

    // Remove player
    table.players.splice(playerIndex, 1);

    // If no players left, mark table as cancelled
    if (table.players.length === 0) {
      table.status = "cancelled";
    }

    await table.save({ session });

    // Refund match fee
    const user = await User.findById(userId).session(session);
    const balanceBefore = user.balance;
    user.balance += table.matchFee;
    await user.save({ session, validateBeforeSave: false });

    // Create refund transaction
    await Transaction.create(
      [
        {
          userId: user._id,
          type: "refund",
          amount: table.matchFee,
          balanceBefore,
          balanceAfter: user.balance,
          description: `Refund for leaving table ${tableCode}`,
          relatedTableCode: tableCode,
          status: "completed",
        },
      ],
      { session }
    );

    await session.commitTransaction();

    // Emit socket event for table update - Disabled for serverless
    // io.to(`table-${tableCode}`).emit("table-updated", {
    //   tableCode,
    //   status: table.status,
    //   players: table.players,
    //   currentPlayers: table.players.length,
    // });

    res.status(200).json({
      success: true,
      message: "Successfully left table",
      data: {
        newBalance: user.balance,
      },
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("Leave table error:", error);
    res.status(500).json({
      success: false,
      message: "Error leaving table",
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

export const resetTable = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { tableCode } = req.params;

    const table = await Table.findOne({ tableCode }).session(session);
    if (!table) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: "Table not found",
      });
    }

    // Keep all players, just reset table status
    table.status = "playing"; // Set to playing so game can start
    table.currentGameId = null;

    await table.save({ session });

    console.log("✅ Table reset successfully:", tableCode);

    // Auto-start new game with same players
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

    console.log("✅ New game auto-started after reset:", game[0]._id);

    res.status(200).json({
      success: true,
      message: "Table reset and new game started successfully",
      data: {
        table: {
          id: table._id,
          tableCode: table.tableCode,
          matchFee: table.matchFee,
          prize: table.prize,
          gamePoint: table.gamePoint,
          status: table.status,
          players: table.players,
          currentPlayers: table.players.length,
          maxPlayers: table.maxPlayers,
          createdAt: table.createdAt,
        },
        game: {
          id: game[0]._id,
          tableCode: game[0].tableCode,
          initialGamePoint: game[0].initialGamePoint,
          currentGamePoint: game[0].currentGamePoint,
          players: game[0].players,
          status: game[0].status,
        },
      },
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("❌ Reset table error:", error);
    res.status(500).json({
      success: false,
      message: "Error resetting table",
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};
