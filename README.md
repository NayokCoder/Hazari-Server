# Hazari Card Game - Server

Backend API for the Hazari card game application built with Node.js, Express, and MongoDB.

## Features

✅ **User Authentication** - Signup/Login with mobile number
✅ **Wallet System** - Deposit, withdraw, transaction history
✅ **Game Tables** - Create, join, leave tables
✅ **Live Game Sessions** - Real-time score tracking
✅ **Leaderboard** - Global rankings and statistics
✅ **Transaction Management** - Secure money handling with MongoDB transactions

## Tech Stack

- **Node.js** - Runtime environment
- **Express** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM (Object Data Modeling)

## Project Structure

```
Server/
├── src/
│   ├── config/
│   │   └── db.js                 # MongoDB connection
│   ├── models/
│   │   ├── User.js               # User schema
│   │   ├── Transaction.js        # Transaction schema
│   │   ├── Table.js              # Game table schema
│   │   └── Game.js               # Game session schema
│   ├── controllers/
│   │   ├── authController.js     # Authentication logic
│   │   ├── userController.js     # User management
│   │   ├── walletController.js   # Wallet operations
│   │   ├── tableController.js    # Table management
│   │   ├── gameController.js     # Game logic
│   │   └── leaderboardController.js # Leaderboard
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── walletRoutes.js
│   │   ├── tableRoutes.js
│   │   ├── gameRoutes.js
│   │   └── leaderboardRoutes.js
│   ├── middleware/
│   │   ├── errorHandler.js       # Global error handler
│   │   └── notFound.js           # 404 handler
│   └── server.js                 # Main entry point
├── .env                          # Environment variables
├── package.json
├── API_DOCUMENTATION.md          # Full API docs
└── README.md
```

## Installation

1. **Install dependencies:**
```bash
npm install
```

2. **Configure environment variables:**
Create a `.env` file in the root directory:
```env
MONGODB_URI=mongodb+srv://your_connection_string
PORT=5000
```

3. **Start the server:**
```bash
# Production
npm start

# Development (with auto-restart)
npm run dev
```

The server will start on `http://localhost:5000`

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Users
- `GET /api/users/:id` - Get user profile
- `GET /api/users/:id/stats` - Get user statistics
- `PUT /api/users/:id` - Update user profile

### Wallet
- `GET /api/wallet/:userId` - Get balance
- `POST /api/wallet/deposit` - Deposit money
- `POST /api/wallet/withdraw` - Withdraw money
- `GET /api/wallet/:userId/transactions` - Transaction history

### Tables
- `POST /api/tables` - Create new table
- `GET /api/tables` - Get active tables
- `GET /api/tables/:tableCode` - Get table details
- `POST /api/tables/:tableCode/join` - Join table
- `POST /api/tables/:tableCode/leave` - Leave table

### Games
- `POST /api/games` - Start game
- `POST /api/games/:gameId/rounds` - Add round
- `PUT /api/games/:gameId/complete` - Complete game
- `GET /api/games/:gameId` - Get game details
- `GET /api/games/history/:userId` - User game history
- `GET /api/games/table/:tableCode/active` - Get active game

### Leaderboard
- `GET /api/leaderboard` - Global leaderboard
- `GET /api/leaderboard/user/:userId` - User rank
- `GET /api/leaderboard/recent-games` - Recent completed games

For detailed API documentation, see [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)

## Game Rules

### Scoring
- Each round must total **360 points** across 4 players
- First to **1000 points** wins
- If 2+ players reach 1000, game extends to **1500 points**
- At 1500, highest score wins

### Prize Structure
- Prize = Match Fee × 4
- Winner receives: Prize - Match Fee

### Example
- Match Fee: ₹100
- Prize Pool: ₹400
- Winner Gets: ₹300 (₹400 - ₹100 fee)

## Database Models

### User
- name, mobileNumber (unique), balance, gamesWon, gamesPlayed, totalWinnings

### Transaction
- userId, type (deposit/withdraw/game_fee/game_win), amount, balanceBefore, balanceAfter

### Table
- tableCode (unique), author, matchFee, prize, status, players[] (max 4)

### Game
- tableCode, players[], rounds[], matchFee, prize, winner, status, winningThreshold

## Features Implemented

- ✅ User registration and authentication
- ✅ Wallet management with transactions
- ✅ Table creation and player management
- ✅ Game session handling
- ✅ Round-by-round score tracking
- ✅ Automatic winner detection
- ✅ Prize distribution
- ✅ Game extension logic (1000 → 1500)
- ✅ Leaderboard and rankings
- ✅ Transaction history
- ✅ Error handling and validation
- ✅ MongoDB transactions for data integrity

## Testing

Test the API using curl:

```bash
# Create user
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name": "John Doe", "mobileNumber": "1234567890"}'

# Deposit money
curl -X POST http://localhost:5000/api/wallet/deposit \
  -H "Content-Type: application/json" \
  -d '{"userId": "USER_ID", "amount": 1000}'

# Create table
curl -X POST http://localhost:5000/api/tables \
  -H "Content-Type: application/json" \
  -d '{"userId": "USER_ID", "matchFee": 100}'
```

## Next Steps

To integrate with the client:

1. Update client API calls to use `http://localhost:5000`
2. Replace localStorage logic with API calls
3. Add JWT authentication (optional)
4. Implement WebSocket for real-time updates (optional)
5. Add payment gateway integration (for production)

## License

ISC

## Author

Nayok Coder
