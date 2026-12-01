# Battle Tanks

A real-time multiplayer tank game for the web. Players sign up, create or join a room, and battle each other live in the browser. Every move, shot and chat message travels through SignalR, so all players see the same game state at the same time.

I built it as my individual capstone for the Programming 6 course at Jala University (2026).

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Angular 22, NgRx, TypeScript, @microsoft/signalr |
| Backend | ASP.NET Core (.NET 8), SignalR, Entity Framework Core, JWT authentication, BCrypt |
| Data | PostgreSQL (three regional shards), Redis (sessions and cache) |
| Messaging | MQTT (EMQX) |
| Performance | k6, Artillery, JMeter, MiniProfiler, InfluxDB, Grafana |
| Infrastructure | Docker Compose |

## Features

- Sign up and log in with JWT; passwords hashed with BCrypt
- Create, list and join game rooms
- Real-time game hub: movement, shooting, destructible blocks, power-ups, damage, scores and end of game
- In-game chat
- Global ranking of top players
- Player sessions stored in Redis for fast lookups
- Region-based database sharding (default, USA, EU) through a shard router service
- Game events published over MQTT

## Architecture

```
Angular client  ──HTTP──▶  REST API (Auth, Room, Ranking)  ──▶  PostgreSQL shards
       │                          │
       └──WebSocket──▶  SignalR GameHub  ──▶  Redis (sessions, cache)
                                  │
                                  └──▶  MQTT broker (game events)
```

## Performance work

Performance was a big part of this project. The `k6`, `artillery` and `jmeter` folders hold the load tests I wrote:

- `k6/auth-test.js`: login and register under load
- `k6/signalr-test.js` and `k6/signalr-chat-test.js`: many players connected to the game hub at once
- `artillery/artillery-test.yml`: HTTP load scenarios
- `jmeter/`: authentication load plans

Results were sent to InfluxDB and visualized in Grafana (`grafana/dashboard.json`). Based on them I added database indexes, cached sessions in Redis instead of querying PostgreSQL, compared bulk inserts against single inserts, and split data by region. The `api/benchmark` endpoints exist to measure these changes.

## Running it locally

Requirements: Docker, .NET 8 SDK, Node.js and the Angular CLI.

1. Copy `.env.example` to `.env` and set your own passwords.
2. Start the infrastructure:
   ```
   docker compose up -d
   ```
3. Set the backend secrets (connection string and a JWT key of at least 32 characters):
   ```
   cd backend
   dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=battle_tanks;Username=postgres;Password=<your password>"
   dotnet user-secrets set "Jwt:Key" "<a long random key>"
   dotnet ef database update
   dotnet run
   ```
4. Start the frontend:
   ```
   cd frontend
   npm install
   npm start
   ```
5. Open http://localhost:4200

## API overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in and get a JWT |
| GET | `/api/room` | List rooms |
| POST | `/api/room` | Create a room |
| PUT | `/api/room/{id}/join` | Join a room |
| GET | `/api/ranking` | Top players |
| WS | `/gamehub` | SignalR hub for the live game |

## Author

Fabiana Moreno, Software Engineering student at Jala University
