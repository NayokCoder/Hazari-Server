# Hazari Game API Documentation

## Base URL
```
http://localhost:5000
```

## API Endpoints

### Authentication

#### 1. Signup
- **URL:** `/api/auth/signup`
- **Method:** `POST`
- **Body:**
```json
{
  "name": "John Doe",
  "mobileNumber": "1234567890"
}
```
- **Response:**
```json
{
  "success": true,
  "message": "Account created successfully",
  "data": {
    "user": {
      "id": "...",
      "name": "John Doe",
      "mobileNumber": "1234567890",
      "balance": 0,
      "gamesWon": 0,
      "gamesPlayed": 0,
      "totalWinnings": 0,
      "createdAt": "..."
    }
  }
}
```

#### 2. Login
- **URL:** `/api/auth/login`
- **Method:** `POST`
- **Body:**
```json
{
  "mobileNumber": "1234567890"
}
```

#### 3. Get Current User
- **URL:** `/api/auth/me`
- **Method:** `GET`
- **Query Params:** `?userId=...`

---

### User Management

#### 1. Get User Profile
- **URL:** `/api/users/:id`
- **Method:** `GET`

#### 2. Get User Stats
- **URL:** `/api/users/:id/stats`
- **Method:** `GET`
- **Response:** Includes recent games and statistics

#### 3. Update User Profile
- **URL:** `/api/users/:id`
- **Method:** `PUT`
- **Body:**
```json
{
  "name": "Updated Name"
}
```

---

### Wallet Management

#### 1. Get Wallet Balance
- **URL:** `/api/wallet/:userId`
- **Method:** `GET`

#### 2. Deposit Money
- **URL:** `/api/wallet/deposit`
- **Method:** `POST`
- **Body:**
```json
{
  "userId": "...",
  "amount": 1000,
  "description": "Initial deposit"
}
```

#### 3. Withdraw Money
- **URL:** `/api/wallet/withdraw`
- **Method:** `POST`
- **Body:**
```json
{
  "userId": "...",
  "amount": 500,
  "description": "Withdrawal"
}
```

#### 4. Get Transaction History
- **URL:** `/api/wallet/:userId/transactions`
- **Method:** `GET`
- **Query Params:** `?limit=20&skip=0`

---

### Table Management

#### 1. Create Table
- **URL:** `/api/tables`
- **Method:** `POST`
- **Body:**
```json
{
  "userId": "...",
  "matchFee": 100
}
```
- **Note:** Table code is auto-generated (e.g., HGS-123456)

#### 2. Get Active Tables
- **URL:** `/api/tables`
- **Method:** `GET`
- **Query Params:** `?status=waiting&limit=20`

#### 3. Get Table Details
- **URL:** `/api/tables/:tableCode`
- **Method:** `GET`

#### 4. Join Table
- **URL:** `/api/tables/:tableCode/join`
- **Method:** `POST`
- **Body:**
```json
{
  "userId": "..."
}
```

#### 5. Leave Table
- **URL:** `/api/tables/:tableCode/leave`
- **Method:** `POST`
- **Body:**
```json
{
  "userId": "..."
}
```

---

### Game Management

#### 1. Start Game
- **URL:** `/api/games`
- **Method:** `POST`
- **Body:**
```json
{
  "tableCode": "HGS-123456"
}
```

#### 2. Add Round
- **URL:** `/api/games/:gameId/rounds`
- **Method:** `POST`
- **Body:**
```json
{
  "roundData": {
    "players": [
      { "userId": "...", "name": "Player 1", "points": 90 },
      { "userId": "...", "name": "Player 2", "points": 90 },
      { "userId": "...", "name": "Player 3", "points": 90 },
      { "userId": "...", "name": "Player 4", "points": 90 }
    ]
  }
}
```
- **Note:** Total points must equal 360

#### 3. Complete Game
- **URL:** `/api/games/:gameId/complete`
- **Method:** `PUT`
- **Note:** Awards prize to winner and updates all player stats

#### 4. Get Game Details
- **URL:** `/api/games/:gameId`
- **Method:** `GET`

#### 5. Get Game History
- **URL:** `/api/games/history/:userId`
- **Method:** `GET`
- **Query Params:** `?limit=10&skip=0`

#### 6. Get Active Game by Table
- **URL:** `/api/games/table/:tableCode/active`
- **Method:** `GET`

---

### Leaderboard

#### 1. Get Global Leaderboard
- **URL:** `/api/leaderboard`
- **Method:** `GET`
- **Query Params:** `?limit=50&sortBy=totalWinnings`
- **Sort Options:** `totalWinnings`, `gamesWon`, `winRate`

#### 2. Get User Rank
- **URL:** `/api/leaderboard/user/:userId`
- **Method:** `GET`

#### 3. Get Recent Games
- **URL:** `/api/leaderboard/recent-games`
- **Method:** `GET`
- **Query Params:** `?limit=20`

---

## Game Rules

### Scoring System
- Each round must total exactly **360 points**
- Winning threshold: **1000 points**
- If 2+ players reach 1000 simultaneously, game extends to **1500 points**
- At 1500, the highest score wins

### Prize Structure
- Prize = Match Fee × 4
- Winner receives: Prize - Match Fee
- Example: ₹100 match fee → ₹400 prize → ₹300 net win

### Table Status Flow
1. **waiting** - Accepting players (1-3 players)
2. **playing** - Game in progress (4 players)
3. **completed** - Game finished
4. **cancelled** - All players left

---

## Error Responses

All error responses follow this format:
```json
{
  "success": false,
  "message": "Error description"
}
```

Common HTTP Status Codes:
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `404` - Not Found
- `500` - Internal Server Error

---

## Testing the API

You can test the API using curl, Postman, or any HTTP client.

Example curl commands:

```bash
# Signup
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name": "Test User", "mobileNumber": "1234567890"}'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"mobileNumber": "1234567890"}'

# Deposit money
curl -X POST http://localhost:5000/api/wallet/deposit \
  -H "Content-Type: application/json" \
  -d '{"userId": "USER_ID", "amount": 1000}'

# Create table
curl -X POST http://localhost:5000/api/tables \
  -H "Content-Type: application/json" \
  -d '{"userId": "USER_ID", "matchFee": 100}'
```

---

## MongoDB Models

### User Model
- name, mobileNumber, balance, gamesWon, gamesPlayed, totalWinnings

### Transaction Model
- userId, type, amount, balanceBefore, balanceAfter, description

### Table Model
- tableCode, author, matchFee, prize, status, players[]

### Game Model
- tableCode, players[], rounds[], matchFee, prize, winner, status

---

## Development

### Run Server
```bash
npm start
```

### Run with Nodemon (auto-restart)
```bash
npm run dev
```

### Environment Variables
Create a `.env` file with:
```
MONGODB_URI=your_mongodb_connection_string
PORT=5000
```
