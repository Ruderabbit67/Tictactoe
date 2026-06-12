import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';
import { useGame } from '../context/GameContext';
import { 
  History as HistIcon, 
  ChevronLeft, 
  Play, 
  Pause, 
  ChevronRight, 
  ChevronLeft as ArrowLeft, 
  RotateCcw, 
  Clock, 
  Eye, 
  Tv, 
  X, 
  TrendingUp, 
  Calendar 
} from 'lucide-react';
import { MatchHistoryItem, GameMove } from '../types.js';

export default function History() {
  const { nickname } = useGame();
  const [historyList, setHistoryList] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Replay Module States
  const [activeReplayMatch, setActiveReplayMatch] = useState<any | null>(null);
  const [currentMoveIdx, setCurrentMoveIdx] = useState<number>(-1); // -1 is blank slate board
  const [isPlayingReplay, setIsPlayingReplay] = useState(false);
  const playIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchHistory = async () => {
    try {
      setIsLoading(true);
      // Query history for our local guest nickname. If empty, it loads recent public matches from server!
      const url = nickname ? `/api/history?nickname=${encodeURIComponent(nickname)}` : '/api/history';
      const res = await fetch(url);
      const data = await res.json();
      if (Array.isArray(data)) {
        setHistoryList(data);
      }
    } catch (err) {
      console.error('Failed to load move replay log:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
    return () => {
      if (playIntervalRef.current) clearInterval(playIntervalRef.current);
    };
  }, [nickname]);

  // Handle Play/Pause timer replication
  useEffect(() => {
    if (isPlayingReplay && activeReplayMatch) {
      playIntervalRef.current = setInterval(() => {
        setCurrentMoveIdx(prev => {
          if (prev >= activeReplayMatch.moves.length - 1) {
            setIsPlayingReplay(false);
            if (playIntervalRef.current) clearInterval(playIntervalRef.current);
            return prev;
          }
          return prev + 1;
        });
      }, 1500);
    } else {
      if (playIntervalRef.current) {
        clearInterval(playIntervalRef.current);
        playIntervalRef.current = null;
      }
    }

    return () => {
      if (playIntervalRef.current) clearInterval(playIntervalRef.current);
    };
  }, [isPlayingReplay, activeReplayMatch]);

  const handleOpenReplay = (match: any) => {
    setActiveReplayMatch(match);
    setCurrentMoveIdx(-1); // start empty
    setIsPlayingReplay(false);
  };

  const handleCloseReplay = () => {
    setActiveReplayMatch(null);
    setCurrentMoveIdx(-1);
    setIsPlayingReplay(false);
    if (playIntervalRef.current) clearInterval(playIntervalRef.current);
  };

  // Replay button controllers
  const stepPrev = () => {
    setIsPlayingReplay(false);
    setCurrentMoveIdx(prev => Math.max(-1, prev - 1));
  };

  const stepNext = () => {
    setIsPlayingReplay(false);
    if (activeReplayMatch) {
      setCurrentMoveIdx(prev => Math.min(activeReplayMatch.moves.length - 1, prev + 1));
    }
  };

  const resetReplay = () => {
    setIsPlayingReplay(false);
    setCurrentMoveIdx(-1);
  };

  const stepLast = () => {
    setIsPlayingReplay(false);
    if (activeReplayMatch) {
      setCurrentMoveIdx(activeReplayMatch.moves.length - 1);
    }
  };

  // Compute Board layout based on step selection
  const computedBoard = Array(9).fill(null);
  if (activeReplayMatch && activeReplayMatch.moves) {
    for (let idx = 0; idx <= currentMoveIdx; idx++) {
      const mv: GameMove = activeReplayMatch.moves[idx];
      computedBoard[mv.cell] = mv.symbol;
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 gaming-grid relative flex flex-col p-4 md:p-8">
      
      <div className="max-w-4xl w-full mx-auto flex-grow flex flex-col z-10 space-y-6">
        
        {/* Navigation Breadcrumb */}
        <div className="flex justify-between items-center">
          <Link
            id="back-lobby-history"
            to="/"
            className="flex items-center space-x-2 text-slate-400 hover:text-white transition-colors text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-850 bg-slate-900/40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Return to Lobby</span>
          </Link>

          {nickname && (
            <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest border border-slate-800 px-3 py-1 bg-slate-900/55 rounded-full">
              Player: {nickname}
            </span>
          )}
        </div>

        {/* History title branding layout */}
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-purple-500/10 border border-purple-500/30 rounded-xl flex items-center justify-center text-purple-400">
            <HistIcon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white font-sans tracking-wide">Match Records & Replays</h1>
            <p className="text-xs text-slate-400 font-mono">Select any completed duel to watch chronological move playbacks.</p>
          </div>
        </div>

        {/* Match history list box */}
        <div className="glass-panel rounded-2xl overflow-hidden flex-grow flex flex-col border border-slate-800/80">
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900/60 border-b border-slate-800 font-mono text-[10px] text-slate-505 text-slate-500 uppercase tracking-widest">
                  <th className="py-4 px-6">Match Date</th>
                  <th className="py-4 px-4">Contenders & Opponent</th>
                  <th className="py-4 px-4 text-center">Outcome</th>
                  <th className="py-4 px-4 text-center">Duration</th>
                  <th className="py-4 px-4 text-center">Moves Count</th>
                  <th className="py-4 px-6 text-right">Interactive Simulator</th>
                </tr>
              </thead>

              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-xs font-mono text-slate-500">
                      Syncing historical match indexes...
                    </td>
                  </tr>
                ) : historyList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-xs font-mono text-slate-500">
                      No matching duel records recovered. Submit matches to build replay logs!
                    </td>
                  </tr>
                ) : (
                  historyList.map((match, index) => {
                    const isWin = match.result === 'win' || match.result === 'won';
                    const isLoss = match.result === 'loss';
                    const isDraw = match.result === 'draw';

                    const badgeColor = isWin ? 'text-emerald-400 bg-emerald-950/20 border-emerald-950' :
                                       isLoss ? 'text-rose-400 bg-rose-950/20 border-rose-955' : 
                                       'text-slate-400 bg-slate-900 border-slate-800';

                    const formattedDate = new Date(match.date).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    });

                    return (
                      <motion.tr
                        key={match.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: Math.min(10, index) * 0.03 }}
                        className="border-b border-slate-900 hover:bg-slate-900/20 transition-all font-sans"
                      >
                        <td className="py-4 px-6">
                          <div className="flex items-center space-x-2 text-xs font-mono text-slate-400">
                            <Calendar className="w-3.5 h-3.5 text-slate-500" />
                            <span>{formattedDate}</span>
                          </div>
                        </td>

                        <td className="py-4 px-4 text-xs font-semibold text-white">
                          {match.opponent}
                        </td>

                        <td className="py-4 px-4 text-center">
                          <span className={`inline-block px-2.5 py-0.5 border text-[9px] font-bold font-mono uppercase rounded-md ${badgeColor}`}>
                            {match.result === 'won' || match.result === 'win' ? 'Victory' : match.result === 'loss' ? 'Defeat' : 'Draw'}
                          </span>
                        </td>

                        <td className="py-4 px-4 text-center text-xs text-slate-400 font-mono">
                          {match.duration || 'N/A'}
                        </td>

                        <td className="py-4 px-4 text-center text-xs text-slate-400 font-mono font-medium">
                          {match.moves?.length || 0} moves
                        </td>

                        <td className="py-4 px-6 text-right">
                          <button
                            id={`replay-btn-${match.id}`}
                            onClick={() => handleOpenReplay(match)}
                            disabled={!match.moves || match.moves.length === 0}
                            className="inline-flex items-center space-x-1.5 py-1 px-3 border border-slate-800 bg-slate-900 hover:border-indigo-500 text-indigo-400 hover:text-white hover:bg-indigo-650 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <Tv className="w-3.5 h-3.5" />
                            <span>Watch Replay</span>
                          </button>
                        </td>
                      </motion.tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

        </div>

        <div className="text-[10px] text-slate-500 font-mono text-center">
          Matches are archived in local JSON databases and indexed instantly for viewing playback routines.
        </div>

      </div>

      {/* MATCH REPLAY FLOATING SIMULATOR MODAL PANEL */}
      <AnimatePresence>
        {activeReplayMatch && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="w-full max-w-lg glass-panel p-6 rounded-3xl relative overflow-hidden flex flex-col items-center"
            >
              {/* Close Button */}
              <button
                id="close-replay-modal"
                onClick={handleCloseReplay}
                className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white bg-slate-900 border border-slate-800 rounded-lg transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Title branding */}
              <div className="text-center mb-6 w-full">
                <span className="text-[9px] font-mono text-indigo-400 uppercase tracking-widest">
                  Lobby Movie Player
                </span>
                <h3 className="text-md font-bold text-white mt-1 truncate px-6">
                  {activeReplayMatch.opponent}
                </h3>
                <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                  Result: <strong className="text-slate-350">{activeReplayMatch.winnerName || 'Draw'}</strong> • Duration: {activeReplayMatch.duration}
                </p>
              </div>

              {/* 3x3 Mini Replay Board */}
              <div className="grid grid-cols-3 gap-2 w-56 h-56 md:w-64 md:h-64 mb-6 bg-slate-900/40 p-2.5 rounded-xl border border-slate-850">
                {computedBoard.map((symbol, index) => {
                  const wasJustPlaced = currentMoveIdx >= 0 && activeReplayMatch.moves[currentMoveIdx]?.cell === index;
                  
                  return (
                    <div
                      key={index}
                      className={`rounded-lg flex items-center justify-center text-2xl font-black transition-all border ${
                        symbol === null
                          ? 'bg-slate-950/50 border-slate-900'
                          : wasJustPlaced
                            ? 'bg-indigo-950/40 border-indigo-400 text-indigo-400 shadow shadow-indigo-500/20 scale-105'
                            : symbol === 'X'
                              ? 'bg-slate-950 border-slate-800 text-indigo-400/70'
                              : 'bg-slate-950 border-slate-800 text-cyan-400/70'
                      }`}
                    >
                      {symbol}
                    </div>
                  );
                })}
              </div>

              {/* Playback Progression Slider */}
              <div className="w-full space-y-2 mb-6">
                <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
                  <span>Progress</span>
                  <span>Move {currentMoveIdx + 1} of {activeReplayMatch.moves.length}</span>
                </div>
                <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-805">
                  <div 
                    className="h-full bg-indigo-500 transition-all duration-300"
                    style={{ width: `${((currentMoveIdx + 1) / activeReplayMatch.moves.length) * 100}%` }}
                  ></div>
                </div>
              </div>

              {/* Text narrative comment boxes showing moves description */}
              <div className="w-full bg-slate-900/60 border border-slate-850 p-2.5 rounded-xl text-center text-xs font-mono text-indigo-305 h-12 flex items-center justify-center mb-6">
                {currentMoveIdx === -1 ? (
                  <span className="text-slate-500">Board setup. Click play or step forward.</span>
                ) : (
                  <span className="text-indigo-300">
                    🏆 Move {currentMoveIdx + 1}: <strong className="text-white">{activeReplayMatch.moves[currentMoveIdx]?.nickname}</strong> placed <strong className="text-white">{activeReplayMatch.moves[currentMoveIdx]?.symbol}</strong> in cell {activeReplayMatch.moves[currentMoveIdx]?.cell + 1}
                  </span>
                )}
              </div>

              {/* Control Deck Button Panels */}
              <div className="flex gap-2 w-full justify-center">
                <button
                  onClick={resetReplay}
                  className="p-2 border border-slate-850 bg-slate-900 hover:text-white text-slate-400 rounded-xl transition-all cursor-pointer"
                  title="First Move"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  onClick={stepPrev}
                  className="p-2 border border-slate-850 bg-slate-900 hover:text-white text-slate-400 rounded-xl transition-all cursor-pointer"
                  title="Previous Step"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>

                {/* Main Play / Pause core Toggle */}
                <button
                  onClick={() => setIsPlayingReplay(prev => !prev)}
                  className="px-6 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center space-x-1.5 transition-all cursor-pointer"
                >
                  {isPlayingReplay ? (
                    <>
                      <Pause className="w-4 h-4 fill-white" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-white" />
                      <span>Play</span>
                    </>
                  )}
                </button>

                <button
                  onClick={stepNext}
                  className="p-2 border border-slate-850 bg-slate-900 hover:text-white text-slate-400 rounded-xl transition-all cursor-pointer"
                  title="Next Step"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                <button
                  onClick={stepLast}
                  className="p-2 border border-slate-850 bg-slate-900 hover:text-white text-slate-400 rounded-xl transition-all cursor-pointer"
                  title="Last Move"
                >
                  <ChevronRight className="w-4.5 h-4.5 font-bold" />
                </button>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
