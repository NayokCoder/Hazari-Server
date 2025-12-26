import mongoose from "mongoose";

const invitationSchema = new mongoose.Schema(
  {
    tableCode: {
      type: String,
      required: true,
      ref: "Table",
    },
    fromUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    fromUserName: {
      type: String,
      required: true,
    },
    fromPlayerId: {
      type: String,
      required: true,
    },
    toPlayerId: {
      type: String,
      required: true,
      index: true,
    },
    toUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    matchFee: {
      type: Number,
      required: true,
    },
    prize: {
      type: Number,
      required: true,
    },
    position: {
      type: Number,
      required: true,
      min: 2,
      max: 4,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "cancelled"],
      default: "pending",
    },
    message: {
      type: String,
      default: "",
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
invitationSchema.index({ toPlayerId: 1, status: 1 });
invitationSchema.index({ tableCode: 1, status: 1 });
invitationSchema.index({ fromUser: 1 });

const Invitation = mongoose.model("Invitation", invitationSchema);

export default Invitation;
