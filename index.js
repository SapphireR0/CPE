const express = require('express');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// In-memory room store for demo / development
// In production you should replace this with a real database.
// room shape:
// {
//   code, gameSetId, mode, totalRounds, timePerQuestion,
//   status: 'waiting' | 'playing' | 'ended',
//   players: [{ id, name, score, rp }],
//     score = quiz answer points only
//     rp    = RandomLab Points, earned from mini-games, spent in bonus shop
//   gameSet: GameSet | null,
//   answers: [{ playerId, questionId, selectedIndex, isCorrect, points }],
//   currentQuestionIndex, questionStartedAt,
//   timerPenalty: number  <- extra seconds to subtract from answer phase for all players
// }
const rooms = new Map(); // key: code, value: room object

function makeRoomCode() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// POST /rooms
// body: { gameSetId, mode, totalRounds, timePerQuestion?, playersPerTeam?, gameSet? }
app.post('/rooms', (req, res) => {
  const { gameSetId, mode, totalRounds, timePerQuestion, playersPerTeam, gameSet } = req.body || {};
  if (!gameSetId || !mode) {
    return res.status(400).json({ error: 'gameSetId and mode are required' });
  }

  let code;
  do {
    code = makeRoomCode();
  } while (rooms.has(code));

  const room = {
    code,
    gameSetId,
    mode,
    totalRounds: typeof totalRounds === 'number' && totalRounds > 0 ? totalRounds : 1,
    timePerQuestion: typeof timePerQuestion === 'number' && timePerQuestion > 0 ? timePerQuestion : 20,
    playersPerTeam: typeof playersPerTeam === 'number' && playersPerTeam > 0 ? playersPerTeam : 2,
    status: 'waiting',
    players: [],
    teams: [],
    gameSet: gameSet || null,
    answers: [],
    currentQuestionIndex: 0,
    questionStartedAt: null,
    timerPenalty: 0,
    mgDone: [], // tracks `${playerId}-${questionIndex}` for each player who finished mini-game
  };

  rooms.set(code, room);
  return res.status(201).json(room);
});

// POST /rooms/:code/join
// body: { name: string }
// returns: { room, player }
app.post('/rooms/:code/join', (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const { name } = req.body || {};

  const room = rooms.get(code);
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'name is required' });
  }
  if (room.status !== 'waiting') {
    return res.status(400).json({ error: 'Room is not accepting new players' });
  }

  const player = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name: String(name).trim(),
    score: 0,
    rp: 0,
  };
  room.players.push(player);

  return res.status(200).json({ room, player });
});

// GET /rooms/:code
// returns latest snapshot of the room
app.get('/rooms/:code', (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }
  return res.status(200).json(room);
});

// POST /rooms/:code/start
// mark room as playing, auto-assign unassigned players into teams if mode=team
app.post('/rooms/:code/start', (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  // Auto-assign unassigned players if team mode
  if (room.mode === 'team') {
    if (!Array.isArray(room.teams)) room.teams = [];
    const assignedIds = new Set(room.teams.flatMap((t) => t.memberIds));
    const unassigned = room.players.filter((p) => !assignedIds.has(p.id));
    const limit = room.playersPerTeam || 2;

    // Fill existing teams that have room
    for (const team of room.teams) {
      while (team.memberIds.length < limit && unassigned.length > 0) {
        team.memberIds.push(unassigned.shift().id);
      }
    }

    // Create new teams from remaining unassigned players
    let teamIdx = room.teams.length + 1;
    while (unassigned.length > 0) {
      const members = unassigned.splice(0, limit).map((p) => p.id);
      room.teams.push({
        id: `team-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: `ทีม ${teamIdx++}`,
        memberIds: members,
      });
    }
  }

  room.status = 'playing';
  room.currentQuestionIndex = 0;
  room.questionStartedAt = Date.now();
  return res.status(200).json(room);
});

// POST /rooms/:code/next-question — reset timerPenalty along with advance
app.post('/rooms/:code/next-question', (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }
  if (room.status !== 'playing') {
    return res.status(400).json({ error: 'Room is not in playing state' });
  }

  const { expectedIndex } = req.body || {};
  if (typeof expectedIndex !== 'number') {
    return res.status(400).json({ error: 'expectedIndex is required' });
  }

  // Idempotency guard — only advance if the caller still sees the same index
  if (room.currentQuestionIndex !== expectedIndex) {
    return res.status(200).json(room);
  }

  const totalQuestions = room.gameSet && Array.isArray(room.gameSet.questions)
    ? room.gameSet.questions.length
    : 0;

  if (expectedIndex + 1 >= totalQuestions) {
    room.status = 'ended';
  } else {
    room.currentQuestionIndex += 1;
    room.questionStartedAt = Date.now();
    room.timerPenalty = 0; // reset penalty each question
    room.mgDone = [];      // reset mini-game done tracking
  }

  return res.status(200).json(room);
});

// POST /rooms/:code/spend-points
// body: { playerId: string, amount: number }
// Deducts RP (RandomLab Points) from player. Used by bonus shop.
app.post('/rooms/:code/spend-points', (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  const { playerId, amount } = req.body || {};
  if (!playerId || typeof amount !== 'number' || amount <= 0) {
    return res.status(400).json({ error: 'playerId and positive amount are required' });
  }

  const player = room.players.find((p) => p.id === playerId);
  if (!player) {
    return res.status(404).json({ error: 'Player not found in this room' });
  }

  player.rp = Math.max(0, (player.rp || 0) - amount);
  return res.status(200).json(room);
});

// POST /rooms/:code/end
// mark room as ended when game is finished
app.post('/rooms/:code/end', (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }
  room.status = 'ended';
  return res.status(200).json(room);
});

// POST /rooms/:code/answer
// body: { playerId: string, questionId: string, selectedIndex?: number | null, points?: number }
// returns updated room with scores
app.post('/rooms/:code/answer', (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  const { playerId, questionId, selectedIndex, points } = req.body || {};
  if (!playerId || !questionId) {
    return res.status(400).json({ error: 'playerId and questionId are required' });
  }

  const player = room.players.find((p) => p.id === playerId);
  if (!player) {
    return res.status(404).json({ error: 'Player not found in this room' });
  }

  // คำนวณว่าตอบถูกไหม (รองรับเฉพาะข้อเลือกตอบแบบตัวเลือกเดียว mcq ก่อน)
  let isCorrect = false;
  if (room.gameSet && Array.isArray(room.gameSet.questions)) {
    const q = room.gameSet.questions.find((qq) => qq.id === questionId);
    if (q && q.answerType === 'mcq' && typeof q.correctOptionIndex === 'number') {
      if (typeof selectedIndex === 'number') {
        isCorrect = selectedIndex === q.correctOptionIndex;
      }
    }
  }

  const computedPoints = typeof points === 'number' ? points : isCorrect ? 10 : 0;

  player.score = (player.score || 0) + computedPoints;

  room.answers.push({
    playerId,
    questionId,
    selectedIndex: typeof selectedIndex === 'number' ? selectedIndex : null,
    isCorrect,
    points: computedPoints,
  });

  return res.status(200).json(room);
});

// POST /rooms/:code/earn-points
// body: { playerId, amount }  — adds RP from mini-game to player.rp
app.post('/rooms/:code/earn-points', (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const room = rooms.get(code);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  const { playerId, amount } = req.body || {};
  if (!playerId || typeof amount !== 'number' || amount < 0) {
    return res.status(400).json({ error: 'playerId and non-negative amount are required' });
  }
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return res.status(404).json({ error: 'Player not found' });
  player.rp = (player.rp || 0) + amount;
  return res.status(200).json(room);
});

// POST /rooms/:code/add-timer-penalty
// body: { questionIndex }  — adds 10s penalty to all players' answer phase for this question
app.post('/rooms/:code/add-timer-penalty', (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const room = rooms.get(code);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  const { questionIndex } = req.body || {};
  if (typeof questionIndex !== 'number') {
    return res.status(400).json({ error: 'questionIndex is required' });
  }
  // Only apply if still on the same question
  if (room.currentQuestionIndex === questionIndex) {
    room.timerPenalty = (room.timerPenalty || 0) + 10;
  }
  return res.status(200).json(room);
});

// POST /rooms/:code/mg-done
// body: { playerId, questionIndex }  — marks player as finished mini-game for this question
app.post('/rooms/:code/mg-done', (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const room = rooms.get(code);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  const { playerId, questionIndex } = req.body || {};
  if (!playerId || typeof questionIndex !== 'number') {
    return res.status(400).json({ error: 'playerId and questionIndex are required' });
  }
  if (!Array.isArray(room.mgDone)) room.mgDone = [];
  const key = `${playerId}-${questionIndex}`;
  if (!room.mgDone.includes(key)) {
    room.mgDone.push(key);
  }
  return res.status(200).json(room);
});

// POST /rooms/:code/join-team
// body: { requesterId, targetPlayerId }
// Requester joins target's team, or creates a new team with target if neither has one.
app.post('/rooms/:code/join-team', (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const room = rooms.get(code);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  if (room.status !== 'waiting') return res.status(400).json({ error: 'Game already started' });

  const { requesterId, targetPlayerId } = req.body || {};
  if (!requesterId || !targetPlayerId || requesterId === targetPlayerId) {
    return res.status(400).json({ error: 'requesterId and targetPlayerId required and must differ' });
  }

  const requester = room.players.find((p) => p.id === requesterId);
  const target = room.players.find((p) => p.id === targetPlayerId);
  if (!requester || !target) return res.status(404).json({ error: 'Player not found' });

  if (!Array.isArray(room.teams)) room.teams = [];
  const limit = room.playersPerTeam || 2;

  const requesterTeam = room.teams.find((t) => t.memberIds.includes(requesterId));
  const targetTeam = room.teams.find((t) => t.memberIds.includes(targetPlayerId));

  if (requesterTeam && targetTeam && requesterTeam.id === targetTeam.id) {
    return res.status(200).json(room); // already same team
  }

  // Remove requester from their current team
  if (requesterTeam) {
    requesterTeam.memberIds = requesterTeam.memberIds.filter((id) => id !== requesterId);
    if (requesterTeam.memberIds.length === 0) {
      room.teams = room.teams.filter((t) => t.id !== requesterTeam.id);
    }
  }

  if (targetTeam) {
    // Join target's team if not full
    if (targetTeam.memberIds.length >= limit) {
      return res.status(400).json({ error: 'ทีมเต็มแล้ว' });
    }
    targetTeam.memberIds.push(requesterId);
  } else {
    // Create new team with both
    const teamNum = room.teams.length + 1;
    room.teams.push({
      id: `team-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: `ทีม ${teamNum}`,
      memberIds: [targetPlayerId, requesterId],
    });
  }

  return res.status(200).json(room);
});

// POST /rooms/:code/leave-team
// body: { playerId }
app.post('/rooms/:code/leave-team', (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const room = rooms.get(code);
  if (!room) return res.status(404).json({ error: 'Room not found' });

  const { playerId } = req.body || {};
  if (!playerId) return res.status(400).json({ error: 'playerId required' });

  if (!Array.isArray(room.teams)) room.teams = [];
  const team = room.teams.find((t) => t.memberIds.includes(playerId));
  if (team) {
    team.memberIds = team.memberIds.filter((id) => id !== playerId);
    if (team.memberIds.length === 0) {
      room.teams = room.teams.filter((t) => t.id !== team.id);
    }
  }
  return res.status(200).json(room);
});

// POST /rooms/:code/set-team-name
// body: { teamId, name }
app.post('/rooms/:code/set-team-name', (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const room = rooms.get(code);
  if (!room) return res.status(404).json({ error: 'Room not found' });

  const { teamId, name } = req.body || {};
  if (!teamId || !name || !String(name).trim()) {
    return res.status(400).json({ error: 'teamId and name required' });
  }

  if (!Array.isArray(room.teams)) room.teams = [];
  const team = room.teams.find((t) => t.id === teamId);
  if (!team) return res.status(404).json({ error: 'Team not found' });

  team.name = String(name).trim();
  return res.status(200).json(room);
});

app.listen(port, () => {
  console.log(`RandomLab backend listening on port ${port}`);
});
