import express from "express";
import cors from "cors";
import mongoose from "mongoose";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get("/", async (req, res) => {
  try {
    const dbStatus = mongoose.connection.readyState === 1 ? "connected" : "disconnected";
    res.json({
      success: true,
      message: "Hazari Game API is running",
      version: "1.0.0",
      database: dbStatus,
      endpoints: {
        auth: "/api/auth",
        users: "/api/users",
        wallet: "/api/wallet",
        tables: "/api/tables",
        games: "/api/games",
        leaderboard: "/api/leaderboard",
        invitations: "/api/invitations",
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Database connection middleware
app.use(async (req, res, next) => {
  try {
    if (!process.env.MONGODB_URI) {
      return res.status(500).json({
        success: false,
        message: "MONGODB_URI not configured",
      });
    }

    if (mongoose.connection.readyState === 0) {
      console.log("Connecting to MongoDB...");
      await mongoose.connect(process.env.MONGODB_URI);
      console.log("MongoDB connected");
    }
    next();
  } catch (error) {
    console.error("Database error:", error);
    res.status(500).json({
      success: false,
      message: "Database connection failed",
      error: error.message
    });
  }
});

// Dynamic import routes to catch errors
let routesLoaded = false;
let loadError = null;

const loadRoutes = async () => {
  if (routesLoaded) return true;

  try {
    const [
      { default: authRoutes },
      { default: userRoutes },
      { default: walletRoutes },
      { default: tableRoutes },
      { default: gameRoutes },
      { default: leaderboardRoutes },
      { default: invitationRoutes },
      { default: errorHandler },
      { default: notFound },
    ] = await Promise.all([
      import("../src/routes/authRoutes.js"),
      import("../src/routes/userRoutes.js"),
      import("../src/routes/walletRoutes.js"),
      import("../src/routes/tableRoutes.js"),
      import("../src/routes/gameRoutes.js"),
      import("../src/routes/leaderboardRoutes.js"),
      import("../src/routes/invitationRoutes.js"),
      import("../src/middleware/errorHandler.js"),
      import("../src/middleware/notFound.js"),
    ]);

    app.use("/api/auth", authRoutes);
    app.use("/api/users", userRoutes);
    app.use("/api/wallet", walletRoutes);
    app.use("/api/tables", tableRoutes);
    app.use("/api/games", gameRoutes);
    app.use("/api/leaderboard", leaderboardRoutes);
    app.use("/api/invitations", invitationRoutes);
    app.use(notFound);
    app.use(errorHandler);

    routesLoaded = true;
    console.log("✅ All routes loaded successfully");
    return true;
  } catch (error) {
    loadError = error;
    console.error("❌ Failed to load routes:", error);
    return false;
  }
};

// Load routes on first request
app.use(async (req, res, next) => {
  if (req.path === "/") return next(); // Skip for health check

  if (!routesLoaded && !loadError) {
    const loaded = await loadRoutes();
    if (!loaded) {
      return res.status(500).json({
        success: false,
        message: "Failed to load API routes",
        error: loadError?.message || "Unknown error",
        stack: loadError?.stack
      });
    }
  } else if (loadError) {
    return res.status(500).json({
      success: false,
      message: "API routes failed to load",
      error: loadError.message,
      stack: loadError.stack
    });
  }

  next();
});

// Export handler for Vercel serverless
export default async (req, res) => {
  return app(req, res);
};
