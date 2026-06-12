import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useGame } from '../context/GameContext';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Tv, 
  Trophy, 
  History, 
  Settings, 
  Users, 
  ShieldAlert, 
  Play, 
  Compass, 
  Plus, 
  ArrowRight, 
  Smile, 
  Dices, 
  UserMinus, 
  Volume2, 
  VolumeX, 
  Copy, 
  Check, 
  Clock,
  Cpu,
  Search,
  Zap
} from 'lucide-react';

export default function Lobby() {
  const {
    nickname,
    avatar,
    onlineUsers,
    incomingInvite,
    acceptInvite,
    declineInvite,
    invitePlayer,
    inviteDeclinedFeedback,
    setInviteDeclinedFeedback,
    setAndPersistNickname,
    generateRandomNickname,
    lobbyStats,
    isSearching,
    searchTimer,
    joinQueue,
    leaveQueue,
    createPrivateRoom,
    createBotRoom,
    joinPrivateRoom,
    friends,
    addFriend,
    removeFriend,
    currentRoom,
    mute,
    toggleMute
  } = useGame();

  const navigate = useNavigate();
  const [editingName, setEditingName] = useState(nickname);
  const [roomCodeToJoin, setRoomCodeToJoin] = useState('');
  const [friendInput, setFriendInput] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Avatar choosing local states
  const [avatarStyle, setAvatarStyle] = useState<'bottts' | 'avataaars' | 'pixel-art' | 'lorelei' | 'fun-emoji' | 'adventurer'>(() => {
    const savedUrl = localStorage.getItem('tictaclive_avatar') || '';
    if (savedUrl.includes('avataaars')) return 'avataaars';
    if (savedUrl.includes('pixel-art')) return 'pixel-art';
    if (savedUrl.includes('lorelei')) return 'lorelei';
    if (savedUrl.includes('fun-emoji')) return 'fun-emoji';
    if (savedUrl.includes('adventurer')) return 'adventurer';
    return 'bottts';
  });

  const [avatarSeed, setAvatarSeed] = useState(() => {
    const savedUrl = localStorage.getItem('tictaclive_avatar') || '';
    if (savedUrl) {
      const match = savedUrl.match(/seed=([^&]*)/);
      if (match && match[1]) {
        return decodeURIComponent(match[1]);
      }
    }
    return nickname || 'player';
  });

  const [sidebarTab, setSidebarTab] = useState<'online' | 'friends'>('online');
  const [searchQuery, setSearchQuery] = useState('');
  const [lastChallengedUserId, setLastChallengedUserId] = useState<string | null>(null);

  // Synchronise chosen avatar live with context on change
  useEffect(() => {
    if (nickname) {
      const newUrl = `https://api.dicebear.com/7.x/${avatarStyle}/svg?seed=${encodeURIComponent(avatarSeed)}`;
      const savedUrl = localStorage.getItem('tictaclive_avatar') || '';
      if (savedUrl !== newUrl) {
        setAndPersistNickname(nickname, newUrl);
      }
    }
  }, [avatarStyle, avatarSeed, nickname]);

  const handleRandomizeAvatar = () => {
    const symbols = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let newSeed = '';
    for (let i = 0; i < 8; i++) {
      newSeed += symbols[Math.floor(Math.random() * symbols.length)];
    }
    setAvatarSeed(newSeed);
  };

  // If a room is established, navigate to that room view
  useEffect(() => {
    if (currentRoom) {
      navigate(`/room/${currentRoom.code}`);
    }
  }, [currentRoom, navigate]);

  // Keep input synchronized with actual context state on initial load
  useEffect(() => {
    if (nickname && !editingName) {
      setEditingName(nickname);
    }
  }, [nickname]);

  const handleNicknameChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingName.trim()) {
      const newAva = `https://api.dicebear.com/7.x/${avatarStyle}/svg?seed=${encodeURIComponent(avatarSeed)}`;
      setAndPersistNickname(editingName.trim(), newAva);
    }
  };

  const handleRandomize = async () => {
    const generated = await generateRandomNickname();
    setEditingName(generated);
    setAvatarSeed(generated);
    const newAva = `https://api.dicebear.com/7.x/${avatarStyle}/svg?seed=${encodeURIComponent(generated)}`;
    setAndPersistNickname(generated, newAva);
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) {
      alert('Please select or generate a nickname first!');
      return;
    }
    if (roomCodeToJoin.trim()) {
      joinPrivateRoom(roomCodeToJoin.toUpperCase().trim());
    }
  };

  const handleAddFriendAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (friendInput.trim()) {
      addFriend(friendInput.trim());
      setFriendInput('');
    }
  };

  const onStartMatchmaking = () => {
    if (!nickname.trim()) {
      alert('Please enter a nickname or select a randomized one first.');
      return;
    }
    joinQueue();
  };

  const onStartBotMatch = () => {
    if (!nickname.trim()) {
      alert('Please enter a nickname or select a randomized one first.');
      return;
    }
    if (isSearching) {
      leaveQueue();
    }
    createBotRoom();
  };

  const copyLobbyInvite = () => {
    navigator.clipboard.writeText(window.location.origin);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-950 gaming-grid relative overflow-hidden flex flex-col">
      {/* Dynamic Background Aurora Spotlights */}
      <div className="absolute top-[-10%] left-[-10%] w-[45%] h-[45%] rounded-full bg-indigo-900/10 blur-[120px] pointer-events-none animate-pulse-slow"></div>
      <div className="absolute bottom-[-15%] right-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-950/20 blur-[130px] pointer-events-none"></div>

      {/* Main Top Header Bar */}
      <header className="w-full glass-panel border-b border-slate-800 z-10 px-4 py-3 md:px-8 flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 via-purple-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <span className="font-bold text-xl tracking-tighter text-white">X</span>
          </div>
          <div>
            <h1 className="text-xl font-bold font-sans tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-white via-indigo-200 to-cyan-300">
              TicTac<span className="text-cyan-400 font-extrabold">Live</span>
            </h1>
            <p className="text-[10px] tracking-widest text-slate-500 font-mono uppercase">Play Anyone. Anytime.</p>
          </div>
        </div>

        {/* Global lobby counter stats */}
        <div className="hidden md:flex items-center space-x-6 text-xs font-mono text-slate-400">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Online: <strong className="text-white">{Math.max(1, lobbyStats.onlineCount)}</strong></span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
            <span>Active Games: <strong className="text-white">{lobbyStats.activeGames}</strong></span>
          </div>
          {lobbyStats.queueCount > 0 && (
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
              <span>In Queue: <strong className="text-cyan-400">{lobbyStats.queueCount}</strong></span>
            </div>
          )}
        </div>

        {/* Header Right buttons */}
        <div className="flex items-center space-x-2">
          {/* Mute Toggler */}
          <button
            id="lobby-mute-btn"
            onClick={toggleMute}
            className="p-2 border border-slate-800 rounded-xl bg-slate-900/60 text-slate-400 hover:text-white transition-all flex items-center justify-center cursor-pointer"
            title={mute ? "Unmute Sound" : "Mute Sound"}
          >
            {mute ? <VolumeX className="w-4.5 h-4.5" /> : <Volume2 className="w-4.5 h-4.5" />}
          </button>

          {/* Admin panel Shortcut */}
          <Link
            id="admin-dashboard-link"
            to="/admin"
            className="p-2 border border-slate-800 rounded-xl bg-slate-900/60 text-slate-400 hover:text-indigo-400 transition-all flex items-center justify-center cursor-pointer"
            title="Admin Dashboard"
          >
            <ShieldAlert className="w-4.5 h-4.5" />
          </Link>
        </div>
      </header>

      {/* Horizontal Dashboard Counters only on Mobile */}
      <div className="md:hidden w-full px-4 py-2 bg-slate-950 border-b border-slate-900 flex justify-around text-[10px] font-mono text-slate-400">
        <span className="flex items-center space-x-1">
          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
          <span>Online: {Math.max(1, lobbyStats.onlineCount)}</span>
        </span>
        <span className="flex items-center space-x-1">
          <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span>
          <span>Games: {lobbyStats.activeGames}</span>
        </span>
        <span className="flex items-center space-x-1">
          <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full"></span>
          <span>Queue: {lobbyStats.queueCount}</span>
        </span>
      </div>

      {/* Main Body */}
      <main className="flex-grow max-w-7xl w-full mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 z-10">
        
        {/* Left Column: Player Identity / Create Join Room / Lobby Panel (8 Cols) */}
        <div className="lg:col-span-8 flex flex-col space-y-6">
          
          {/* Section 1: Guest Nickname & Avatar setup */}
          <motion.section 
            id="nickname-setup-panel"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel p-6 rounded-2xl relative overflow-hidden"
          >
            <div className="absolute right-0 bottom-0 top-0 w-24 bg-gradient-to-l from-indigo-500/5 to-transparent pointer-events-none"></div>
            
            <h2 className="text-md font-mono text-indigo-400 uppercase tracking-widest mb-4 flex items-center space-x-2">
              <Smile className="w-4 h-4" />
              <span>Player Identity & Avatar</span>
            </h2>

            <div className="flex flex-col md:flex-row gap-6 items-center">
              {/* Left Column: Avatar Preview */}
              <div className="flex flex-col items-center space-y-2 flex-shrink-0">
                <div className="relative group w-24 h-24 rounded-2xl bg-slate-950 border border-slate-850 p-2 shadow-lg flex items-center justify-center">
                  <img 
                    src={`https://api.dicebear.com/7.x/${avatarStyle}/svg?seed=${encodeURIComponent(avatarSeed)}`}
                    alt="Active Avatar"
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-xl bg-slate-900"
                  />
                  
                  {/* Small absolute trigger inside image to roll/randomize seed */}
                  <button
                    type="button"
                    onClick={handleRandomizeAvatar}
                    className="absolute -bottom-1 -right-1 p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow border border-slate-900 transition-all cursor-pointer scale-90 active:scale-80"
                    title="Randomize Avatar Seed"
                  >
                    <Dices className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="text-[10px] font-mono text-slate-500 truncate max-w-[100px]">Seed: {avatarSeed}</span>
              </div>

              {/* Right Column: Custom name input and styling select pads */}
              <div className="flex-grow w-full space-y-4">
                <form onSubmit={handleNicknameChange} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  <div className="md:col-span-8 relative">
                    <input
                      id="nickname-input"
                      type="text"
                      maxLength={16}
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      placeholder="Enter guest nickname..."
                      className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 placeholder-slate-500 text-sm font-medium transition-all"
                    />
                  </div>

                  <div className="md:col-span-4 flex gap-2">
                    <button
                      id="randomize-nickname-btn"
                      type="button"
                      onClick={handleRandomize}
                      className="py-3 px-3 rounded-xl border border-dashed border-slate-700 bg-slate-950/50 text-slate-300 hover:bg-slate-900 transition-all font-sans font-medium text-xs flex items-center justify-center space-x-1 flex-1 cursor-pointer"
                    >
                      <Dices className="w-4 h-4 text-cyan-400" />
                      <span>Roll Name</span>
                    </button>

                    <button
                      id="confirm-nickname-btn"
                      type="submit"
                      disabled={!editingName.trim() || (editingName === nickname && `https://api.dicebear.com/7.x/${avatarStyle}/svg?seed=${encodeURIComponent(avatarSeed)}` === avatar)}
                      className="px-4 py-3 rounded-xl bg-indigo-600/90 text-white font-sans font-medium hover:bg-indigo-500 active:indigo-700 text-xs transition-all shadow-md shadow-indigo-600/10 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Confirm
                    </button>
                  </div>
                </form>

                {/* Avatar Style Quick Badges Choice */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Avatar Style</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { key: 'bottts', label: 'Robots' },
                      { key: 'avataaars', label: 'People' },
                      { key: 'pixel-art', label: 'Pixel' },
                      { key: 'lorelei', label: 'Cute' },
                      { key: 'fun-emoji', label: 'Emoji' },
                      { key: 'adventurer', label: 'Hero' }
                    ].map((styleItem) => {
                      const isActive = avatarStyle === styleItem.key;
                      const badgeClass = isActive
                        ? 'border-indigo-500/70 text-indigo-400 bg-indigo-950/20 shadow-sm shadow-indigo-500/10 text-[10px] font-bold'
                        : 'border-slate-800 text-slate-400 bg-slate-950/30 hover:border-slate-700 text-[10px]';
                      
                      return (
                        <button
                          key={styleItem.key}
                          type="button"
                          onClick={() => setAvatarStyle(styleItem.key as any)}
                          className={`px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${badgeClass}`}
                        >
                          {styleItem.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-1.5 border-t border-slate-900 text-[11px] font-mono text-slate-400">
              {nickname ? (
                <p className="flex items-center space-x-1.5">
                  <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping"></span>
                  <span>Currently playing as: <strong className="text-white font-semibold">{nickname}</strong></span>
                </p>
              ) : (
                <p className="text-rose-400/80">⚠️ Click Confirm or Roll Name to establish your guest credentials before joining.</p>
              )}
            </div>
          </motion.section>

          {/* Section 2: Play Game Modules */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Play Random Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="glass-panel p-6 rounded-2xl flex flex-col justify-between hover:border-slate-700/80 transition-all duration-300 relative group"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none group-hover:bg-cyan-500/10 transition-all"></div>
              
              <div>
                <div className="w-12 h-12 rounded-xl bg-cyan-950/60 border border-cyan-800 flex items-center justify-center mb-4">
                  <Tv className="w-6 h-6 text-cyan-400" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">Automated Matchmaker</h3>
                <p className="text-slate-400 text-xs leading-relaxed mb-6">
                  Queue up to battle a random online contender immediately. Pure esports rules, server-authoritative matchmaking.
                </p>
              </div>

              <button
                id="matchmake-random-btn"
                onClick={onStartMatchmaking}
                className="w-full py-3.5 px-4 rounded-xl font-sans font-semibold bg-gradient-to-r from-cyan-500 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-white shadow-lg shadow-indigo-500/10 active:scale-98 transition-all flex items-center justify-center space-x-2 cursor-pointer z-10"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Play Random Opponent</span>
              </button>
            </motion.div>

            {/* Solo Practice Arena */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.12 }}
              className="glass-panel p-6 rounded-2xl flex flex-col justify-between hover:border-slate-700/80 transition-all duration-300 relative group"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none group-hover:bg-indigo-500/10 transition-all"></div>
              
              <div>
                <div className="w-12 h-12 rounded-xl bg-indigo-950/60 border border-indigo-800 flex items-center justify-center mb-4">
                  <Cpu className="w-6 h-6 text-indigo-400" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">Solo Practice Arena</h3>
                <p className="text-slate-400 text-xs leading-relaxed mb-6">
                  Train against an intelligent AI bot with instant zero-wait matches. Perfect for studying tactical patterns and offline play.
                </p>
              </div>

              <button
                id="play-vs-bot-btn"
                onClick={onStartBotMatch}
                className="w-full py-3.5 px-4 rounded-xl font-sans font-semibold bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-400 hover:to-purple-400 text-white shadow-lg shadow-indigo-500/10 active:scale-98 transition-all flex items-center justify-center space-x-2 cursor-pointer z-10"
              >
                <Cpu className="w-4 h-4 text-white text-white" />
                <span>Challenge Smart Bot</span>
              </button>
            </motion.div>

            {/* Custom Room Creation & Joining Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.15 }}
              className="glass-panel p-6 rounded-2xl flex flex-col justify-between hover:border-slate-700/80 transition-all duration-300 relative group"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-full blur-2xl pointer-events-none group-hover:bg-purple-500/10 transition-all duration-300"></div>

              <div>
                <div className="w-12 h-12 rounded-xl bg-purple-950/60 border border-purple-800 flex items-center justify-center mb-4">
                  <Compass className="w-6 h-6 text-purple-400" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">Private Challenge Rooms</h3>
                <p className="text-slate-400 text-xs leading-relaxed mb-4">
                  Establish a secure matchmaking arena with custom numeric room key codes. Send codes or links to trigger visual rematches.
                </p>
              </div>

              <div className="space-y-3 z-10">
                <button
                  id="create-private-room-btn"
                  onClick={createPrivateRoom}
                  disabled={!nickname.trim()}
                  className="w-full py-3 px-4 rounded-xl font-sans font-medium bg-purple-600/90 hover:bg-purple-500 active:bg-purple-700 text-white transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Private Room</span>
                </button>

                <form onSubmit={handleJoinByCode} className="flex space-x-2">
                  <input
                    id="join-code-input"
                    type="text"
                    maxLength={10}
                    placeholder="Enter Code (e.g. TTX821)"
                    value={roomCodeToJoin}
                    onChange={(e) => setRoomCodeToJoin(e.target.value)}
                    className="flex-grow bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white placeholder-slate-500 uppercase font-mono tracking-widest focus:outline-none focus:border-purple-500 transition-all"
                  />
                  <button
                    id="join-by-code-submit"
                    type="submit"
                    className="p-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl flex items-center justify-center transition-all cursor-pointer"
                    title="Join Code"
                  >
                    <ArrowRight className="w-4.5 h-4.5" />
                  </button>
                </form>
              </div>
            </motion.div>

          </div>

          {/* Section 3: Navigation Grid / Extra statistics overview */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            
            <Link
              id="leaderboard-link"
              to="/leaderboard"
              className="glass-card hover:glass-panel p-4 rounded-xl flex flex-col items-center justify-center text-center group cursor-pointer transition-all border border-slate-800"
            >
              <Trophy className="w-6 h-6 text-yellow-500 mb-2 group-hover:scale-110 transition-transform" />
              <span className="text-sm font-semibold text-white">Leaderboards</span>
              <span className="text-[10px] text-slate-500 font-mono mt-0.5">Top Hall of Fame</span>
            </Link>

            <Link
              id="history-replay-link"
              to="/history"
              className="glass-card hover:glass-panel p-4 rounded-xl flex flex-col items-center justify-center text-center group cursor-pointer transition-all border border-slate-800"
            >
              <History className="w-6 h-6 text-purple-400 mb-2 group-hover:scale-110 transition-transform" />
              <span className="text-sm font-semibold text-white">Match History</span>
              <span className="text-[10px] text-slate-500 font-mono mt-0.5">Watch Replays</span>
            </Link>

            <button
              id="copy-global-invite-link"
              onClick={copyLobbyInvite}
              className="col-span-2 sm:col-span-1 glass-card hover:glass-panel p-4 rounded-xl flex flex-col items-center justify-center text-center group cursor-pointer transition-all border border-slate-800"
            >
              {copiedInvite ? (
                <>
                  <Check className="w-6 h-6 text-emerald-400 mb-2 animate-bounce" />
                  <span className="text-sm font-semibold text-emerald-400">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-6 h-6 text-cyan-400 mb-2 group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-semibold text-white">Invite Code</span>
                </>
              )}
              <span className="text-[10px] text-slate-500 font-mono mt-0.5">Copy Game URL</span>
            </button>

          </div>

        </div>

        {/* Right Column: Sidebar (4 Cols) with Tabbed Online Players list and Friends list */}
        <div className="lg:col-span-4 flex flex-col">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-panel p-5 rounded-2xl flex flex-col h-full bg-slate-900/45 border border-slate-800/80"
          >
            {/* Elegant Tab Headers */}
            <div className="grid grid-cols-2 gap-2 bg-slate-950/70 p-1 rounded-xl mb-4 border border-slate-850">
              <button
                type="button"
                onClick={() => setSidebarTab('online')}
                className={`py-2 px-3 text-xs font-mono font-semibold rounded-lg transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                  sidebarTab === 'online'
                    ? 'bg-indigo-600/90 text-white shadow shadow-indigo-600/15'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/40'
                }`}
              >
                <Zap className="w-3.5 h-3.5 text-yellow-400" />
                <span>Online Duelists</span>
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab('friends')}
                className={`py-2 px-3 text-xs font-mono font-semibold rounded-lg transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                  sidebarTab === 'friends'
                    ? 'bg-cyan-600/90 text-white shadow shadow-cyan-600/15'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/40'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-cyan-400" />
                <span>Friends List</span>
              </button>
            </div>

            {/* TAB CONTENT: ONLINE DUELISTS */}
            {sidebarTab === 'online' && (
              <div className="flex flex-col flex-grow">
                {/* Search input bar */}
                <div className="relative mb-4">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search opponents..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-855 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all font-sans"
                  />
                </div>

                {/* List Container */}
                <div className="flex-grow overflow-y-auto space-y-2.5 pr-1 max-h-[340px] lg:max-h-[380px]">
                  {(() => {
                    const filtered = onlineUsers.filter(u => {
                      const matchQuery = u.nickname.toLowerCase().includes(searchQuery.toLowerCase());
                      const notSelf = u.nickname !== nickname;
                      return matchQuery && notSelf;
                    });

                    if (filtered.length === 0) {
                      return (
                        <div className="h-44 border border-dashed border-slate-805 rounded-xl flex flex-col items-center justify-center p-4 text-center">
                          <Users className="w-8 h-8 text-slate-750 mb-2 animate-pulse" />
                          <p className="text-xs text-slate-500 font-sans">No other players online yet.</p>
                          <p className="text-[10px] text-slate-600 font-sans mt-1">Copy your Invite Code or share the URL to play with a friend!</p>
                        </div>
                      );
                    }

                    return filtered.map((player) => {
                      const isWaiting = player.status === 'online';
                      const isSearchingState = player.status === 'searching';
                      const isPlaying = player.status === 'in_game';
                      const isLastChallenged = lastChallengedUserId === player.id;

                      return (
                        <div 
                          key={player.id}
                          className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex justify-between items-center transition-all hover:border-slate-700/60"
                        >
                          <div className="flex items-center space-x-3.5 min-w-0">
                            <img 
                              src={player.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(player.nickname)}`}
                              alt={player.nickname}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-855 flex-shrink-0"
                            />
                            <div className="truncate min-w-0">
                              <p className="text-xs font-bold text-white truncate">{player.nickname}</p>
                              
                              <div className="flex items-center space-x-1.5 mt-0.5">
                                <span className={`w-1.5 h-1.5 rounded-full ${
                                  isPlaying ? 'bg-purple-500' : isSearchingState ? 'bg-amber-500 animate-ping' : 'bg-emerald-500'
                                }`}></span>
                                <span className="text-[9px] font-mono text-slate-400 capitalize">
                                  {isPlaying ? 'playing' : isSearchingState ? 'searching' : 'available'}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex-shrink-0">
                            <button
                              id={`challenge-btn-${player.id}`}
                              disabled={!nickname || isPlaying || isLastChallenged}
                              onClick={() => {
                                invitePlayer(player.id);
                                setLastChallengedUserId(player.id);
                                setTimeout(() => setLastChallengedUserId(null), 8000);
                              }}
                              className={`py-1.5 px-3 rounded-lg text-[10px] font-bold font-mono tracking-wider transition-all cursor-pointer ${
                                isLastChallenged
                                  ? 'bg-slate-800 text-indigo-400 border border-indigo-500/20'
                                  : isPlaying
                                  ? 'bg-slate-950/40 text-slate-600 border border-slate-900 cursor-not-allowed'
                                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow shadow-indigo-600/10'
                              }`}
                            >
                              {isLastChallenged ? 'SENT' : 'CHALLENGE'}
                            </button>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-850 flex items-center justify-between text-[11px] font-sans text-slate-400">
                  <span>Pool size: <strong className="text-white">{onlineUsers.length} online</strong></span>
                  <span className="text-[10px] text-cyan-400 font-mono">Live Lobby Arena</span>
                </div>
              </div>
            )}

            {/* TAB CONTENT: FRIENDS LIST */}
            {sidebarTab === 'friends' && (
              <div className="flex flex-col flex-grow">
                {/* Friend Addition input */}
                <form onSubmit={handleAddFriendAction} className="flex gap-2 mb-4">
                  <input
                    id="friend-nickname-input"
                    type="text"
                    placeholder="Enter Nickname..."
                    value={friendInput}
                    onChange={(e) => setFriendInput(e.target.value)}
                    className="flex-grow bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-all font-sans"
                  />
                  <button
                    id="add-friend-btn"
                    type="submit"
                    className="py-2 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-sans text-xs font-semibold cursor-pointer transition-all"
                  >
                    Add
                  </button>
                </form>

                {/* List scroll panel */}
                <div className="flex-grow overflow-y-auto space-y-2.5 pr-1 max-h-[300px] lg:max-h-[340px]">
                  {friends.length === 0 ? (
                    <div className="h-44 border border-dashed border-slate-800 rounded-xl flex flex-col items-center justify-center p-4 text-center">
                      <Users className="w-8 h-8 text-slate-750 mb-2" />
                      <p className="text-xs text-slate-500 font-sans">No friends added yet.</p>
                      <p className="text-[10px] text-slate-600 font-sans mt-0.5">Add active players by typing their nicknames above!</p>
                    </div>
                  ) : (
                    friends.map((friendName, index) => {
                      const avatarUrl = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(friendName)}`;
                      
                      return (
                        <div 
                          key={index}
                          className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex justify-between items-center transition-all hover:bg-slate-900 group"
                        >
                          <div className="flex items-center space-x-3.5 min-w-0">
                            <img 
                              src={avatarUrl} 
                              alt="avatar" 
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-850 flex-shrink-0"
                            />
                            <div className="truncate min-w-0">
                              <p className="text-xs font-semibold text-white truncate">{friendName}</p>
                              <div className="flex items-center space-x-1 mt-0.5">
                                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                                <span className="text-[9px] font-mono text-slate-500 uppercase">Available</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center space-x-1">
                            {/* Remove Friend button */}
                            <button
                              id={`remove-friend-btn-${index}`}
                              onClick={() => removeFriend(friendName)}
                              className="p-1 text-slate-500 hover:text-rose-400 hover:bg-slate-900 rounded-lg transition-all cursor-pointer"
                              title="Remove Friend"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-850 flex items-center justify-between text-[11px] font-sans text-slate-400">
                  <span>Friends count: <strong className="text-white">{friends.length}</strong></span>
                  <span>Online friends: <strong className="text-emerald-500">{friends.length}</strong></span>
                </div>
              </div>
            )}
          </motion.div>
        </div>

      </main>

      {/* Footer credits and information */}
      <footer className="w-full text-center px-4 py-6 border-t border-slate-900 z-1 z-10 text-[10px] font-mono text-slate-600 mt-auto">
        <p>© 2026 TicTacLive. Play Anyone. Anytime. WebSockets Server Authoritative Core engine.</p>
        <p className="mt-1 flex items-center justify-center space-x-1.5">
          <span>Client: React Router 6, Tailwind CSS CSS4, Framer Motion</span>
          <span className="text-slate-800">•</span>
          <span>Backend: Node Express, Socket.IO, DB-Relational JSON Cache File System</span>
        </p>
      </footer>

      {/* Matchmaking Queue Pop-up Indicator Modal overlay */}
      <AnimatePresence>
        {isSearching && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-sm glass-panel p-8 rounded-3xl relative overflow-hidden text-center flex flex-col items-center"
            >
              {/* Radial radar looking spinner */}
              <div className="relative w-32 h-32 mb-6 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-4 border-dashed border-indigo-500/20 animate-spin" style={{ animationDuration: '40s' }}></div>
                <div className="absolute inset-2 rounded-full border border-cyan-400/35 animate-spin" style={{ animationDuration: '10s', animationDirection: 'reverse' }}></div>
                <div className="absolute inset-6 rounded-full bg-gradient-to-tr from-cyan-500/20 to-indigo-500/20 blur-xl animate-pulse"></div>

                <div className="relative z-10 p-4 border border-indigo-400/40 rounded-2xl bg-slate-900 text-indigo-400 shadow-lg shadow-indigo-500/20">
                  <Compass className="w-10 h-10 animate-spin" style={{ animationDuration: '6s' }} />
                </div>
              </div>

              <h3 className="text-lg font-bold text-white tracking-wide mb-1">Finding an Opponent...</h3>
              <p className="text-xs text-indigo-300 mb-6">Locating an active player on TicTacLive</p>

              {/* Stats timer info */}
              <div className="grid grid-cols-2 gap-4 w-full bg-slate-900/60 p-3 rounded-xl border border-slate-800 font-mono text-xs mb-8 text-slate-300">
                <div className="flex flex-col items-center border-r border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase mb-1 flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Timer</span>
                  </span>
                  <span className="text-sm font-semibold text-white">{searchTimer}s</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-[10px] text-slate-500 uppercase mb-1">Estimated Wait</span>
                  <span className="text-sm font-semibold text-white">
                    {lobbyStats.queueCount > 1 ? '< 10s' : '~ 30s'}
                  </span>
                </div>
              </div>

              {searchTimer >= 4 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="w-full mb-3"
                >
                  <button
                    id="matchmake-bot-instantly-btn"
                    onClick={onStartBotMatch}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-sans text-xs font-bold cursor-pointer transition-all flex items-center justify-center space-x-1.5 shadow-lg shadow-indigo-600/15"
                  >
                    <Cpu className="w-4 h-4 text-white" />
                    <span>Match with Bot Instantly</span>
                  </button>
                </motion.div>
              )}

              <button
                id="cancel-matchmaking-btn"
                onClick={leaveQueue}
                className="w-full py-3 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-500 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer transition-all"
              >
                Cancel Queue Search
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Real-time Game Invitation (Challenge Received) Modal Overlay */}
      <AnimatePresence>
        {incomingInvite && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-sm glass-panel p-6 rounded-3xl relative overflow-hidden text-center flex flex-col items-center border border-indigo-500/35 shadow-xl shadow-indigo-500/10 bg-slate-950"
            >
              {/* Pulse glow background icon */}
              <div className="relative w-20 h-20 mb-4 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-indigo-550/20 animate-ping" style={{ animationDuration: '3s' }}></div>
                <div className="absolute inset-2 rounded-full bg-indigo-600/10 border border-indigo-500/30 flex items-center justify-center">
                  <Zap className="w-8 h-8 text-indigo-400 animate-bounce" />
                </div>
              </div>

              <h3 className="text-xl font-mono font-bold text-white tracking-wider mb-1">CHALLENGE RECEIVED!</h3>
              <p className="text-xs text-slate-450 mb-6">A duel request has arrived from Chessboard Arena</p>

              {/* Challenger Identity */}
              <div className="flex flex-col items-center p-4 bg-slate-900/50 border border-slate-850 rounded-2xl w-full mb-6">
                <img
                  src={incomingInvite.sender.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(incomingInvite.sender.nickname)}`}
                  alt="Challenger Avatar"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-xl border border-indigo-550/40 bg-slate-900 mb-2"
                />
                <span className="text-sm font-bold text-white">{incomingInvite.sender.nickname}</span>
                <span className="text-[10px] font-mono text-cyan-400 mt-1">Room Code: {incomingInvite.code}</span>
              </div>

              {/* Accept & Decline Buttons Grid */}
              <div className="grid grid-cols-2 gap-3 w-full">
                <button
                  id="decline-invite-btn"
                  onClick={() => declineInvite(incomingInvite.roomId)}
                  className="py-3 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 hover:border-slate-700 text-slate-350 font-sans text-xs font-semibold cursor-pointer transition-all active:scale-95"
                >
                  Decline
                </button>
                <button
                  id="accept-invite-btn"
                  onClick={() => acceptInvite(incomingInvite.roomId, incomingInvite.code)}
                  className="py-13 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-sans text-xs font-bold cursor-pointer transition-all active:scale-95 shadow-md shadow-indigo-600/10"
                >
                  Accept Duel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Real-time Challenge Declined Toast Feedback overlay */}
      <AnimatePresence>
        {inviteDeclinedFeedback && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-slate-950 border border-rose-500/30 text-rose-200 text-xs font-sans font-semibold flex items-center space-x-3 shadow-lg shadow-rose-950/40 max-w-sm"
          >
            <ShieldAlert className="w-5 h-5 text-rose-450 flex-shrink-0 animate-pulse" />
            <div className="flex-grow">
              <p className="font-bold text-rose-400">Challenge Refused</p>
              <p className="text-[11px] text-rose-350/80 mt-0.5">{inviteDeclinedFeedback}</p>
            </div>
            <button
              onClick={() => setInviteDeclinedFeedback(null)}
              className="p-1 hover:bg-rose-900/20 rounded text-rose-400 hover:text-white transition-all text-[10px] font-mono cursor-pointer"
            >
              DISMISS
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
