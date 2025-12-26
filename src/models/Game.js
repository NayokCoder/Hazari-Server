import mongoose from "mongoose";

const gamePlayerSchema = new mongoose.Schema({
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
  totalScore: {
    type: Number,
    default: 0,
  },
  isAuthor: {
    type: Boolean,
    default: false,
  },
});

const roundSchema = new mongoose.Schema({
  roundNumber: {
    type: Number,
    required: true,
  },
  players: [
    {
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      name: String,
      points: {
        type: Number,
        required: true,
      },
    },
  ],
  totalPoints: {
    type: Number,
    default: 360,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const gameSchema = new mongoose.Schema(
  {
    tableCode: {
      type: String,
      required: true,
      index: true,
    },
    tableId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Table",
      required: true,
    },
    players: [gamePlayerSchema],
    rounds: [roundSchema],
    matchFee: {
      type: Number,
      required: true,
    },
    prize: {
      type: Number,
      required: true,
    },
    initialGamePoint: {
      type: Number,
      required: true,
    },
    currentGamePoint: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "completed", "cancelled"],
      default: "active",
    },
    winningThreshold: {
      type: Number,
      default: 1000,
    },
    isExtended: {
      type: Boolean,
      default: false,
    },
    extensionCount: {
      type: Number,
      default: 0,
    },
    winner: {
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      name: String,
      finalScore: Number,
      finalRoundPoints: Number,
      winAmount: Number,
    },
    completedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Virtual for total rounds
gameSchema.virtual("totalRounds").get(function () {
  return this.rounds.length;
});

// Index for faster queries
gameSchema.index({ tableCode: 1, status: 1 });
gameSchema.index({ "players.userId": 1, createdAt: -1 });

gameSchema.set("toJSON", { virtuals: true });
gameSchema.set("toObject", { virtuals: true });

const Game = mongoose.model("Game", gameSchema);

export default Game;
