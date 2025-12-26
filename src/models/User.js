import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    playerId: {
      type: String,
      unique: true,
      required: true,
      match: [/^\d{6}$/, "Player ID must be 6 digits"],
    },
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    mobileNumber: {
      type: String,
      required: [true, "Mobile number is required"],
      unique: true,
      trim: true,
      match: [/^\d{11}$/, "Please enter a valid 11-digit mobile number"],
    },
    balance: {
      type: Number,
      default: 0,
    },
    gamesWon: {
      type: Number,
      default: 0,
      min: 0,
    },
    gamesPlayed: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalWinnings: {
      type: Number,
      default: 0,
      min: 0,
    },
    perfectRounds: {
      type: Number,
      default: 0,
      min: 0,
    },
    zeroRounds: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Virtual for win rate
userSchema.virtual("winRate").get(function () {
  return this.gamesPlayed > 0 ? ((this.gamesWon / this.gamesPlayed) * 100).toFixed(1) : 0;
});

// Ensure virtuals are included in JSON
userSchema.set("toJSON", { virtuals: true });
userSchema.set("toObject", { virtuals: true });

const User = mongoose.model("User", userSchema);

export default User;
