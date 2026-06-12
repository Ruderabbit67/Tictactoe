import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGame } from '../context/GameContext';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Copy, 
  Check, 
  Share2, 
  MessageSquare, 
  Send, 
  LogOut, 
  RefreshCw, 
  Users, 
  Radio, 
  HelpCircle, 
  Eye, 
  Wifi, 
  WifiOff, 
  Trophy, 
  UserPlus 
} from 'lucide-react';

export default function Room() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const {
    socket,
    nickname,
    currentRoom,
    mySymbol,
    leaveCurrentRoom,
    submitMove,
    requestRematch,
    sendMessage,
    sendTypingStatus,
    typingPlayers,
    joinPrivateRoom
  } = useGame();

  const [chatInput, setChatInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isTypingLocal, setIsTypingLocal] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // If page is refreshed but Room was active, re-request entry
  useEffect(() => {
    if (!currentRoom && code) {
      joinPrivateRoom(code.toUpperCase());
    }
  }, [code, currentRoom]);

  // Scroll to bottom of chat list on new message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentRoom?.messages]);

  const handleCopyCode = () => {
    if (code) {
      navigator.clipboard.writeText(code.toUpperCase());
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleCopyLink = () => {
    const inviteUrl = `${window.location.origin}/room/${code?.toUpperCase()}`;
    navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleShareLink = async () => {
    const inviteUrl = `${window.location.origin}/room/${code?.toUpperCase()}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join my TicTacLive Tic-Tac-Toe Arena!',
          text: `Enter Room code ${code?.toUpperCase()} to battle me.`,
          url: inviteUrl
        });
      } catch (err) {
        console.warn('Share API interrupted, falling back to copy link...');
        handleCopyLink();
      }
    } else {
      handleCopyLink();
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (chatInput.trim()) {
      sendMessage(chatInput.trim());
      setChatInput('');
      
      // Clear typing status
      if (isTypingLocal) {
        sendTypingStatus(false);
        setIsTypingLocal(false);
      }
    }
  };

  const handleChatInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setChatInput(e.target.value);
    
    // Manage socket-authoritative typing state
    if (!isTypingLocal) {
      sendTypingStatus(true);
      setIsTypingLocal(true);
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      sendTypingStatus(false);
      setIsTypingLocal(false);
    }, 2000);
  };

  const handleLeaveRoomAction = () => {
    if (window.confirm('Are you sure you want to abandon this room? If playing, it will count as a forfeit!')) {
      leaveCurrentRoom();
      navigate('/');
    }
  };

  if (!currentRoom) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center font-sans space-y-4">
        <div className="w-12 h-12 border-4 border-dashed border-indigo-500 rounded-full animate-spin"></div>
        <p className="text-slate-400 text-sm font-mono tracking-wider">Syncing socket connection for arena {code}...</p>
        <button 
          onClick={() => navigate('/')} 
          className="text-indigo-400 hover:underline text-xs mt-4"
        >
          Return to Hub Menu
        </button>
      </div>
    );
  }

  const { game, players, spectators, status } = currentRoom;

  // Determine active players
  const playerX = game?.playerX || players[0];
  const playerO = game?.playerO || players[1];

  // Helper stats for headers
  const isOpponentConnected = players.length >= 2;
  const isMyTurn = game && game.status === 'active' && game.turn === mySymbol;

  // Derive score states
  // We can look at persistent user stats or show current room wins. Let's show wins/draws count inside active game context or 0
  const winnerName = game?.winnerId === 'draw' 
    ? 'Draw' 
    : (game?.winnerId === playerX?.id ? playerX?.nickname : (game?.winnerId === playerO?.id ? playerO?.nickname : null));

  return (
    <div className="min-h-screen bg-slate-950 gaming-grid relative flex flex-col">
      
      {/* Top visual navigation header */}
      <header className="w-full glass-panel border-b border-slate-800 z-10 px-4 py-3 md:px-8 flex justify-between items-center">
        <button
          onClick={handleLeaveRoomAction}
          className="flex items-center space-x-2 text-slate-400 hover:text-rose-400 transition-colors font-sans text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-850 bg-slate-950/60 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Leave Arena</span>
        </button>

        {/* Room Title */}
        <div className="text-center">
          <div className="flex items-center justify-center space-x-1.5">
            <span className="text-slate-500 uppercase font-mono text-[10px] tracking-widest">Arena Code:</span>
            <span className="text-sm font-bold font-mono text-cyan-400 tracking-wider uppercase">{code}</span>
            <button
              onClick={handleCopyCode}
              className="p-1 text-slate-550 hover:text-white transition-all cursor-pointer"
              title="Copy Room Code"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          <div className="flex items-center justify-center space-x-1.5 mt-0.5">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
            <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">
              {status === 'playing' ? 'Combat Phase' : 'Waiting Phase'}
            </span>
          </div>
        </div>

        {/* Spectator Track and presence state */}
        <div className="flex items-center space-x-3 text-xs font-mono">
          {spectators.length > 0 && (
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-indigo-950/40 border border-indigo-900/60 text-indigo-300">
              <Eye className="w-3.5 h-3.5" />
              <span>{spectators.length}</span>
            </div>
          )}
          <div className="hidden xs:flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-emerald-950/30 border border-emerald-900/40 text-emerald-400">
            <Wifi className="w-3.5 h-3.5" />
            <span className="hidden sm:inline uppercase text-[9px] font-bold">Synced</span>
          </div>
        </div>
      </header>

      {/* Main gaming stage container splits: Left - Board / Right - Chat & Sidebar */}
      <div className="flex-grow max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 z-10 flex flex-col md:grid">
        
        {/* Play Stage grid (8 Cols): holds players cards and interactive grid canvas */}
        <div className="lg:col-span-8 flex flex-col space-y-6">
          
          {/* Section A: Duel Player status Cards */}
          <div className="grid grid-cols-2 gap-4">
            
            {/* Player X Detail card */}
            <div 
              className={`p-4 rounded-xl border transition-all ${
                game?.turn === 'X' && game?.status === 'active'
                  ? 'bg-indigo-950/35 border-indigo-500/80 shadow-lg shadow-indigo-500/10' 
                  : 'bg-slate-900/50 border-slate-800'
              }`}
            >
              <div className="flex items-center space-x-3">
                {playerX ? (
                  <>
                    <img 
                      src={playerX.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(playerX.nickname)}`}
                      alt="Player X Avatar" 
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-lg bg-slate-950 border border-slate-800 flex-shrink-0 bg-slate-900"
                    />
                    <div className="min-w-0 flex-grow">
                      <p className="text-xs text-indigo-400 font-mono tracking-widest uppercase font-bold flex items-center justify-between">
                        <span>Player X</span>
                        {playerX.id === socket?.id || playerX.nickname.toLowerCase() === nickname.toLowerCase() ? (
                          <span className="text-[8px] bg-indigo-500/20 text-indigo-300 rounded px-1 lowercase font-sans">you</span>
                        ) : null}
                      </p>
                      <p className="text-sm font-semibold text-white truncate">{playerX.nickname}</p>
                      <p className="text-[9px] font-mono mt-0.5 text-slate-400">
                        Status: <strong className={playerX.status === 'online' ? 'text-emerald-500' : 'text-amber-500'}>{playerX.status}</strong>
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center space-x-2 w-full">
                    <div className="w-10 h-10 rounded-lg bg-slate-950 border border-slate-850 animate-pulse"></div>
                    <span className="text-xs text-slate-500 font-mono animate-pulse">Awaiting player...</span>
                  </div>
                )}
              </div>
            </div>

            {/* Player O Detail card */}
            <div 
              className={`p-4 rounded-xl border transition-all ${
                game?.turn === 'O' && game?.status === 'active'
                  ? 'bg-cyan-955 border-cyan-500/80 shadow-lg shadow-cyan-500/10' 
                  : 'bg-slate-900/50 border-slate-800'
              }`}
            >
              <div className="flex items-center space-x-3">
                {playerO ? (
                  <>
                    <img 
                      src={playerO.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(playerO.nickname)}`}
                      alt="Player O Avatar" 
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-lg bg-slate-950 border border-slate-800 flex-shrink-0 bg-slate-900"
                    />
                    <div className="min-w-0 flex-grow">
                      <p className="text-xs text-cyan-400 font-mono tracking-widest uppercase font-bold flex items-center justify-between">
                        <span>Player O</span>
                        {playerO.id === socket?.id || playerO.nickname.toLowerCase() === nickname.toLowerCase() ? (
                          <span className="text-[8px] bg-cyan-400/20 text-cyan-300 rounded px-1 lowercase font-sans">you</span>
                        ) : null}
                      </p>
                      <p className="text-sm font-semibold text-white truncate">{playerO.nickname}</p>
                      <p className="text-[9px] font-mono mt-0.5 text-slate-400">
                        Status: <strong className={playerO.status === 'online' ? 'text-emerald-500' : 'text-amber-500'}>{playerO.status}</strong>
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center space-x-2 w-full">
                    <div className="w-10 h-10 rounded-lg bg-slate-950 border border-slate-850 animate-pulse"></div>
                    <span className="text-xs text-slate-500 font-mono animate-pulse">Awaiting player...</span>
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* Section B: Board Area or Invitation panel if waiting */}
          <div className="glass-panel flex-grow rounded-2xl flex flex-col items-center justify-center p-6 relative min-h-[300px] md:min-h-[400px]">
            
            {!isOpponentConnected ? (
              // Matchmaking holding screen for private link distribution
              <div className="max-w-md w-full text-center space-y-6 py-8">
                <div className="mx-auto w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                  <UserPlus className="w-8 h-8" />
                </div>
                
                <div>
                  <h3 className="text-lg font-bold text-white mb-2">Invite your challenger</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    This private room is waiting for an opponent. Copy the direct match code or invite links to start the duel!
                  </p>
                </div>

                <div className="space-y-3">
                  {/* Share button or direct web URL display */}
                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-400 select-all truncate mr-2">
                      {window.location.host}/room/{code?.toUpperCase()}
                    </span>
                    <button
                      id="inner-copy-link-btn"
                      onClick={handleCopyLink}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600 hover:text-white transition-all text-xs font-semibold flex items-center space-x-1.5 text-slate-300 cursor-pointer"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <button
                      id="invite-share-btn"
                      onClick={handleShareLink}
                      className="flex-grow py-3 px-4 rounded-xl bg-indigo-600/90 text-white font-sans text-xs font-semibold hover:bg-indigo-500 active:bg-indigo-700 transition-all flex items-center justify-center space-x-2 cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>Share Invitation</span>
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-900 text-[10px] font-mono text-slate-500">
                  Room remains active in matchmaking server memory. Close browser to terminate room lease.
                </div>
              </div>
            ) : (
              // ACTIVE MULTIPLAYER BOARD
              <div className="flex flex-col items-center">
                
                {/* 3x3 Grid Canvas */}
                <div className="grid grid-cols-3 gap-3 w-72 h-72 md:w-96 md:h-96">
                  {game?.board.map((symbol, index) => {
                    const isWinningCell = game.winningCells?.includes(index);
                    
                    return (
                      <button
                        key={index}
                        id={`cell-${index}`}
                        disabled={symbol !== null || game.status !== 'active' || mySymbol === 'spectator' || !isMyTurn}
                        onClick={() => submitMove(index)}
                        className={`text-4xl md:text-5xl font-extrabold rounded-2xl flex items-center justify-center transition-all relative select-none cursor-pointer duration-200 border-2 ${
                          symbol === null 
                            ? 'bg-slate-900/60 border-slate-800/80 hover:bg-slate-900 hover:border-slate-700 active:scale-95 disabled:hover:bg-slate-900/60 disabled:cursor-not-allowed' 
                            : isWinningCell 
                              ? 'bg-emerald-950/40 border-emerald-400/90 text-emerald-400 shadow-lg shadow-emerald-500/20' 
                              : symbol === 'X'
                                ? 'bg-slate-900 border-indigo-500/45 text-indigo-400'
                                : 'bg-slate-900 border-cyan-500/45 text-cyan-400'
                        }`}
                      >
                        {symbol === 'X' && (
                          <motion.span 
                            initial={{ scale: 0.3, opacity: 0, rotate: -45 }}
                            animate={{ scale: 1, opacity: 1, rotate: 0 }}
                          >
                            X
                          </motion.span>
                        )}
                        {symbol === 'O' && (
                          <motion.span 
                            initial={{ scale: 0.3, opacity: 0, rotate: 45 }}
                            animate={{ scale: 1, opacity: 1, rotate: 0 }}
                          >
                            O
                          </motion.span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Sub Game descriptive text */}
                <div className="mt-8 text-center">
                  {game?.status === 'active' ? (
                    <div className="space-y-1">
                      {mySymbol === 'spectator' ? (
                        <p className="text-slate-400 text-sm font-mono flex items-center justify-center space-x-2">
                          <Eye className="w-4 h-4 text-indigo-400 animate-pulse" />
                          <span>Spectating... Current Turn: <strong className="text-white">{game.turn}</strong></span>
                        </p>
                      ) : (
                        <p className={`text-sm tracking-wider font-semibold ${isMyTurn ? 'text-indigo-400' : 'text-slate-400'}`}>
                          {isMyTurn ? (
                            <span className="flex items-center space-x-1.5 animate-pulse">
                              <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                              <span>Your Turn ({mySymbol})</span>
                            </span>
                          ) : (
                            <span>Opponent's Turn ({game.turn})</span>
                          )}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-lg font-bold text-white uppercase tracking-wider neon-text-primary">
                        {game?.winnerId === 'draw' ? '⚔️ MATCH IS A DRAW ⚔️' : `🏆 ${winnerName} Wins! 🏆`}
                      </p>

                      {mySymbol !== 'spectator' && (
                        <div className="flex gap-3 justify-center">
                          <button
                            id="game-rematch-btn"
                            onClick={requestRematch}
                            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-sans font-semibold text-xs flex items-center space-x-2 transition-all cursor-pointer shadow-md shadow-indigo-600/10"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>
                              {game?.rematchRequests.includes(mySymbol === 'X' ? playerX.id : playerO?.id || '') 
                                ? 'Waiting for Opponent...' 
                                : 'Request Rematch'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

              </div>
            )}

          </div>

        </div>

        {/* Sidebar Space (4 Cols): Holds Interactive Chat and Messaging interface */}
        <div className="lg:col-span-4 flex flex-col h-[400px] lg:h-auto">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass-panel rounded-2xl flex flex-col h-full bg-slate-900/40 border border-slate-800/80 overflow-hidden"
          >
            
            {/* Chat header */}
            <div className="bg-slate-900/60 border-b border-slate-800/80 p-4 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center space-x-2">
                <MessageSquare className="w-4 h-4 text-indigo-400" />
                <span className="text-xs font-mono uppercase tracking-wider font-semibold text-white">Lobby Chat</span>
              </div>
              <span className="text-[10px] bg-indigo-950/50 border border-indigo-900 rounded px-2 py-0.5 text-indigo-300 font-mono">
                online
              </span>
            </div>

            {/* Messaging scroll-tray */}
            <div className="flex-grow overflow-y-auto p-4 space-y-4 max-h-56 lg:max-h-none">
              {currentRoom.messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-4 text-center text-slate-500">
                  <MessageSquare className="w-8 h-8 text-slate-800 mb-2" />
                  <p className="text-xs font-sans">No messages yet. Send good luck greetings!</p>
                </div>
              ) : (
                currentRoom.messages.map((msg, index) => {
                  const isMe = msg.userId === socket?.id || msg.nickname.toLowerCase() === nickname.toLowerCase();
                  const isSystem = msg.userId === 'system';

                  if (isSystem) {
                    return (
                      <div key={index} className="text-center font-mono text-[10px] text-indigo-400 bg-indigo-950/15 py-1 px-3 border border-indigo-950/30 rounded-lg">
                        {msg.message}
                      </div>
                    );
                  }

                  return (
                    <div 
                      key={index}
                      className={`flex flex-col max-w-[85%] ${isMe ? 'ml-auto items-end' : 'mr-auto items-start'}`}
                    >
                      <span className="text-[9px] font-mono text-slate-500 px-1 mb-0.5">{msg.nickname}</span>
                      <div 
                        className={`p-3 rounded-2xl text-xs leading-relaxed ${
                          isMe 
                            ? 'bg-indigo-600 text-white rounded-tr-none' 
                            : 'bg-slate-850 text-slate-200 rounded-tl-none border border-slate-800'
                        }`}
                      >
                        {msg.message}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Typing status and form entry footer */}
            <div className="p-4 bg-slate-900/40 border-t border-slate-800 flex-shrink-0">
              
              {/* Typing notifier */}
              <div className="h-4 text-[10px] font-mono text-slate-400 mb-2 truncate px-1">
                {typingPlayers.length > 0 && (
                  <span className="flex items-center space-x-1">
                    <span className="w-1 h-1 bg-cyan-400 rounded-full animate-ping"></span>
                    <span>{typingPlayers.join(', ')} {typingPlayers.length === 1 ? 'is' : 'are'} typing...</span>
                  </span>
                )}
              </div>

              <form onSubmit={handleSendChat} className="flex gap-2">
                <input
                  id="chat-message-input"
                  type="text"
                  maxLength={150}
                  placeholder="Enter message..."
                  value={chatInput}
                  onChange={handleChatInputChange}
                  className="flex-grow bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all font-sans"
                />
                
                <button
                  id="chat-message-send"
                  type="submit"
                  disabled={chatInput.trim().length === 0}
                  className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl flex items-center justify-center transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>

          </motion.div>
        </div>

      </div>

    </div>
  );
}
