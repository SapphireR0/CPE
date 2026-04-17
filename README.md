# RandomLab Backend (Phase 2 draft)

This is a very small Node/Express backend that supports **room** operations for your Kahoot-style game mode.

It keeps rooms **in memory** (no database) and is meant for local development / prototyping.

## Endpoints

- `POST /rooms`
  - Body: `{ gameSetId: string, mode: 'solo' | 'team', totalRounds: number }`
  - Response: `{ code, gameSetId, mode, totalRounds, status: 'waiting' | 'playing' | 'ended', players: [] }`

- `POST /rooms/:code/join`
  - Body: `{ name: string }`
  - Response: `{ room, player }`, where `player = { id, name }`

- `GET /rooms/:code`
  - Response: latest snapshot of the room

- `POST /rooms/:code/start`
  - Marks the room as `status = 'playing'` and returns the updated room.

## Running locally

```bash
cd backend
npm install
npm start
```

By default it listens on `http://localhost:4000`.

## Wiring to the app

On the React Native side you can call these endpoints with `fetch` from:

- Host flow:
  - `POST /rooms` when creating a room in GameRoomLobby
  - `POST /rooms/:code/start` when Host presses **Start Game**
- Player flow:
  - `POST /rooms/:code/join` when a player fills in the Join Game form
  - Optionally `GET /rooms/:code` on an interval to refresh player list / status

For real production use you should:

- Move this server to a proper hosting environment (e.g. Render, Railway, Fly.io, your own VPS, etc.)
- Replace the in-memory `rooms` map with a database
- Add authentication / rate limiting as needed
- (Optional) add WebSocket or a realtime service (Supabase Realtime, Firebase, etc.) instead of polling `GET /rooms/:code`.
