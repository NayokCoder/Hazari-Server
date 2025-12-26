import User from "../models/User.js";

// Generate unique 6-digit player ID
const generatePlayerId = async () => {
  let playerId;
  let isUnique = false;

  while (!isUnique) {
    // Generate random 6-digit number (100000 to 999999)
    playerId = Math.floor(100000 + Math.random() * 900000).toString();

    // Check if it already exists
    const existingPlayer = await User.findOne({ playerId });
    if (!existingPlayer) {
      isUnique = true;
    }
  }

  return playerId;
};

export const signup = async (req, res) => {
  try {
    const { name, mobileNumber } = req.body;

    // Validation
    if (!name || !mobileNumber) {
      return res.status(400).json({
        success: false,
        message: "Name and mobile number are required",
      });
    }

    // Check if mobile number already exists
    const existingUser = await User.findOne({ mobileNumber });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Mobile number already registered",
      });
    }

    // Generate unique player ID
    const playerId = await generatePlayerId();

    // Create new user
    const user = await User.create({
      playerId,
      name,
      mobileNumber,
      balance: 0,
      gamesWon: 0,
      gamesPlayed: 0,
      totalWinnings: 0,
    });

    res.status(201).json({
      success: true,
      message: "Account created successfully",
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
          perfectRounds: user.perfectRounds || 0,
          zeroRounds: user.zeroRounds || 0,
          createdAt: user.createdAt,
        },
      },
    });
  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({
      success: false,
      message: "Error creating account",
      error: error.message,
    });
  }
};

export const login = async (req, res) => {
  try {
    const { mobileNumber } = req.body;

    // Validation
    if (!mobileNumber) {
      return res.status(400).json({
        success: false,
        message: "Mobile number is required",
      });
    }

    // Find user
    const user = await User.findOne({ mobileNumber });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Mobile number not found. Please create an account first.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Account is deactivated. Please contact support.",
      });
    }

    res.status(200).json({
      success: true,
      message: `Welcome back, ${user.name}!`,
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
          perfectRounds: user.perfectRounds,
          zeroRounds: user.zeroRounds,
          winRate: user.winRate,
          createdAt: user.createdAt,
        },
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: "Error logging in",
      error: error.message,
    });
  }
};

export const getMe = async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required",
      });
    }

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
        user: {
          id: user._id,
          playerId: user.playerId,
          name: user.name,
          mobileNumber: user.mobileNumber,
          balance: user.balance,
          gamesWon: user.gamesWon,
          gamesPlayed: user.gamesPlayed,
          totalWinnings: user.totalWinnings,
          perfectRounds: user.perfectRounds,
          zeroRounds: user.zeroRounds,
          winRate: user.winRate,
          createdAt: user.createdAt,
        },
      },
    });
  } catch (error) {
    console.error("Get me error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching user data",
      error: error.message,
    });
  }
};
