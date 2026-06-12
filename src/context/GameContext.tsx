import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { Player, ChatMessage, Room, Achievement, GameState } from '../types.js';
import { playSound, getMuteState, setMuteState } from '../utils/audio.js';

interface GameContextProps {
  socket: Socket | null;
  nickname: string;
  avatar: string;
  setAndPersistNickname: (name: string, customAvatar?: string) => void;
  generateRandomNickname: () => Promise<string>;
  lobbyStats: { onlineCount: number; queueCount: number; activeGames: number };
  currentRoom: Room | null;
  mySymbol: 'X' | 'O' | 'spectator';
  isSearching: boolean;
  searchTimer: number;
  joinQueue: () => void;
  leaveQueue: () => void;
  createPrivateRoom: () => void;
  createBotRoom: () => void;
  joinPrivateRoom: (code: string) => void;
  leaveCurrentRoom: () => void;
  submitMove: (cell: number) => void;
  requestRematch: () => void;
  sendMessage: (msg: string) => void;
  sendTypingStatus: (isTyping: boolean) => void;
  typingPlayers: string[];
  friends: string[];
  addFriend: (friendName: string) => void;
  removeFriend: (friendName: string) => void;
  achievementsBanner: { name: string; desc: string } | null;
  closeAchievementBanner: () => void;
  mute: boolean;
  toggleMute: () => void;
  recentBanners: Array<{id: string, name: string, desc: string}>;
  onlineUsers: Player[];
  incomingInvite: { roomId: string; code: string; sender: Player } | null;
  acceptInvite: () => void;
  declineInvite: () => void;
  invitePlayer: (targetUserId: string) => void;
  inviteDeclinedFeedback: string | null;
  setInviteDeclinedFeedback: (val: string | null) => void;
}

const GameContext = createContext<GameContextProps | undefined>(undefined);

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) throw new Error('useGame must be used within a GameProvider');
  return context;
};

const DEFAULT_NICKNAMES_ADJ = ['Shadow', 'Pixel', 'Lucky', 'Dark', 'Thunder', 'Neon', 'Cosmic', 'Solar', 'Cyber', 'Frost'];
const DEFAULT_NICKNAMES_NOUN = ['Fox', 'Wolf', 'Tiger', 'Knight', 'Cat', 'Raptor', 'Viper', 'Shaman', 'Titan', 'Specter'];

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [nickname, setNickname] = useState<string>(() => {
    return localStorage.getItem('tictaclive_nickname') || '';
  });
  const [avatar, setAvatar] = useState<string>(() => {
    return localStorage.getItem('tictaclive_avatar') || '';
  });
  const [lobbyStats, setLobbyStats] = useState({ onlineCount: 0, queueCount: 0, activeGames: 0 });
  const [currentRoom, setCurrentRoom] = useState<Room | null>(null);
  const [mySymbol, setMySymbol] = useState<'X' | 'O' | 'spectator'>('spectator');
  const [isSearching, setIsSearching] = useState(false);
  const [searchTimer, setSearchTimer] = useState(0);
  const [typingPlayers, setTypingPlayers] = useState<string[]>([]);
  const [friends, setFriends] = useState<string[]>([]);
  const [achievementsBanner, setAchievementsBanner] = useState<{ name: string; desc: string } | null>(null);
  const [recentBanners, setRecentBanners] = useState<Array<{id: string, name: string, desc: string}>>([]);
  const [mute, setMute] = useState(() => localStorage.getItem('tictaclive_mute') === 'true');
  const [onlineUsers, setOnlineUsers] = useState<Player[]>([]);
  const [incomingInvite, setIncomingInvite] = useState<{ roomId: string; code: string; sender: Player } | null>(null);
  const [inviteDeclinedFeedback, setInviteDeclinedFeedback] = useState<string | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Synchronise mute choices
  useEffect(() => {
    setMuteState(mute);
    localStorage.setItem('tictaclive_mute', mute ? 'true' : 'false');
  }, [mute]);

  const toggleMute = () => {
    setMute(prev => !prev);
    playSound.click();
  };

  // Socket initialisation
  useEffect(() => {
    const socketInstance = io(window.location.origin, {
      transports: ['websocket', 'polling']
    });
    setSocket(socketInstance);

    socketInstance.on('connect', () => {
      console.log('Client connected to real-time server:', socketInstance.id);
      const savedNick = localStorage.getItem('tictaclive_nickname') || '';
      const savedAvatar = localStorage.getItem('tictaclive_avatar') || '';
      if (savedNick) {
        socketInstance.emit('lobby:join', { nickname: savedNick, avatar: savedAvatar });
      }
    });

    socketInstance.on('lobby:stats', (stats) => {
      setLobbyStats(stats);
    });

    socketInstance.on('matchmaking:matched', (data: { room: Room; symbol: 'X' | 'O' }) => {
      setIsSearching(false);
      if (timerRef.current) clearInterval(timerRef.current);
      setMySymbol(data.symbol);
      setCurrentRoom(data.room);
      playSound.playerJoined();
    });

    socketInstance.on('room:created', (room: Room) => {
      setMySymbol('X'); // Creator is always player X
      setCurrentRoom(room);
      playSound.click();
    });

    socketInstance.on('room:updated', (room: Room) => {
      setCurrentRoom(room);
    });

    socketInstance.on('room:join_error', (data: { message: string }) => {
      alert(data.message);
      setIsSearching(false);
    });

    socketInstance.on('player:joined', (data: { player: Player; isSpectator: boolean }) => {
      playSound.playerJoined();
    });

    socketInstance.on('message:received', (msg: ChatMessage) => {
      playSound.msgRoom();
    });

    socketInstance.on('typing:updated', (list: string[]) => {
      // Remove self from typing list if present
      setTypingPlayers(list.filter(n => n !== nickname));
    });

    socketInstance.on('game:ended', (data: { winnerId: string; winningCells: number[]; forfeit?: boolean; forfeitNickname?: string }) => {
      // Determine sounds based on local perspective
      const me = localStorage.getItem('tictaclive_nickname') || '';
      if (data.winnerId === 'draw') {
        playSound.draw();
      } else {
        // Find which socket symbol matches winner
        let winningSymbol: 'X' | 'O' | null = null;
        if (currentRoom?.game?.playerX) {
          if (currentRoom.game.playerX.id === data.winnerId) winningSymbol = 'X';
        }
        if (currentRoom?.game?.playerO) {
          if (currentRoom.game.playerO.id === data.winnerId) winningSymbol = 'O';
        }

        // Did I win?
        if (mySymbol !== 'spectator' && mySymbol === winningSymbol) {
          playSound.win();
        } else if (mySymbol !== 'spectator' && winningSymbol !== null) {
          playSound.lose();
        } else {
          // Spectator hears victory chords
          playSound.win();
        }
      }
    });

    socketInstance.on('achievement:unlocked', (data: { player: Player; achievementName: string; description: string }) => {
      const isMe = data.player.nickname.toLowerCase() === nickname.toLowerCase();
      if (isMe) {
        const id = Math.random().toString(36).substr(2, 5);
        const newBanner = { id, name: data.achievementName, desc: data.description };
        setAchievementsBanner(newBanner);
        setRecentBanners(prev => [...prev, newBanner]);
        playSound.win();

        // Auto remove banner after 5 seconds
        setTimeout(() => {
          setRecentBanners(prev => prev.filter(b => b.id !== id));
        }, 5000);
      }
    });

    socketInstance.on('friend:updated', (list: string[]) => {
      setFriends(list);
    });

    socketInstance.on('friend:error', (data: { message: string }) => {
      alert(data.message);
    });

    socketInstance.on('lobby:online_users', (usersList: Player[]) => {
      setOnlineUsers(usersList);
    });

    socketInstance.on('room:invite_received', (invite: { roomId: string; code: string; sender: Player }) => {
      setIncomingInvite(invite);
    });

    socketInstance.on('room:invite_declined', (data: { message: string }) => {
      setInviteDeclinedFeedback(data.message);
      setTimeout(() => {
        setInviteDeclinedFeedback(null);
      }, 4000);
    });

    return () => {
      socketInstance.disconnect();
    };
  }, [nickname]);

  // Handle auto-sync custom symbol
  useEffect(() => {
    if (!currentRoom) {
      setMySymbol('spectator');
      return;
    }
    // Re-verify symbol based on current user
    const pX = currentRoom.game?.playerX || currentRoom.players[0];
    const pO = currentRoom.game?.playerO || currentRoom.players[1];

    if (pX && pX.nickname.toLowerCase() === nickname.toLowerCase()) {
      setMySymbol('X');
    } else if (pO && pO.nickname.toLowerCase() === nickname.toLowerCase()) {
      setMySymbol('O');
    } else {
      setMySymbol('spectator');
    }
  }, [currentRoom, nickname]);

  const setAndPersistNickname = (name: string, customAvatar?: string) => {
    const trimmed = name.trim();
    setNickname(trimmed);
    localStorage.setItem('tictaclive_nickname', trimmed);
    
    let avatarToUse = customAvatar;
    if (!avatarToUse) {
      avatarToUse = localStorage.getItem('tictaclive_avatar') || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(trimmed)}`;
    }
    setAvatar(avatarToUse);
    localStorage.setItem('tictaclive_avatar', avatarToUse);

    if (socket && trimmed) {
      socket.emit('lobby:join', { nickname: trimmed, avatar: avatarToUse });
    }
  };

  const generateRandomNickname = async (): Promise<string> => {
    try {
      const response = await fetch('/api/nickname/random');
      const data = await response.json();
      if (data && data.nickname) {
        return data.nickname;
      }
    } catch (err) {
      console.warn('Could not fetch random nickname from server API, falling back...');
    }
    const randAdj = DEFAULT_NICKNAMES_ADJ[Math.floor(Math.random() * DEFAULT_NICKNAMES_ADJ.length)];
    const randNoun = DEFAULT_NICKNAMES_NOUN[Math.floor(Math.random() * DEFAULT_NICKNAMES_NOUN.length)];
    const suffix = Math.floor(100 + Math.random() * 900);
    return `${randAdj}${randNoun}${suffix}`;
  };

  // Matchmaking Controllers
  const joinQueue = () => {
    if (!socket || !nickname) return;
    setIsSearching(true);
    setSearchTimer(0);
    playSound.click();

    socket.emit('matchmaking:join', { nickname });

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setSearchTimer(prev => prev + 1);
    }, 1000);
  };

  const leaveQueue = () => {
    if (!socket) return;
    setIsSearching(false);
    if (timerRef.current) clearInterval(timerRef.current);
    socket.emit('matchmaking:leave', { nickname });
    playSound.click();
  };

  // Lobby controllers
  const createPrivateRoom = () => {
    if (!socket || !nickname) return;
    socket.emit('room:create', { nickname });
  };

  const createBotRoom = () => {
    if (!socket || !nickname) return;
    socket.emit('room:create_bot', { nickname });
  };

  const joinPrivateRoom = (code: string) => {
    if (!socket || !nickname || !code) return;
    socket.emit('room:join', { nickname, code });
  };

  const leaveCurrentRoom = () => {
    if (!socket || !currentRoom) return;
    socket.emit('room:leave', { roomId: currentRoom.id });
    setCurrentRoom(null);
    setMySymbol('spectator');
    playSound.click();
  };

  // Match Controls
  const submitMove = (cell: number) => {
    if (!socket || !currentRoom) return;
    socket.emit('game:move', { roomId: currentRoom.id, cell });
  };

  const requestRematch = () => {
    if (!socket || !currentRoom) return;
    socket.emit('game:rematch_request', { roomId: currentRoom.id });
    playSound.click();
  };

  // Chat Actions
  const sendMessage = (message: string) => {
    if (!socket || !currentRoom) return;
    socket.emit('message:send', { roomId: currentRoom.id, message });
  };

  const sendTypingStatus = (isTyping: boolean) => {
    if (!socket || !currentRoom) return;
    socket.emit('typing:status', { roomId: currentRoom.id, isTyping });
  };

  // Friends Actions
  const addFriend = (friendName: string) => {
    if (!socket || !nickname) return;
    socket.emit('friend:add', { nickname, friendNickname: friendName });
    playSound.click();
  };

  const removeFriend = (friendName: string) => {
    if (!socket || !nickname) return;
    socket.emit('friend:remove', { nickname, friendNickname: friendName });
    playSound.click();
  };

  const closeAchievementBanner = () => {
    setAchievementsBanner(null);
  };

  const invitePlayer = (targetUserId: string) => {
    if (!socket || !nickname) return;
    socket.emit('room:invite_send', { targetUserId });
  };

  const acceptInvite = () => {
    if (!incomingInvite) return;
    joinPrivateRoom(incomingInvite.code);
    setIncomingInvite(null);
  };

  const declineInvite = () => {
    if (incomingInvite && socket) {
      socket.emit('room:invite_decline', { roomId: incomingInvite.roomId });
    }
    setIncomingInvite(null);
  };

  return (
    <GameContext.Provider
      value={{
        socket,
        nickname,
        avatar,
        setAndPersistNickname,
        generateRandomNickname,
        lobbyStats,
        currentRoom,
        mySymbol,
        isSearching,
        searchTimer,
        joinQueue,
        leaveQueue,
        createPrivateRoom,
        createBotRoom,
        joinPrivateRoom,
        leaveCurrentRoom,
        submitMove,
        requestRematch,
        sendMessage,
        sendTypingStatus,
        typingPlayers,
        friends,
        addFriend,
        removeFriend,
        achievementsBanner,
        closeAchievementBanner,
        mute,
        toggleMute,
        recentBanners,
        onlineUsers,
        incomingInvite,
        acceptInvite,
        declineInvite,
        invitePlayer,
        inviteDeclinedFeedback,
        setInviteDeclinedFeedback
      }}
    >
      {children}
    </GameContext.Provider>
  );
};
