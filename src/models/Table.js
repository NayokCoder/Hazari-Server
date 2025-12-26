import mongoose from "mongoose";

const playerSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  position: {
    type: Number,
    required: true,
    min: 1,
    max: 4,
  },
  isAuthor: {
    type: Boolean,
    default: false,
  },
  joinedAt: {
    type: Date,
    default: Date.now,
  },
});

const tableSchema = new mongoose.Schema(
  {
    tableCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    matchFee: {
      type: Number,
      required: true,
      min: 0,
    },
    prize: {
      type: Number,
      required: true,
    },
    gamePoint: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ["waiting", "playing", "completed", "cancelled"],
      default: "waiting",
    },
    players: [playerSchema],
    maxPlayers: {
      type: Number,
      default: 4,
    },
    currentGameId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Game",
    },
  },
  {
    timestamps: true,
  }
);

// Virtual for current player count
tableSchema.virtual("currentPlayers").get(function () {
  return this.players.length;
});

// Virtual to check if table is full
tableSchema.virtual("isFull").get(function () {
  return this.players.length >= this.maxPlayers;
});

// Index for faster queries
tableSchema.index({ tableCode: 1 });
tableSchema.index({ status: 1, createdAt: -1 });

tableSchema.set("toJSON", { virtuals: true });
tableSchema.set("toObject", { virtuals: true });

const Table = mongoose.model("Table", tableSchema);

export default Table;
