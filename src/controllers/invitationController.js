import Invitation from "../models/Invitation.js";
import User from "../models/User.js";
import Table from "../models/Table.js";
import Transaction from "../models/Transaction.js";
import mongoose from "mongoose";

// Send invitation
export const sendInvitation = async (req, res) => {
  try {
    const { tableCode, fromUserId, toPlayerId, position } = req.body;

    // Validate inputs
    if (!tableCode || !fromUserId || !toPlayerId || !position) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    // Validate position
    if (position < 2 || position > 4) {
      return res.status(400).json({
        success: false,
        message: "Position must be between 2 and 4",
      });
    }

    // Get table details
    const table = await Table.findOne({ tableCode });
    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Table not found",
      });
    }

    // Check if table is full
    if (table.players.length >= 4) {
      return res.status(400).json({
        success: false,
        message: "Table is already full",
      });
    }

    // Check if position is already taken
    const positionTaken = table.players.some((p) => p.position === position);
    if (positionTaken) {
      return res.status(400).json({
        success: false,
        message: `Position ${position} is already taken`,
      });
    }

    // Get sender details
    const fromUser = await User.findById(fromUserId);
    if (!fromUser) {
      return res.status(404).json({
        success: false,
        message: "Sender not found",
      });
    }

    // Check if sender is the table author
    if (table.author.toString() !== fromUserId) {
      return res.status(403).json({
        success: false,
        message: "Only table author can send invitations",
      });
    }

    // Find user by player ID
    const toUser = await User.findOne({ playerId: toPlayerId });
    if (!toUser) {
      return res.status(404).json({
        success: false,
        message: `Player with ID ${toPlayerId} not found`,
      });
    }

    // Check if user is already in the table
    const alreadyInTable = table.players.some((p) => p.userId.toString() === toUser._id.toString());
    if (alreadyInTable) {
      return res.status(400).json({
        success: false,
        message: "Player is already in this table",
      });
    }

    // Check if invitation already exists
    const existingInvitation = await Invitation.findOne({
      tableCode,
      toPlayerId,
      status: "pending",
    });

    if (existingInvitation) {
      return res.status(400).json({
        success: false,
        message: "Invitation already sent to this player",
      });
    }

    // Create invitation
    const invitation = await Invitation.create({
      tableCode,
      fromUser: fromUser._id,
      fromUserName: fromUser.name,
      fromPlayerId: fromUser.playerId,
      toPlayerId,
      toUser: toUser._id,
      matchFee: table.matchFee,
      prize: table.prize,
      position,
      status: "pending",
      message: `${fromUser.name} invited you to join their Hazari table!`,
    });

    res.status(201).json({
      success: true,
      message: "Invitation sent successfully",
      data: {
        invitation: {
          id: invitation._id,
          tableCode: invitation.tableCode,
          fromUserName: invitation.fromUserName,
          fromPlayerId: invitation.fromPlayerId,
          toPlayerId: invitation.toPlayerId,
          matchFee: invitation.matchFee,
          prize: invitation.prize,
          position: invitation.position,
          status: invitation.status,
          createdAt: invitation.createdAt,
        },
      },
    });
  } catch (error) {
    console.error("Send invitation error:", error);
    res.status(500).json({
      success: false,
      message: "Error sending invitation",
      error: error.message,
    });
  }
};

// Get user's invitations
export const getUserInvitations = async (req, res) => {
  try {
    const { playerId } = req.params;
    const { status = "pending" } = req.query;

    const invitations = await Invitation.find({
      toPlayerId: playerId,
      status,
      expiresAt: { $gt: new Date() },
    })
      .sort({ createdAt: -1 })
      .limit(20);

    res.status(200).json({
      success: true,
      data: {
        invitations: invitations.map((inv) => ({
          id: inv._id,
          tableCode: inv.tableCode,
          fromUserName: inv.fromUserName,
          fromPlayerId: inv.fromPlayerId,
          matchFee: inv.matchFee,
          prize: inv.prize,
          position: inv.position,
          status: inv.status,
          message: inv.message,
          createdAt: inv.createdAt,
          expiresAt: inv.expiresAt,
        })),
      },
    });
  } catch (error) {
    console.error("Get invitations error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching invitations",
      error: error.message,
    });
  }
};

// Accept invitation
export const acceptInvitation = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { invitationId } = req.params;

    // Get invitation
    const invitation = await Invitation.findById(invitationId).session(session);
    if (!invitation) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: "Invitation not found",
      });
    }

    // Check if already processed
    if (invitation.status !== "pending") {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: `Invitation already ${invitation.status}`,
      });
    }

    // Check if expired
    if (invitation.expiresAt < new Date()) {
      invitation.status = "cancelled";
      await invitation.save({ session });
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Invitation has expired",
      });
    }

    // Get table
    const table = await Table.findOne({ tableCode: invitation.tableCode }).session(session);
    if (!table) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: "Table not found",
      });
    }

    // Check if table is full
    if (table.players.length >= 4) {
      invitation.status = "cancelled";
      await invitation.save({ session });
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: "Table is already full",
      });
    }

    // Check if position is taken
    const positionTaken = table.players.some((p) => p.position === invitation.position);
    if (positionTaken) {
      invitation.status = "cancelled";
      await invitation.save({ session });
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: `Position ${invitation.position} is already taken`,
      });
    }

    // Get user
    const user = await User.findById(invitation.toUser).session(session);
    if (!user) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Allow accepting invitation even with low balance - no balance check

    // Deduct match fee
    const balanceBefore = user.balance;
    user.balance -= table.matchFee;
    await user.save({ session, validateBeforeSave: false });

    // Add player to table
    table.players.push({
      userId: user._id,
      name: user.name,
      position: invitation.position,
      isAuthor: false,
      joinedAt: new Date(),
    });

    // If table is full, change status to playing
    if (table.players.length === 4) {
      table.status = "playing";
    }

    await table.save({ session });

    // Create transaction record
    await Transaction.create(
      [
        {
          userId: user._id,
          type: "game_fee",
          amount: table.matchFee,
          balanceBefore,
          balanceAfter: user.balance,
          description: `Match fee for table ${table.tableCode}`,
          relatedTableCode: table.tableCode,
          status: "completed",
        },
      ],
      { session }
    );

    // Update invitation status
    invitation.status = "accepted";
    await invitation.save({ session });

    await session.commitTransaction();

    res.status(200).json({
      success: true,
      message: "Invitation accepted successfully",
      data: {
        table: {
          tableCode: table.tableCode,
          status: table.status,
          currentPlayers: table.players.length,
          maxPlayers: table.maxPlayers,
        },
        newBalance: user.balance,
      },
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("Accept invitation error:", error);
    res.status(500).json({
      success: false,
      message: "Error accepting invitation",
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

// Reject invitation
export const rejectInvitation = async (req, res) => {
  try {
    const { invitationId } = req.params;

    const invitation = await Invitation.findById(invitationId);
    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: "Invitation not found",
      });
    }

    if (invitation.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: `Invitation already ${invitation.status}`,
      });
    }

    invitation.status = "rejected";
    await invitation.save();

    res.status(200).json({
      success: true,
      message: "Invitation rejected",
    });
  } catch (error) {
    console.error("Reject invitation error:", error);
    res.status(500).json({
      success: false,
      message: "Error rejecting invitation",
      error: error.message,
    });
  }
};

// Get table invitations (for table author)
export const getTableInvitations = async (req, res) => {
  try {
    const { tableCode } = req.params;

    const invitations = await Invitation.find({ tableCode })
      .sort({ createdAt: -1 })
      .limit(20);

    res.status(200).json({
      success: true,
      data: {
        invitations: invitations.map((inv) => ({
          id: inv._id,
          toPlayerId: inv.toPlayerId,
          position: inv.position,
          status: inv.status,
          createdAt: inv.createdAt,
        })),
      },
    });
  } catch (error) {
    console.error("Get table invitations error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching table invitations",
      error: error.message,
    });
  }
};
