export interface Player {
  id: string;
  nickname: string;
  avatar: string;
  status: 'online' | 'offline' | 'reconnecting';
  createdAt: string;
}

export interface GameMove {
  id: string;
  matchId: string;
  moveNumber: number;
  playerId: string;
  nickname: string;
  cell: number;
  symbol: 'X' | 'O';
  timestamp: string;
}

export interface GameState {
  board: (string | null)[]; // length 9
  turn: 'X' | 'O';
  playerX: Player | null;
  playerO: Player | null;
  winnerId: string | 'draw' | null;
  winningCells: number[] | null;
  moves: GameMove[];
  rematchRequests: string[]; // User IDs who requested a rematch
  startedAt: string;
  endedAt?: string;
  status: 'active' | 'completed';
}

export interface Room {
  id: string;
  code: string;
  status: 'waiting' | 'playing' | 'ended';
  players: Player[];
  spectators: Player[];
  game: GameState | null;
  messages: ChatMessage[];
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  userId: string;
  nickname: string;
  message: string;
  createdAt: string;
}

export interface PlayerStats {
  userId: string;
  nickname: string;
  wins: number;
  losses: number;
  draws: number;
  gamesPlayed: number;
  winRate: number;
  longestWinStreak: number;
  currentWinStreak: number;
}

export interface Achievement {
  id: string;
  userId: string;
  achievementName: string;
  description: string;
  unlockedAt: string;
}

export interface MatchHistoryItem {
  id: string;
  date: string;
  opponent: string;
  result: 'win' | 'loss' | 'draw';
  status: string; // 'X' vs 'O' or spectated
  duration: string;
  moves: GameMove[];
}

export interface GlobalDashboardStats {
  totalPlayers: number;
  onlinePlayers: number;
  activeRooms: number;
  gamesPlayedToday: number;
  matchmakingQueueSize: number;
  chatMessagesSent: number;
}
