# Quick Start Guide - Hazari Game Server

## 🚀 Start Server

```bash
cd Server
npm start
```

Server runs on: `http://localhost:5000`

---

## 📋 Complete API List

### 🔐 Authentication
```
POST   /api/auth/signup         - Register user
POST   /api/auth/login          - Login user
GET    /api/auth/me             - Get current user
```

### 👤 Users
```
GET    /api/users/:id           - Get profile
GET    /api/users/:id/stats     - Get statistics
PUT    /api/users/:id           - Update profile
```

### 💰 Wallet
```
GET    /api/wallet/:userId                    - Get balance
POST   /api/wallet/deposit                    - Add money
POST   /api/wallet/withdraw                   - Withdraw money
GET    /api/wallet/:userId/transactions       - Transaction history
```

### 🎲 Tables
```
POST   /api/tables                  - Create table
GET    /api/tables                  - List active tables
GET    /api/tables/:tableCode       - Table details
POST   /api/tables/:tableCode/join  - Join table
POST   /api/tables/:tableCode/leave - Leave table
```

### 🎮 Games
```
POST   /api/games                           - Start game
POST   /api/games/:gameId/rounds            - Add round
PUT    /api/games/:gameId/complete          - Complete game
GET    /api/games/:gameId                   - Game details
GET    /api/games/history/:userId           - User game history
GET    /api/games/table/:tableCode/active   - Active game by table
```

### 🏆 Leaderboard
```
GET    /api/leaderboard                - Global leaderboard
GET    /api/leaderboard/user/:userId   - User rank
GET    /api/leaderboard/recent-games   - Recent games
```

---

## 🎯 Quick Test Flow

### 1. Create User & Add Money
```bash
# Signup
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name": "Player 1", "mobileNumber": "1111111111"}'

# Response: Copy the "id" from the response
# Let's say: USER_ID_1 = "6941b76a870de2e928e81482"

# Deposit ₹1000
curl -X POST http://localhost:5000/api/wallet/deposit \
  -H "Content-Type: application/json" \
  -d '{"userId": "USER_ID_1", "amount": 1000}'
```

### 2. Create Game Table
```bash
# Create table with ₹100 match fee
curl -X POST http://localhost:5000/api/tables \
  -H "Content-Type: application/json" \
  -d '{"userId": "USER_ID_1", "matchFee": 100}'

# Response: Copy the "tableCode"
# Let's say: TABLE_CODE = "HGS-560611"
```

### 3. Add More Players
```bash
# Create 3 more users and make them join
# Repeat signup and deposit for each user
# Then make them join the table:

curl -X POST http://localhost:5000/api/tables/HGS-560611/join \
  -H "Content-Type: application/json" \
  -d '{"userId": "USER_ID_2"}'

curl -X POST http://localhost:5000/api/tables/HGS-560611/join \
  -H "Content-Type: application/json" \
  -d '{"userId": "USER_ID_3"}'

curl -X POST http://localhost:5000/api/tables/HGS-560611/join \
  -H "Content-Type: application/json" \
  -d '{"userId": "USER_ID_4"}'
```

### 4. Start Game
```bash
curl -X POST http://localhost:5000/api/games \
  -H "Content-Type: application/json" \
  -d '{"tableCode": "HGS-560611"}'

# Response: Copy the game "id"
# Let's say: GAME_ID = "6941b7f0870de2e928e814a0"
```

### 5. Play Rounds
```bash
# Round 1 (Total must = 360)
curl -X POST http://localhost:5000/api/games/GAME_ID/rounds \
  -H "Content-Type: application/json" \
  -d '{
    "roundData": {
      "players": [
        {"userId": "USER_ID_1", "name": "Player 1", "points": 120},
        {"userId": "USER_ID_2", "name": "Player 2", "points": 80},
        {"userId": "USER_ID_3", "name": "Player 3", "points": 90},
        {"userId": "USER_ID_4", "name": "Player 4", "points": 70}
      ]
    }
  }'

# Add more rounds until someone reaches 1000 points
```

### 6. Complete Game
```bash
# Once a winner is detected (someone reaches 1000/1500)
curl -X PUT http://localhost:5000/api/games/GAME_ID/complete
```

---

## 📊 Check Results

```bash
# Check wallet balance
curl http://localhost:5000/api/wallet/USER_ID_1

# Check leaderboard
curl http://localhost:5000/api/leaderboard

# Check user stats
curl http://localhost:5000/api/users/USER_ID_1/stats

# Check transaction history
curl http://localhost:5000/api/wallet/USER_ID_1/transactions
```

---

## 🎮 Game Rules Reminder

- **Players:** 4 players per table
- **Points per Round:** Exactly 360 total
- **Win Condition:** First to 1000 points
- **Extension:** If 2+ reach 1000, extends to 1500
- **Prize:** Match Fee × 4
- **Winner Gets:** Prize - Match Fee

Example:
- Match Fee: ₹100
- Prize Pool: ₹400
- Winner Receives: ₹300

---

## 🗂️ MongoDB Collections

After running the server, you'll have these collections:

- `users` - All registered users
- `transactions` - All money transactions
- `tables` - All game tables
- `games` - All game sessions

---

## 🔧 Troubleshooting

**Server won't start?**
- Check MongoDB connection in `.env`
- Make sure MongoDB is running
- Run `npm install` first

**API returns errors?**
- Check request body format (must be valid JSON)
- Verify all required fields are included
- Check user has sufficient balance for operations

**Can't create table?**
- User must have balance ≥ match fee
- User must exist in database

**Can't add round?**
- Total points must equal 360
- Game must be in "active" status
- Round data must include all 4 players

---

## 📝 Environment Variables

Your `.env` file should have:
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/hazari
PORT=5000
```

---

## 🎉 That's It!

Your Hazari Game Server is fully functional with:
- ✅ User management
- ✅ Wallet system
- ✅ Table management
- ✅ Game logic
- ✅ Leaderboard
- ✅ Transaction tracking

Ready to integrate with your Next.js client!
