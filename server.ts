import express from 'express';
import http from 'http';
import { Server as SocketServer } from 'socket.io';
import path from 'path';
import fs from 'fs';
import { 
  Player, 
  GameMove, 
  GameState, 
  Room, 
  ChatMessage, 
  PlayerStats, 
  Achievement, 
  MatchHistoryItem, 
  GlobalDashboardStats 
} from './src/types.js';

// Setup storage paths
const DATABASE_FILE = path.join(process.cwd(), 'database.json');

// Interface for simulated Relational Database
interface RelationalDB {
  users: Player[];
  rooms: { id: string; code: string; status: 'waiting' | 'playing' | 'ended'; createdAt: string }[];
  roomPlayers: { id: string; roomId: string; userId: string; role: 'player' | 'spectator' }[];
  matches: { id: string; roomId: string; winnerId: string | 'draw' | null; startedAt: string; endedAt: string | null }[];
  moves: GameMove[];
  messages: ChatMessage[];
  statistics: Record<string, PlayerStats>;
  achievements: Achievement[];
  friends: Record<string, string[]>; // mapping nickname -> array of friend nicknames
}

// Initial DB template
const initialDBStatus: RelationalDB = {
  users: [],
  rooms: [],
  roomPlayers: [],
  matches: [],
  moves: [],
  messages: [],
  statistics: {},
  achievements: [],
  friends: {}
};

// Thread-safe DB Manager
class DatabaseManager {
  private cache: RelationalDB;

  constructor() {
    this.cache = { ...initialDBStatus };
    this.load();
  }

  private load() {
    try {
      if (fs.existsSync(DATABASE_FILE)) {
        const data = fs.readFileSync(DATABASE_FILE, 'utf-8');
        this.cache = JSON.parse(data);
        // Ensure all keys exist
        this.cache.friends = this.cache.friends || {};
        this.cache.achievements = this.cache.achievements || [];
        this.cache.statistics = this.cache.statistics || {};
        this.cache.messages = this.cache.messages || [];
        this.cache.moves = this.cache.moves || [];
        this.cache.matches = this.cache.matches || [];
        this.cache.roomPlayers = this.cache.roomPlayers || [];
        this.cache.rooms = this.cache.rooms || [];
        this.cache.users = this.cache.users || [];
      } else {
        this.save();
      }
    } catch (err) {
      console.error('Error loading database, resetting...', err);
      this.cache = { ...initialDBStatus };
      this.save();
    }
  }

  public save() {
    try {
      fs.writeFileSync(DATABASE_FILE, JSON.stringify(this.cache, null, 2), 'utf-8');
    } catch (err) {
      console.error('Error writing database file', err);
    }
  }

  public get() {
    return this.cache;
  }
}

const db = new DatabaseManager();

// Create Express and HTTP Servers
const app = express();
const server = http.createServer(app);
const io = new SocketServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  },
  pingTimeout: 30000,
  pingInterval: 15000
});

app.use(express.json());

// Matchmaking Queue
interface QueuePlayer {
  socketId: string;
  player: Player;
}
let matchmakingQueue: QueuePlayer[] = [];

// Room states in memory for active gaming sockets
interface ActiveRoom {
  config: Room;
  reconnectTimers: Record<string, NodeJS.Timeout>; // userId -> timer
  typingPlayers: Set<string>; // userIds
}
const activeRooms: Record<string, ActiveRoom> = {};

// Map to track active user socket mappings: userId -> socketId
const userSockets = new Map<string, string>();

function getOnlineUsers() {
  const store = db.get();
  const rawOnline = store.users.filter(u => u.status === 'online' && !u.id.startsWith('usr_bot_'));
  
  // Find who is in game
  const inGameUserIds = new Set<string>();
  Object.values(activeRooms).forEach(active => {
    if (active.config.status === 'playing') {
      active.config.players.forEach(p => inGameUserIds.add(p.id));
    }
  });

  // Find who is in matchmaking queue
  const queueUserIds = new Set(matchmakingQueue.map(q => q.player.id));

  return rawOnline.map(u => {
    let state: 'online' | 'in_game' | 'searching' = 'online';
    if (inGameUserIds.has(u.id)) {
      state = 'in_game';
    } else if (queueUserIds.has(u.id)) {
      state = 'searching';
    }
    return {
      id: u.id,
      nickname: u.nickname,
      avatar: u.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(u.nickname)}`,
      status: state
    };
  });
}

function broadcastLobbyState() {
  const store = db.get();
  const onlineUsers = getOnlineUsers();
  io.to('global_lobby').emit('lobby:stats', {
    onlineCount: store.users.filter(u => u.status === 'online').length,
    queueCount: matchmakingQueue.length,
    activeGames: Object.keys(activeRooms).length
  });
  io.to('global_lobby').emit('lobby:online_users', onlineUsers);
}

// Helper: Generate Nickname list
const ADJECTIVES = ['Shadow', 'Pixel', 'Lucky', 'Dark', 'Thunder', 'Neon', 'Cosmic', 'Solar', 'Cyber', 'Frost', 'Iron', 'Ghost'];
const NOUNS = ['Fox', 'Wolf', 'Tiger', 'Knight', 'Cat', 'Raptor', 'Viper', 'Shaman', 'Titan', 'Specter', 'Ninja', 'Reaper'];

function generateNickname(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const suffix = Math.floor(100 + Math.random() * 900);
  return `${adj}${noun}${suffix}`;
}

// User Profile fetching/creating or updating
function getOrCreateUser(nickname: string): Player {
  const store = db.get();
  let user = store.users.find(u => u.nickname.toLowerCase() === nickname.toLowerCase());
  
  if (!user) {
    user = {
      id: 'usr_' + Math.random().toString(36).substr(2, 9),
      nickname: nickname,
      avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(nickname)}`,
      status: 'online',
      createdAt: new Date().toISOString()
    };
    store.users.push(user);

    // Bootstrap Stats
    store.statistics[user.id] = {
      userId: user.id,
      nickname: user.nickname,
      wins: 0,
      losses: 0,
      draws: 0,
      gamesPlayed: 0,
      winRate: 0,
      longestWinStreak: 0,
      currentWinStreak: 0
    };
    db.save();
  }
  return user;
}

// REST APIs
// 1. Leaderboard
app.get('/api/leaderboard', (req, res) => {
  const store = db.get();
  const list = Object.values(store.statistics)
    .sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.winRate - a.winRate;
    })
    .slice(0, 50)
    .map(stat => {
      const u = store.users.find(usr => usr.id === stat.userId);
      return {
        ...stat,
        avatar: u ? u.avatar : `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(stat.nickname)}`
      };
    });
  res.json(list);
});

// 2. Player Profile & Achievements
app.get('/api/user/:nickname/profile', (req, res) => {
  const store = db.get();
  const nickname = req.params.nickname;
  const user = store.users.find(u => u.nickname.toLowerCase() === nickname.toLowerCase());
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const stats = store.statistics[user.id] || {
    userId: user.id,
    nickname: user.nickname,
    wins: 0,
    losses: 0,
    draws: 0,
    gamesPlayed: 0,
    winRate: 0,
    longestWinStreak: 0,
    currentWinStreak: 0
  };

  const achievements = store.achievements.filter(a => a.userId === user.id);
  const friends = store.friends[user.nickname.toLowerCase()] || [];

  res.json({
    user,
    stats,
    achievements,
    friends
  });
});

// 3. Global Dashboard Status (Admin Panel Stats)
app.get('/api/admin/dashboard', (req, res) => {
  const store = db.get();
  
  // Total stats from JSON database
  const totalPlayers = store.users.length;
  const onlinePlayers = store.users.filter(u => u.status === 'online').length;
  const activeRoomsCount = Object.keys(activeRooms).length;
  
  // Games played today
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const gamesPlayedToday = store.matches.filter(m => m.endedAt && m.endedAt >= oneDayAgo).length;
  
  // Total messages sent
  const chatMessagesSent = store.messages.length;

  const dashboard: GlobalDashboardStats = {
    totalPlayers,
    onlinePlayers: Math.max(onlinePlayers, matchmakingQueue.length),
    activeRooms: activeRoomsCount,
    gamesPlayedToday,
    matchmakingQueueSize: matchmakingQueue.length,
    chatMessagesSent
  };

  res.json(dashboard);
});

// 4. API to generate random nicknames
app.get('/api/nickname/random', (req, res) => {
  res.json({ nickname: generateNickname() });
});

// 5. Query simple global analytics
app.get('/api/analytics', (req, res) => {
  const store = db.get();
  const roomsCount = Object.keys(activeRooms).length;
  res.json({
    onlinePlayers: matchmakingQueue.length + store.users.filter(u => u.status === 'online').length,
    activeRoomsCount: roomsCount,
    totalGamesPlayed: store.matches.length
  });
});

// 6. Match history with replays list
app.get('/api/history', (req, res) => {
  const store = db.get();
  const playerNickname = req.query.nickname as string;
  
  if (!playerNickname) {
    // Return last 20 overall matches
    const recent = store.matches
      .slice(-20)
      .reverse()
      .map(match => {
        const roomPlayers = store.roomPlayers.filter(rp => rp.roomId === match.roomId);
        const playerIds = roomPlayers.map(p => p.userId);
        const usersInMatch = store.users.filter(u => playerIds.includes(u.id));
        const opponent = usersInMatch.map(u => u.nickname).join(' vs ') || 'Unknown Players';
        
        const winner = match.winnerId === 'draw' ? 'Draw' : (store.users.find(u => u.id === match.winnerId)?.nickname || 'Draw');
        
        const matchMoves = store.moves.filter(m => m.matchId === match.id);

        return {
          id: match.id,
          date: match.startedAt,
          opponent,
          result: match.winnerId === 'draw' ? 'draw' : (match.winnerId ? 'won' : 'active'),
          winnerName: winner,
          duration: match.endedAt ? `${Math.round((new Date(match.endedAt).getTime() - new Date(match.startedAt).getTime()) / 1000)}s` : 'Active',
          moves: matchMoves
        };
      });
    return res.json(recent);
  }

  const user = store.users.find(u => u.nickname.toLowerCase() === playerNickname.toLowerCase());
  if (!user) {
    return res.json([]);
  }

  // Find matches where user was a RoomPlayer
  const userRoomPlayerRecords = store.roomPlayers.filter(rp => rp.userId === user.id);
  const roomIds = userRoomPlayerRecords.map(rp => rp.roomId);

  const userMatches = store.matches
    .filter(m => roomIds.includes(m.roomId))
    .slice(-30)
    .reverse()
    .map(match => {
      const roomPlayersList = store.roomPlayers.filter(rp => rp.roomId === match.roomId);
      const isPlayer = roomPlayersList.some(rp => rp.userId === user.id && rp.role === 'player');
      
      const opponentRecord = roomPlayersList.find(rp => rp.userId !== user.id && rp.role === 'player');
      const opponentUser = opponentRecord ? store.users.find(u => u.id === opponentRecord.userId) : null;
      const opponentNickname = opponentUser ? opponentUser.nickname : 'Spectated Game';

      let matchResult: 'win' | 'loss' | 'draw' = 'draw';
      if (match.winnerId === 'draw') {
        matchResult = 'draw';
      } else if (match.winnerId === user.id) {
        matchResult = 'win';
      } else if (match.winnerId && match.winnerId !== user.id) {
        matchResult = 'loss';
      }

      const matchMoves = store.moves.filter(m => m.matchId === match.id);

      return {
        id: match.id,
        date: match.startedAt,
        opponent: opponentNickname,
        result: matchResult,
        status: isPlayer ? 'Played' : 'Spectated',
        duration: match.endedAt ? `${Math.round((new Date(match.endedAt).getTime() - new Date(match.startedAt).getTime()) / 1000)}s` : 'Aborted',
        moves: matchMoves
      };
    });

  res.json(userMatches);
});

// Helper: Tic-Tac-Toe Checker
const WIN_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

function checkWinner(board: (string | null)[]): { winnerSymbol: 'X' | 'O' | null, winningCells: number[] | null } {
  for (const combo of WIN_COMBINATIONS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winnerSymbol: board[a] as 'X' | 'O', winningCells: combo };
    }
  }
  return { winnerSymbol: null, winningCells: null };
}

// BOT PLAYER INTELLIGENT ROUTINES
const BOT_NICKNAMES = ['CyberBot', 'AlphaBot 9000', 'DeltaZero', 'PixelMind', 'GlitchMaster', 'QuantumX', 'NeoOmega', 'DeepGrid'];

const BOT_GREETINGS = [
  "Beep boop! Standard dueling protocols initialized.",
  "Good luck human! Predictive victory model is loading...",
  "Let's see if you can break my grid optimization algorithms.",
  "Analyzing corner options... ready to compete!"
];

const BOT_WIN_COMMENTS = [
  "Victory achieved! Predictable defensive layout detected.",
  "My matrix arrays completed successfully. Well tried, human!",
  "Beep boop! Compiled win records in 1.4 milliseconds.",
  "Excellent match. Telemetry logs saved to local disk storage."
];

const BOT_LOSE_COMMENTS = [
  "Core override! Loss registered. Excellent positional skills, human!",
  "Error 404: Victory not found. That corner play was statistically superior.",
  "Beep! You have unlocked optimal master strategies. Bravo!",
  "An outstanding performance! Modifying learning weights for rematch."
];

const BOT_DRAW_COMMENTS = [
  "Perfect game parity. No structural flaws detected.",
  "Draw match. Grid elements fully optimized by both actors.",
  "Maximum board capacity achieved. Parallel play computed.",
  "No remaining options. Well defended!"
];

function botSendMessage(roomId: string, message: string) {
  const active = activeRooms[roomId];
  if (!active) return;
  
  const botPlayer = active.config.players.find(p => p.id.startsWith('usr_bot_'));
  if (!botPlayer) return;

  const store = db.get();
  const newMsg: ChatMessage = {
    id: 'msg_' + Math.random().toString(36).substr(2, 9),
    roomId,
    userId: botPlayer.id,
    nickname: botPlayer.nickname,
    message,
    createdAt: new Date().toISOString()
  };

  active.config.messages.push(newMsg);
  store.messages.push(newMsg);
  db.save();

  io.to(roomId).emit('message:received', newMsg);
}

function computeBotMove(board: (string | null)[], botSymbol: 'X' | 'O'): number {
  const opponentSymbol = botSymbol === 'X' ? 'O' : 'X';

  // 1. Can bot win in this move?
  for (let i = 0; i < 9; i++) {
    if (board[i] === null) {
      board[i] = botSymbol;
      const { winnerSymbol } = checkWinner(board);
      board[i] = null;
      if (winnerSymbol === botSymbol) {
        return i;
      }
    }
  }

  // 2. Can opponent win in their next move? Block them!
  for (let i = 0; i < 9; i++) {
    if (board[i] === null) {
      board[i] = opponentSymbol;
      const { winnerSymbol } = checkWinner(board);
      board[i] = null;
      if (winnerSymbol === opponentSymbol) {
        return i;
      }
    }
  }

  // 3. Take center if available
  if (board[4] === null) {
    return 4;
  }

  // 4. Take free corners
  const corners = [0, 2, 6, 8].filter(c => board[c] === null);
  if (corners.length > 0) {
    return corners[Math.floor(Math.random() * corners.length)];
  }

  // 5. Take free edges
  const edges = [1, 3, 5, 7].filter(e => board[e] === null);
  if (edges.length > 0) {
    return edges[Math.floor(Math.random() * edges.length)];
  }

  return -1;
}

function triggerBotMove(roomId: string) {
  const active = activeRooms[roomId];
  if (!active || !active.config.game || active.config.game.status !== 'active') return;

  const game = active.config.game;
  const turnSymbol = game.turn;
  const turnPlayer = turnSymbol === 'X' ? game.playerX : game.playerO;

  if (!turnPlayer || !turnPlayer.id.startsWith('usr_bot_')) return;

  // Simulate typing indicator
  setTimeout(() => {
    const act = activeRooms[roomId];
    if (act && act.config.game && act.config.game.status === 'active') {
      io.to(roomId).emit('typing:updated', [turnPlayer.nickname]);
    }
  }, 250);

  // Bot makes move after delay (e.g. 1100ms)
  setTimeout(() => {
    const activeCurrent = activeRooms[roomId];
    if (!activeCurrent || !activeCurrent.config.game || activeCurrent.config.game.status !== 'active') return;
    const gameCurrent = activeCurrent.config.game;
    if (gameCurrent.turn !== turnSymbol) return;

    const cell = computeBotMove(gameCurrent.board, turnSymbol);
    if (cell === -1) return;

    executeBotMove(roomId, cell, turnSymbol);
  }, 1100);
}

function executeBotMove(roomId: string, cell: number, symbol: 'X' | 'O') {
  const active = activeRooms[roomId];
  if (!active || !active.config.game || active.config.game.status !== 'active') return;

  const game = active.config.game;
  const botPlayer = symbol === 'X' ? game.playerX : game.playerO;
  if (!botPlayer) return;

  // Clear typing
  io.to(roomId).emit('typing:updated', []);

  // Commit Move
  game.board[cell] = symbol;

  const store = db.get();
  const currentMatchRecord = store.matches.find(m => m.roomId === roomId && m.endedAt === null);
  const matchId = currentMatchRecord ? currentMatchRecord.id : 'mtch_unknown';

  const newMove: GameMove = {
    id: 'move_' + Math.random().toString(36).substr(2, 9),
    matchId,
    moveNumber: game.moves.length + 1,
    playerId: botPlayer.id,
    nickname: botPlayer.nickname,
    cell,
    symbol,
    timestamp: new Date().toISOString()
  };

  game.moves.push(newMove);
  store.moves.push(newMove);

  const { winnerSymbol, winningCells } = checkWinner(game.board);

  if (winnerSymbol) {
    const winner = winnerSymbol === 'X' ? game.playerX : game.playerO;
    const loser = winnerSymbol === 'X' ? game.playerO : game.playerX;

    game.winnerId = winner ? winner.id : null;
    game.winningCells = winningCells;
    game.status = 'completed';
    game.endedAt = new Date().toISOString();

    if (currentMatchRecord) {
      currentMatchRecord.winnerId = winner ? winner.id : null;
      currentMatchRecord.endedAt = game.endedAt;
    }

    if (winner && !winner.id.startsWith('usr_bot_')) {
      const winStats = store.statistics[winner.id];
      if (winStats) {
        winStats.wins += 1;
        winStats.gamesPlayed += 1;
        winStats.currentWinStreak += 1;
        if (winStats.currentWinStreak > winStats.longestWinStreak) {
          winStats.longestWinStreak = winStats.currentWinStreak;
        }
        winStats.winRate = Math.round((winStats.wins / winStats.gamesPlayed) * 100);
      }
    }

    if (loser && !loser.id.startsWith('usr_bot_')) {
      const loseStats = store.statistics[loser.id];
      if (loseStats) {
        loseStats.losses += 1;
        loseStats.gamesPlayed += 1;
        loseStats.currentWinStreak = 0;
        loseStats.winRate = Math.round((loseStats.wins / loseStats.gamesPlayed) * 100);
      }
    }

    db.save();

    if (winner && !winner.id.startsWith('usr_bot_')) {
      checkAndUnlockAchievements(winner.id, (ach) => {
        io.to(roomId).emit('achievement:unlocked', { player: winner, achievementName: ach.achievementName, description: ach.description });
      });
    }
    if (loser && !loser.id.startsWith('usr_bot_')) {
      checkAndUnlockAchievements(loser.id, (ach) => {
        io.to(roomId).emit('achievement:unlocked', { player: loser, achievementName: ach.achievementName, description: ach.description });
      });
    }

    // Bot congratulates or celebrates
    const botComment = winner && winner.id.startsWith('usr_bot_')
      ? BOT_WIN_COMMENTS[Math.floor(Math.random() * BOT_WIN_COMMENTS.length)]
      : BOT_LOSE_COMMENTS[Math.floor(Math.random() * BOT_LOSE_COMMENTS.length)];
    
    setTimeout(() => {
      botSendMessage(roomId, botComment);
    }, 400);

    io.to(roomId).emit('room:updated', active.config);
    io.to(roomId).emit('game:ended', { winnerId: game.winnerId, winningCells });

  } else if (game.board.every(cell => cell !== null)) {
    game.winnerId = 'draw';
    game.status = 'completed';
    game.endedAt = new Date().toISOString();

    if (currentMatchRecord) {
      currentMatchRecord.winnerId = 'draw';
      currentMatchRecord.endedAt = game.endedAt;
    }

    if (game.playerX && !game.playerX.id.startsWith('usr_bot_')) {
      const px = store.statistics[game.playerX.id];
      if (px) {
        px.draws += 1;
        px.gamesPlayed += 1;
        px.winRate = Math.round((px.wins / px.gamesPlayed) * 100);
      }
    }
    if (game.playerO && !game.playerO.id.startsWith('usr_bot_')) {
      const po = store.statistics[game.playerO.id];
      if (po) {
        po.draws += 1;
        po.gamesPlayed += 1;
        po.winRate = Math.round((po.wins / po.gamesPlayed) * 100);
      }
    }
    db.save();

    const drawComment = BOT_DRAW_COMMENTS[Math.floor(Math.random() * BOT_DRAW_COMMENTS.length)];
    setTimeout(() => {
      botSendMessage(roomId, drawComment);
    }, 400);

    io.to(roomId).emit('room:updated', active.config);
    io.to(roomId).emit('game:ended', { winnerId: 'draw', winningCells: null });

  } else {
    game.turn = game.turn === 'X' ? 'O' : 'X';
    io.to(roomId).emit('room:updated', active.config);

    const nextPlayer = game.turn === 'X' ? game.playerX : game.playerO;
    if (nextPlayer && nextPlayer.id.startsWith('usr_bot_')) {
      triggerBotMove(roomId);
    }
  }
}

// Achievement checking logic
function checkAndUnlockAchievements(userId: string, emitCallback: (achievement: Achievement) => void) {
  const store = db.get();
  const stats = store.statistics[userId];
  if (!stats) return;

  const currentAchRecord = store.achievements.filter(a => a.userId === userId);
  const award = (name: string, desc: string) => {
    if (currentAchRecord.some(a => a.achievementName === name)) return;
    const newAch: Achievement = {
      id: 'ach_' + Math.random().toString(36).substr(2, 9),
      userId,
      achievementName: name,
      description: desc,
      unlockedAt: new Date().toISOString()
    };
    store.achievements.push(newAch);
    db.save();
    emitCallback(newAch);
  };

  if (stats.wins >= 1) {
    award('First Win', 'Win your very first TicTacLive match!');
  }
  if (stats.wins >= 10) {
    award('10 Wins', 'Win 10 matches on the global arena.');
  }
  if (stats.wins >= 50) {
    award('50 Wins', 'Win 50 matches. You are becoming a grandmaster!');
  }
  if (stats.wins >= 100) {
    award('100 Wins', 'Legend! Win 100 matches to achieve divinity.');
  }
  if (stats.longestWinStreak >= 5) {
    award('Win Streak 5', 'Maintain a continuous winning streak of 5 games.');
  }
  if (stats.longestWinStreak >= 10) {
    award('Win Streak 10', 'Phenomenal! Claim victory 10 games in a row.');
  }
}

// Clean room helpers for socket connection loss
function removeActiveRoom(roomId: string) {
  const active = activeRooms[roomId];
  if (!active) return;
  
  // Clear any reconnect timers
  Object.values(active.reconnectTimers).forEach(timer => clearTimeout(timer));
  delete activeRooms[roomId];

  // Mark room ended in SQLite DB cache
  const store = db.get();
  const roomRecord = store.rooms.find(r => r.id === roomId);
  if (roomRecord) {
    roomRecord.status = 'ended';
    db.save();
  }
}

// REALTIME WEBSOCKET (SOCKET.IO) HANDLERS
io.on('connection', (socket) => {
  let currentUserId: string | null = null;
  let currentUserNickname: string | null = null;
  let currentRoomId: string | null = null;

  console.log(`Socket connected: ${socket.id}`);

  // Socket: Join Public Global Lobby
  socket.on('lobby:join', (data: { nickname: string, avatar?: string }) => {
    const user = getOrCreateUser(data.nickname);
    currentUserId = user.id;
    currentUserNickname = user.nickname;
    
    // Set user socket mapping
    userSockets.set(user.id, socket.id);

    // Set status online
    const store = db.get();
    const userDb = store.users.find(u => u.id === user.id);
    if (userDb) {
      userDb.status = 'online';
      if (data.avatar) {
        userDb.avatar = data.avatar;
        user.avatar = data.avatar;
      }
      db.save();
    }

    socket.join('global_lobby');
    
    // Broadcast stats & online list
    broadcastLobbyState();
  });

  // Socket: Friends System Actions
  socket.on('friend:add', (data: { nickname: string, friendNickname: string }) => {
    const store = db.get();
    const userNickLower = data.nickname.toLowerCase();
    const friendNickLower = data.friendNickname.trim().toLowerCase();

    const friendUser = store.users.find(u => u.nickname.toLowerCase() === friendNickLower);
    if (!friendUser) {
      socket.emit('friend:error', { message: 'Player with that nickname not found!' });
      return;
    }

    if (userNickLower === friendNickLower) {
      socket.emit('friend:error', { message: 'Cannot add yourself as a friend.' });
      return;
    }

    const currentFriendsList = store.friends[userNickLower] || [];
    if (!currentFriendsList.includes(friendUser.nickname)) {
      currentFriendsList.push(friendUser.nickname);
      store.friends[userNickLower] = currentFriendsList;
      db.save();
    }

    socket.emit('friend:updated', currentFriendsList);
  });

  socket.on('friend:remove', (data: { nickname: string, friendNickname: string }) => {
    const store = db.get();
    const userNickLower = data.nickname.toLowerCase();
    const friendNickLower = data.friendNickname.toLowerCase();

    let list = store.friends[userNickLower] || [];
    list = list.filter(name => name.toLowerCase() !== friendNickLower);
    store.friends[userNickLower] = list;
    db.save();

    socket.emit('friend:updated', list);
  });

  // Socket: Play Random Opponent (Matchmaking Queue Join)
  socket.on('matchmaking:join', (data: { nickname: string }) => {
    const user = getOrCreateUser(data.nickname);
    currentUserId = user.id;
    currentUserNickname = user.nickname;

    // Remove if already in queue
    matchmakingQueue = matchmakingQueue.filter(p => p.player.id !== user.id);

    // Enqueue
    matchmakingQueue.push({
      socketId: socket.id,
      player: user
    });

    console.log(`Player added to matchmaking queue: ${user.nickname}. Current queue: ${matchmakingQueue.length}`);
    
    // Notify clients of queue updates
    broadcastLobbyState();

    // Check matchmaking
    if (matchmakingQueue.length >= 2) {
      const p1 = matchmakingQueue.shift()!;
      const p2 = matchmakingQueue.shift()!;

      // Create random match room code
      const roomCode = 'MATCH' + Math.floor(100 + Math.random() * 900);
      const roomId = 'rm_' + Math.random().toString(36).substr(2, 9);

      // Create room in DB cache
      const store = db.get();
      const roomRecord = {
        id: roomId,
        code: roomCode,
        status: 'playing' as const,
        createdAt: new Date().toISOString()
      };
      store.rooms.push(roomRecord);

      // Add both as Room players
      store.roomPlayers.push({ id: 'rp_' + Math.random().toString(36).substr(2, 9), roomId, userId: p1.player.id, role: 'player' });
      store.roomPlayers.push({ id: 'rp_' + Math.random().toString(36).substr(2, 9), roomId, userId: p2.player.id, role: 'player' });

      // Create Match record
      const matchId = 'mtch_' + Math.random().toString(36).substr(2, 9);
      store.matches.push({
        id: matchId,
        roomId,
        winnerId: null,
        startedAt: new Date().toISOString(),
        endedAt: null
      });
      db.save();

      // Configure Active Match state
      const initialGame: GameState = {
        board: Array(9).fill(null),
        turn: Math.random() > 0.5 ? 'X' : 'O',
        playerX: p1.player,
        playerO: p2.player,
        winnerId: null,
        winningCells: null,
        moves: [],
        rematchRequests: [],
        startedAt: new Date().toISOString(),
        status: 'active'
      };

      const customRoom: Room = {
        id: roomId,
        code: roomCode,
        status: 'playing',
        players: [p1.player, p2.player],
        spectators: [],
        game: initialGame,
        messages: [],
        createdAt: new Date().toISOString()
      };

      activeRooms[roomId] = {
        config: customRoom,
        reconnectTimers: {},
        typingPlayers: new Set()
      };

      // Push events to both matching users
      io.to(p1.socketId).emit('matchmaking:matched', { room: customRoom, symbol: 'X' });
      io.to(p2.socketId).emit('matchmaking:matched', { room: customRoom, symbol: 'O' });

      console.log(`Match created automatically: Room ${roomCode} for ${p1.player.nickname} vs ${p2.player.nickname}`);
    }
  });

  // Socket: Cancel Matchmaking Queue
  socket.on('matchmaking:leave', (data: { nickname: string }) => {
    matchmakingQueue = matchmakingQueue.filter(pq => pq.player.nickname.toLowerCase() !== data.nickname.toLowerCase());
    console.log(`Player left matchmaking queue: ${data.nickname}. Current queue: ${matchmakingQueue.length}`);
    
    broadcastLobbyState();
  });

  // Socket: Create Private Room
  socket.on('room:create', (data: { nickname: string }) => {
    const user = getOrCreateUser(data.nickname);
    currentUserId = user.id;
    currentUserNickname = user.nickname;

    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const numPart = Math.floor(100 + Math.random() * 900);
    const code = alphabet[Math.floor(Math.random() * 26)] + alphabet[Math.floor(Math.random() * 26)] + 'X' + numPart;
    const roomId = 'rm_' + Math.random().toString(36).substr(2, 9);

    const store = db.get();
    // Record Room in DB
    store.rooms.push({
      id: roomId,
      code,
      status: 'waiting',
      createdAt: new Date().toISOString()
    });

    store.roomPlayers.push({
      id: 'rp_' + Math.random().toString(36).substr(2, 9),
      roomId,
      userId: user.id,
      role: 'player'
    });
    db.save();

    const createdRoom: Room = {
      id: roomId,
      code,
      status: 'waiting',
      players: [user],
      spectators: [],
      game: null,
      messages: [],
      createdAt: new Date().toISOString()
    };

    activeRooms[roomId] = {
      config: createdRoom,
      reconnectTimers: {},
      typingPlayers: new Set()
    };

    currentUserNickname = user.nickname;
    currentRoomId = roomId;
    socket.join(roomId);

    socket.emit('room:created', createdRoom);

    broadcastLobbyState();
  });

  // Socket: Send Room Invitation
  socket.on('room:invite_send', (data: { targetUserId: string }) => {
    if (!currentUserId || !currentUserNickname) return;
    const store = db.get();
    
    // Create Private Room Code & active room (same as room:create)
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const numPart = Math.floor(100 + Math.random() * 900);
    const code = alphabet[Math.floor(Math.random() * 26)] + alphabet[Math.floor(Math.random() * 26)] + 'X' + numPart;
    const roomId = 'rm_' + Math.random().toString(36).substr(2, 9);

    store.rooms.push({
      id: roomId,
      code,
      status: 'waiting',
      createdAt: new Date().toISOString()
    });

    store.roomPlayers.push({
      id: 'rp_' + Math.random().toString(36).substr(2, 9),
      roomId,
      userId: currentUserId,
      role: 'player'
    });
    db.save();

    const user = getOrCreateUser(currentUserNickname);
    const createdRoom: Room = {
      id: roomId,
      code,
      status: 'waiting',
      players: [user],
      spectators: [],
      game: null,
      messages: [],
      createdAt: new Date().toISOString()
    };

    activeRooms[roomId] = {
      config: createdRoom,
      reconnectTimers: {},
      typingPlayers: new Set()
    };

    currentRoomId = roomId;
    socket.join(roomId);

    // Let sender know they successfully created the room locally
    socket.emit('room:created', createdRoom);

    // Locate the socket ID of the target invited user
    const targetSocketId = userSockets.get(data.targetUserId);
    if (targetSocketId) {
      io.to(targetSocketId).emit('room:invite_received', {
        roomId,
        code,
        sender: user
      });
    }

    broadcastLobbyState();
  });

  // Socket: Decline Room Invitation
  socket.on('room:invite_decline', (data: { roomId: string }) => {
    if (!currentUserNickname) return;
    const active = activeRooms[data.roomId];
    if (active) {
      // Find the first player (the host who sent other invitation)
      const host = active.config.players[0];
      if (host) {
        const hostSocketId = userSockets.get(host.id);
        if (hostSocketId) {
          io.to(hostSocketId).emit('room:invite_declined', {
            message: `Challenge declined by ${currentUserNickname}.`
          });
        }
      }
    }
  });

  // Socket: Create Bot Match (Solo Practice)
  socket.on('room:create_bot', (data: { nickname: string }) => {
    const user = getOrCreateUser(data.nickname);
    currentUserId = user.id;
    currentUserNickname = user.nickname;

    const numPart = Math.floor(100 + Math.random() * 900);
    const code = 'BOT' + numPart;
    const roomId = 'rm_' + Math.random().toString(36).substr(2, 9);

    const store = db.get();
    // Record Room in DB
    store.rooms.push({
      id: roomId,
      code,
      status: 'playing',
      createdAt: new Date().toISOString()
    });

    // Create a virtual bot player
    const botName = BOT_NICKNAMES[Math.floor(Math.random() * BOT_NICKNAMES.length)] + ' ' + Math.floor(10 + Math.random() * 90);
    const botUser: Player = {
      id: 'usr_bot_' + Math.random().toString(36).substr(2, 9),
      nickname: botName,
      avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(botName)}`,
      status: 'online',
      createdAt: new Date().toISOString()
    };

    store.roomPlayers.push({
      id: 'rp_' + Math.random().toString(36).substr(2, 9),
      roomId,
      userId: user.id,
      role: 'player'
    });

    store.roomPlayers.push({
      id: 'rp_' + Math.random().toString(36).substr(2, 9),
      roomId,
      userId: botUser.id,
      role: 'player'
    });
    db.save();

    // Create Match record instantly
    const matchId = 'mtch_' + Math.random().toString(36).substr(2, 9);
    store.matches.push({
      id: matchId,
      roomId,
      winnerId: null,
      startedAt: new Date().toISOString(),
      endedAt: null
    });
    db.save();

    // Randomize symbol assignment
    const userIsX = Math.random() > 0.5;
    const playerX = userIsX ? user : botUser;
    const playerO = userIsX ? botUser : user;

    const botGreeting = BOT_GREETINGS[Math.floor(Math.random() * BOT_GREETINGS.length)];

    const initialGame: GameState = {
      board: Array(9).fill(null),
      turn: 'X',
      playerX,
      playerO,
      winnerId: null,
      winningCells: null,
      moves: [],
      rematchRequests: [],
      startedAt: new Date().toISOString(),
      status: 'active'
    };

    const sysMsg: ChatMessage = {
      id: 'msg_' + Math.random().toString(36).substr(2, 9),
      roomId,
      userId: 'system',
      nickname: 'Arena',
      message: `${user.nickname} started a solo training match against ${botUser.nickname}!`,
      createdAt: new Date().toISOString()
    };

    const botGreetingMsg: ChatMessage = {
      id: 'msg_' + Math.random().toString(36).substr(2, 9),
      roomId,
      userId: botUser.id,
      nickname: botUser.nickname,
      message: botGreeting,
      createdAt: new Date().toISOString()
    };

    const createdRoom: Room = {
      id: roomId,
      code,
      status: 'playing',
      players: [playerX, playerO],
      spectators: [],
      game: initialGame,
      messages: [sysMsg, botGreetingMsg],
      createdAt: new Date().toISOString()
    };

    activeRooms[roomId] = {
      config: createdRoom,
      reconnectTimers: {},
      typingPlayers: new Set()
    };

    currentUserNickname = user.nickname;
    currentRoomId = roomId;
    socket.join(roomId);

    socket.emit('room:created', createdRoom);

    io.to('global_lobby').emit('lobby:stats', {
      onlineCount: store.users.filter(u => u.status === 'online').length,
      queueCount: matchmakingQueue.length,
      activeGames: Object.keys(activeRooms).length
    });

    console.log(`Bot Match room created: ${roomId} with code ${code} for player ${user.nickname}`);

    if (initialGame.turn === 'X' && playerX.id.startsWith('usr_bot_')) {
      triggerBotMove(roomId);
    }
  });

  // Socket: Join Private Room (Either Player O or Spectator)
  socket.on('room:join', (data: { nickname: string, code: string }) => {
    const user = getOrCreateUser(data.nickname);
    currentUserId = user.id;
    currentUserNickname = user.nickname;

    const roomCode = data.code.trim().toUpperCase();
    const activeEntry = Object.values(activeRooms).find(ar => ar.config.code === roomCode);

    if (!activeEntry) {
      socket.emit('room:join_error', { message: 'Room code does not exist or has expired.' });
      return;
    }

    const roomId = activeEntry.config.id;
    currentRoomId = roomId;
    socket.join(roomId);

    // Cancel reconnecting timer if player is returning
    if (activeEntry.reconnectTimers[user.id]) {
      clearTimeout(activeEntry.reconnectTimers[user.id]);
      delete activeEntry.reconnectTimers[user.id];
      
      const p = activeEntry.config.players.find(pl => pl.id === user.id);
      if (p) p.status = 'online';

      const s = activeEntry.config.spectators.find(sp => sp.id === user.id);
      if (s) s.status = 'online';

      socket.to(roomId).emit('player:reconnected', { userId: user.id, nickname: user.nickname });
      io.to(roomId).emit('room:updated', activeEntry.config);
      return;
    }

    // Is the user already in the room as player?
    const isAlreadyPlayer = activeEntry.config.players.some(p => p.id === user.id);
    if (isAlreadyPlayer) {
      io.to(roomId).emit('room:updated', activeEntry.config);
      return;
    }

    const store = db.get();
    // Add player or spectator
    if (activeEntry.config.players.length < 2 && activeEntry.config.status === 'waiting') {
      user.status = 'online';
      activeEntry.config.players.push(user);
      
      store.roomPlayers.push({
        id: 'rp_' + Math.random().toString(36).substr(2, 9),
        roomId,
        userId: user.id,
        role: 'player'
      });

      // System Message
      const sysMsg: ChatMessage = {
        id: 'msg_' + Math.random().toString(36).substr(2, 9),
        roomId,
        userId: 'system',
        nickname: 'Arena',
        message: `${user.nickname} joined the battle!`,
        createdAt: new Date().toISOString()
      };
      activeEntry.config.messages.push(sysMsg);
      store.messages.push(sysMsg);

      // Auto start game once room is full (2 players)
      if (activeEntry.config.players.length === 2) {
        activeEntry.config.status = 'playing';
        
        // Update room status in persistent SQLite DB matching
        const persistentRoom = store.rooms.find(r => r.id === roomId);
        if (persistentRoom) persistentRoom.status = 'playing';

        const matchId = 'mtch_' + Math.random().toString(36).substr(2, 9);
        store.matches.push({
          id: matchId,
          roomId,
          winnerId: null,
          startedAt: new Date().toISOString(),
          endedAt: null
        });

        // First joiner is X, second O
        const playerX = activeEntry.config.players[0];
        const playerO = activeEntry.config.players[1];

        activeEntry.config.game = {
          board: Array(9).fill(null),
          turn: 'X',
          playerX,
          playerO,
          winnerId: null,
          winningCells: null,
          moves: [],
          rematchRequests: [],
          startedAt: new Date().toISOString(),
          status: 'active'
        };
      }
      db.save();

      io.to(roomId).emit('room:updated', activeEntry.config);
      io.to(roomId).emit('player:joined', { player: user, isSpectator: false });
    } else {
      // Join as spectator
      user.status = 'online';
      
      // Prevent duplicate spectators
      if (!activeEntry.config.spectators.some(sp => sp.id === user.id)) {
        activeEntry.config.spectators.push(user);
        store.roomPlayers.push({
          id: 'rp_' + Math.random().toString(36).substr(2, 9),
          roomId,
          userId: user.id,
          role: 'spectator'
        });
        db.save();
      }

      const specMsg: ChatMessage = {
        id: 'msg_' + Math.random().toString(36).substr(2, 9),
        roomId,
        userId: 'system',
        nickname: 'Arena',
        message: `${user.nickname} joined as a spectator.`,
        createdAt: new Date().toISOString()
      };
      activeEntry.config.messages.push(specMsg);

      io.to(roomId).emit('room:updated', activeEntry.config);
      io.to(roomId).emit('spectator:joined', { player: user });
    }
  });

  // Socket: Real-Time Moves (Server Authoritative state)
  socket.on('game:move', (data: { roomId: string, cell: number }) => {
    const active = activeRooms[data.roomId];
    if (!active || !active.config.game) return;

    const game = active.config.game;
    const cell = data.cell;

    if (game.status !== 'active') return;

    // Identify player symbol
    let playerSymbol: 'X' | 'O' | null = null;
    if (game.playerX && game.playerX.id === currentUserId) {
      playerSymbol = 'X';
    } else if (game.playerO && game.playerO.id === currentUserId) {
      playerSymbol = 'O';
    }

    if (!playerSymbol || game.turn !== playerSymbol) {
      socket.emit('game:error', { message: 'It is not your turn!' });
      return;
    }

    // Validate cell range and availability
    if (cell < 0 || cell > 8 || game.board[cell] !== null) {
      socket.emit('game:error', { message: 'Invalid move!' });
      return;
    }

    // Commit Move
    game.board[cell] = playerSymbol;
    
    const store = db.get();
    const currentMatchRecord = store.matches.find(m => m.roomId === data.roomId && m.endedAt === null);
    const matchId = currentMatchRecord ? currentMatchRecord.id : 'mtch_unknown';

    const newMove: GameMove = {
      id: 'move_' + Math.random().toString(36).substr(2, 9),
      matchId,
      moveNumber: game.moves.length + 1,
      playerId: currentUserId!,
      nickname: currentUserNickname!,
      cell,
      symbol: playerSymbol,
      timestamp: new Date().toISOString()
    };

    game.moves.push(newMove);
    
    // Save move to DB
    store.moves.push(newMove);

    // Evaluate Win or Draw conditions
    const { winnerSymbol, winningCells } = checkWinner(game.board);

    if (winnerSymbol) {
      const winner = winnerSymbol === 'X' ? game.playerX : game.playerO;
      const loser = winnerSymbol === 'X' ? game.playerO : game.playerX;

      game.winnerId = winner ? winner.id : null;
      game.winningCells = winningCells;
      game.status = 'completed';
      game.endedAt = new Date().toISOString();

      if (currentMatchRecord) {
        currentMatchRecord.winnerId = winner ? winner.id : null;
        currentMatchRecord.endedAt = game.endedAt;
      }

      // Update Database Statistics
      if (winner) {
        const winStats = store.statistics[winner.id];
        if (winStats) {
          winStats.wins += 1;
          winStats.gamesPlayed += 1;
          winStats.currentWinStreak += 1;
          if (winStats.currentWinStreak > winStats.longestWinStreak) {
            winStats.longestWinStreak = winStats.currentWinStreak;
          }
          winStats.winRate = Math.round((winStats.wins / winStats.gamesPlayed) * 100);
        }
      }

      if (loser) {
        const loseStats = store.statistics[loser.id];
        if (loseStats) {
          loseStats.losses += 1;
          loseStats.gamesPlayed += 1;
          loseStats.currentWinStreak = 0;
          loseStats.winRate = Math.round((loseStats.wins / loseStats.gamesPlayed) * 100);
        }
      }

      db.save();

      // Trigger achievement evaluation
      if (winner) {
        checkAndUnlockAchievements(winner.id, (ach) => {
          io.to(data.roomId).emit('achievement:unlocked', { player: winner, achievementName: ach.achievementName, description: ach.description });
        });
      }
      if (loser) {
        checkAndUnlockAchievements(loser.id, (ach) => {
          io.to(data.roomId).emit('achievement:unlocked', { player: loser, achievementName: ach.achievementName, description: ach.description });
        });
      }

      // Perfect Victory check: Winner made exactly 3 moves and won (the minimum possible)
      if (winner && game.moves.filter(m => m.playerId === winner.id).length === 3) {
        const storeForPerfect = db.get();
        const pAch: Achievement = {
          id: 'ach_' + Math.random().toString(36).substr(2, 9),
          userId: winner.id,
          achievementName: 'Perfect Victory',
          description: 'Achieve victory in the minimum possible 3 moves!',
          unlockedAt: new Date().toISOString()
        };
        // Verify unique
        if (!storeForPerfect.achievements.some(a => a.userId === winner.id && a.achievementName === 'Perfect Victory')) {
          storeForPerfect.achievements.push(pAch);
          db.save();
          io.to(data.roomId).emit('achievement:unlocked', { player: winner, achievementName: 'Perfect Victory', description: pAch.description });
        }
      }

      io.to(data.roomId).emit('room:updated', active.config);
      io.to(data.roomId).emit('game:ended', { winnerId: game.winnerId, winningCells });
    } else if (game.board.every(cell => cell !== null)) {
      // Draw condition
      game.winnerId = 'draw';
      game.status = 'completed';
      game.endedAt = new Date().toISOString();

      if (currentMatchRecord) {
        currentMatchRecord.winnerId = 'draw';
        currentMatchRecord.endedAt = game.endedAt;
      }

      // Update statistics for both players
      if (game.playerX) {
        const px = store.statistics[game.playerX.id];
        if (px) {
          px.draws += 1;
          px.gamesPlayed += 1;
          px.winRate = Math.round((px.wins / px.gamesPlayed) * 100);
        }
      }
      if (game.playerO) {
        const po = store.statistics[game.playerO.id];
        if (po) {
          po.draws += 1;
          po.gamesPlayed += 1;
          po.winRate = Math.round((po.wins / po.gamesPlayed) * 100);
        }
      }
      db.save();

      io.to(data.roomId).emit('room:updated', active.config);
      io.to(data.roomId).emit('game:ended', { winnerId: 'draw', winningCells: null });
    } else {
      // Switch Turn
      game.turn = game.turn === 'X' ? 'O' : 'X';
      io.to(data.roomId).emit('room:updated', active.config);

      const nextPlayer = game.turn === 'X' ? game.playerX : game.playerO;
      if (nextPlayer && nextPlayer.id.startsWith('usr_bot_')) {
        triggerBotMove(data.roomId);
      }
    }
  });

  // Socket: Rematch Request
  socket.on('game:rematch_request', (data: { roomId: string }) => {
    const active = activeRooms[data.roomId];
    if (!active || !active.config.game || !currentUserId) return;

    const game = active.config.game;
    if (!game.rematchRequests.includes(currentUserId)) {
      game.rematchRequests.push(currentUserId);
    }

    // Auto-approve rematch if there is a bot in the game
    const botPlayer = active.config.players.find(p => p.id.startsWith('usr_bot_'));
    if (botPlayer && !game.rematchRequests.includes(botPlayer.id)) {
      game.rematchRequests.push(botPlayer.id);
    }

    io.to(data.roomId).emit('room:updated', active.config);

    // If both players agreed on rematch
    if (game.rematchRequests.length >= 2) {
      // Swap symbols for variety
      const prevX = game.playerX;
      const prevO = game.playerO;

      const store = db.get();
      const matchId = 'mtch_' + Math.random().toString(36).substr(2, 9);
      store.matches.push({
        id: matchId,
        roomId: data.roomId,
        winnerId: null,
        startedAt: new Date().toISOString(),
        endedAt: null
      });
      db.save();

      const newGame: GameState = {
        board: Array(9).fill(null),
        turn: 'X',
        playerX: prevO, // O becomes X
        playerO: prevX, // X becomes O
        winnerId: null,
        winningCells: null,
        moves: [],
        rematchRequests: [],
        startedAt: new Date().toISOString(),
        status: 'active'
      };

      active.config.game = newGame;
      io.to(data.roomId).emit('room:updated', active.config);
      io.to(data.roomId).emit('game:started', newGame);

      // If a bot starts, trigger bot move!
      if (newGame.status === 'active' && newGame.turn === 'X' && newGame.playerX && newGame.playerX.id.startsWith('usr_bot_')) {
        triggerBotMove(data.roomId);
      }
    }
  });

  // Socket: Leave Room manually
  socket.on('room:leave', (data: { roomId: string }) => {
    socket.leave(data.roomId);
    const active = activeRooms[data.roomId];
    if (!active || !currentUserId) return;

    const store = db.get();

    // If playing, award victory to the other player (forfeited)
    if (active.config.status === 'playing' && active.config.game && active.config.game.status === 'active') {
      const game = active.config.game;
      const remainingPlayer = game.playerX?.id === currentUserId ? game.playerO : game.playerX;
      
      game.status = 'completed';
      game.winnerId = remainingPlayer ? remainingPlayer.id : null;
      game.endedAt = new Date().toISOString();

      const matchRecord = store.matches.find(m => m.roomId === data.roomId && m.endedAt === null);
      if (matchRecord) {
        matchRecord.winnerId = remainingPlayer ? remainingPlayer.id : null;
        matchRecord.endedAt = game.endedAt;
      }

      if (remainingPlayer) {
        const winStats = store.statistics[remainingPlayer.id];
        if (winStats) {
          winStats.wins += 1;
          winStats.gamesPlayed += 1;
          winStats.currentWinStreak += 1;
          if (winStats.currentWinStreak > winStats.longestWinStreak) winStats.longestWinStreak = winStats.currentWinStreak;
          winStats.winRate = Math.round((winStats.wins / winStats.gamesPlayed) * 100);
        }
      }

      const loserStats = store.statistics[currentUserId];
      if (loserStats) {
        loserStats.losses += 1;
        loserStats.gamesPlayed += 1;
        loserStats.currentWinStreak = 0;
        loserStats.winRate = Math.round((loserStats.wins / loserStats.gamesPlayed) * 100);
      }
      db.save();

      io.to(data.roomId).emit('game:ended', { winnerId: game.winnerId, forfeit: true, forfeitNickname: currentUserNickname });
    }

    // Remove user from activeRoom structure
    active.config.players = active.config.players.filter(p => p.id !== currentUserId);
    active.config.spectators = active.config.spectators.filter(s => s.id !== currentUserId);

    const exitMsg: ChatMessage = {
      id: 'msg_' + Math.random().toString(36).substr(2, 9),
      roomId: data.roomId,
      userId: 'system',
      nickname: 'Arena',
      message: `${currentUserNickname} abandoned the arena.`,
      createdAt: new Date().toISOString()
    };
    active.config.messages.push(exitMsg);

    if (active.config.players.length === 0) {
      removeActiveRoom(data.roomId);
    } else {
      io.to(data.roomId).emit('room:updated', active.config);
    }

    io.to('global_lobby').emit('lobby:stats', {
      onlineCount: store.users.filter(u => u.status === 'online').length,
      queueCount: matchmakingQueue.length,
      activeGames: Object.keys(activeRooms).length
    });
  });

  // Socket: Chat sending
  socket.on('message:send', (data: { roomId: string, message: string }) => {
    const active = activeRooms[data.roomId];
    if (!active || !currentUserId || !currentUserNickname) return;

    if (data.message.trim().length === 0) return;

    const store = db.get();
    const newMsg: ChatMessage = {
      id: 'msg_' + Math.random().toString(36).substr(2, 9),
      roomId: data.roomId,
      userId: currentUserId,
      nickname: currentUserNickname,
      message: data.message.trim().substring(0, 500), // sanitize max length
      createdAt: new Date().toISOString()
    };

    active.config.messages.push(newMsg);
    store.messages.push(newMsg);
    db.save();

    io.to(data.roomId).emit('message:received', newMsg);
    io.to(data.roomId).emit('room:updated', active.config);
  });

  // Socket: Typing Indicators
  socket.on('typing:status', (data: { roomId: string, isTyping: boolean }) => {
    const active = activeRooms[data.roomId];
    if (!active || !currentUserId) return;

    if (data.isTyping) {
      active.typingPlayers.add(currentUserNickname!);
    } else {
      active.typingPlayers.delete(currentUserNickname!);
    }

    socket.to(data.roomId).emit('typing:updated', Array.from(active.typingPlayers));
  });

  // Socket: Disconnection logic (Graceful presence)
  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
    
    // Remove player from matchmaking if they were in queue
    matchmakingQueue = matchmakingQueue.filter(pq => pq.socketId !== socket.id);

    // Track user socket
    if (currentUserId) {
      userSockets.delete(currentUserId);
    }

    // Track user statistics online/offline status
    if (currentUserId) {
      const store = db.get();
      const userDb = store.users.find(u => u.id === currentUserId);
      if (userDb) {
        userDb.status = 'offline';
        db.save();
      }
    }

    // Broadcast updated online presence immediately
    broadcastLobbyState();

    // Handle rooms disconnection reconnection buffer (60 seconds)
    Object.entries(activeRooms).forEach(([roomId, active]) => {
      const player = active.config.players.find(p => p.id === currentUserId);
      const spectator = active.config.spectators.find(s => s.id === currentUserId);

      if (player) {
        player.status = 'reconnecting';
        
        io.to(roomId).emit('room:updated', active.config);
        io.to(roomId).emit('player:presence_changed', { userId: currentUserId, nickname: currentUserNickname, status: 'reconnecting' });

        // Set 60 seconds reconnect window
        active.reconnectTimers[currentUserId!] = setTimeout(() => {
          console.log(`Player ${currentUserNickname} reconnection window expired for room ${roomId}`);
          
          const store = db.get();
          // Remove from list
          active.config.players = active.config.players.filter(p => p.id !== currentUserId);
          
          // System message about forfeiture
          const expireMsg: ChatMessage = {
            id: 'msg_' + Math.random().toString(36).substr(2, 9),
            roomId,
            userId: 'system',
            nickname: 'Arena',
            message: `${currentUserNickname} took too long to reconnect and has forfeited.`,
            createdAt: new Date().toISOString()
          };
          active.config.messages.push(expireMsg);

          // Forfeit game resolution
          if (active.config.status === 'playing' && active.config.game && active.config.game.status === 'active') {
            const game = active.config.game;
            const remainingPlayer = game.playerX?.id === currentUserId ? game.playerO : game.playerX;
            
            game.status = 'completed';
            game.winnerId = remainingPlayer ? remainingPlayer.id : null;
            game.endedAt = new Date().toISOString();

            const matchRecord = store.matches.find(m => m.roomId === roomId && m.endedAt === null);
            if (matchRecord) {
              matchRecord.winnerId = remainingPlayer ? remainingPlayer.id : null;
              matchRecord.endedAt = game.endedAt;
            }

            if (remainingPlayer) {
              const winStats = store.statistics[remainingPlayer.id];
              if (winStats) {
                winStats.wins += 1;
                winStats.gamesPlayed += 1;
                winStats.currentWinStreak += 1;
                if (winStats.currentWinStreak > winStats.longestWinStreak) winStats.longestWinStreak = winStats.currentWinStreak;
                winStats.winRate = Math.round((winStats.wins / winStats.gamesPlayed) * 100);
              }
            }

            const loserStats = store.statistics[currentUserId!];
            if (loserStats) {
              loserStats.losses += 1;
              loserStats.gamesPlayed += 1;
              loserStats.currentWinStreak = 0;
              loserStats.winRate = Math.round((loserStats.wins / loserStats.gamesPlayed) * 100);
            }
            db.save();

            io.to(roomId).emit('game:ended', { winnerId: game.winnerId, forfeit: true, forfeitNickname: currentUserNickname });
          }

          if (active.config.players.length === 0) {
            removeActiveRoom(roomId);
          } else {
            io.to(roomId).emit('room:updated', active.config);
          }

        }, 60000); // 60 seconds
      }

      if (spectator) {
        active.config.spectators = active.config.spectators.filter(s => s.id !== currentUserId);
        io.to(roomId).emit('room:updated', active.config);
      }
    });

    broadcastLobbyState();
  });
});

// BUILD AND START VITE HANDLERS
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
