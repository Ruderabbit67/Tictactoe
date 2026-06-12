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
  Cpu 
} from 'lucide-react';

export default function Lobby() {
  const {
    nickname,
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
      setAndPersistNickname(editingName.trim());
    }
  };

  const handleRandomize = async () => {
    const generated = await generateRandomNickname();
    setEditingName(generated);
    setAndPersistNickname(generated);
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
          
          {/* Section 1: Guest Nickname setup */}
          <motion.section 
            id="nickname-setup-panel"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel p-6 rounded-2xl relative overflow-hidden"
          >
            <div className="absolute right-0 bottom-0 top-0 w-24 bg-gradient-to-l from-indigo-500/5 to-transparent pointer-events-none"></div>
            
            <h2 className="text-md font-mono text-indigo-400 uppercase tracking-widest mb-4 flex items-center space-x-2">
              <Smile className="w-4 h-4" />
              <span>Player Identity</span>
            </h2>

            <form onSubmit={handleNicknameChange} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-6 relative">
                <input
                  id="nickname-input"
                  type="text"
                  maxLength={16}
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  placeholder="Enter guest nickname..."
                  className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 placeholder-slate-500 font-medium transition-all"
                />
              </div>

              <div className="md:col-span-6 flex gap-2">
                <button
                  id="randomize-nickname-btn"
                  type="button"
                  onClick={handleRandomize}
                  className="flex-1 py-3 px-4 rounded-xl border border-dashed border-slate-700 bg-slate-950/50 text-slate-300 hover:bg-slate-900 transition-all font-sans font-medium flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Dices className="w-4.5 h-4.5 text-cyan-400" />
                  <span>Randomize</span>
                </button>

                <button
                  id="confirm-nickname-btn"
                  type="submit"
                  disabled={!editingName.trim() || editingName === nickname}
                  className="px-6 py-3 rounded-xl bg-indigo-600/90 text-white font-sans font-medium hover:bg-indigo-500 active:indigo-700 transition-all shadow-md shadow-indigo-600/10 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  Confirm
                </button>
              </div>
            </form>

            <div className="mt-3 text-[11px] font-mono text-slate-400">
              {nickname ? (
                <p className="flex items-center space-x-1.5">
                  <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping"></span>
                  <span>Currently playing as: <strong className="text-white font-semibold">{nickname}</strong></span>
                </p>
              ) : (
                <p className="text-rose-400/80">⚠️ Click Confirm or Randomize to establish your guest credentials before joining.</p>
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

        {/* Right Column: Friends Panel list (4 Cols) */}
        <div className="lg:col-span-4 flex flex-col">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-panel p-6 rounded-2xl flex flex-col h-full bg-slate-900/45 border border-slate-800/80"
          >
            <h2 className="text-md font-mono text-cyan-400 uppercase tracking-widest mb-4 flex items-center space-x-2">
              <Users className="w-4.5 h-4.5 text-cyan-400" />
              <span>Friends list</span>
            </h2>

            {/* Friend Addition input */}
            <form onSubmit={handleAddFriendAction} className="flex gap-2 mb-6">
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
            <div className="flex-grow overflow-y-auto space-y-3 pr-1 max-h-[300px] lg:max-h-[320px]">
              {friends.length === 0 ? (
                <div className="h-44 border border-dashed border-slate-800 rounded-xl flex flex-col items-center justify-center p-4 text-center">
                  <Users className="w-8 h-8 text-slate-750 mb-2" />
                  <p className="text-xs text-slate-500 font-sans">No friends added yet.</p>
                  <p className="text-[10px] text-slate-600 font-sans mt-1">Add other active players by entering their generated nicknames above!</p>
                </div>
              ) : (
                friends.map((friendName, index) => {
                  const avatarUrl = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(friendName)}`;
                  
                  return (
                    <div 
                      key={index}
                      className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex justify-between items-center transition-all hover:bg-slate-900 group"
                    >
                      <div className="flex items-center space-x-3.5">
                        <img 
                          src={avatarUrl} 
                          alt="avatar" 
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-850"
                        />
                        <div>
                          <p className="text-xs font-semibold text-white truncate max-w-[130px]">{friendName}</p>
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

            <div className="mt-4 pt-4 border-t border-slate-850 flex items-center justify-between text-[11px] font-sans text-slate-400">
              <span>Friends count: <strong className="text-white">{friends.length}</strong></span>
              <span>Online friends: <strong className="text-emerald-500">{friends.length}</strong></span>
            </div>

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
    </div>
  );
}
