import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { Trophy, ChevronLeft, Search, Medal, Target, Star, Trash2 } from 'lucide-react';
import { PlayerStats } from '../types.js';

export default function Leaderboard() {
  const [stats, setStats] = useState<PlayerStats[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchStats = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/leaderboard');
      const data = await res.json();
      if (Array.isArray(data)) {
        setStats(data);
      }
    } catch (err) {
      console.error('Failed to load leaderboard database stats:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const filteredStats = stats.filter(row => 
    row.nickname.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-950 gaming-grid relative flex flex-col p-4 md:p-8">
      {/* Decorative Orbs */}
      <div className="absolute top-10 left-10 w-48 h-48 rounded-full bg-yellow-400/5 blur-[100px] pointer-events-none"></div>

      <div className="max-w-4xl w-full mx-auto flex-grow flex flex-col z-10 space-y-6">
        
        {/* Navigation Breadcrumb */}
        <div className="flex justify-between items-center">
          <Link
            id="back-to-lobby-btn"
            to="/"
            className="flex items-center space-x-2 text-slate-400 hover:text-white transition-colors text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-850 bg-slate-900/40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Return to Lobby</span>
          </Link>

          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest border border-indigo-900 px-3 py-1 bg-indigo-950/20 rounded-full">
            Elite Esports Arena
          </span>
        </div>

        {/* Header Title branding */}
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-yellow-500/10 border border-yellow-500/30 rounded-xl flex items-center justify-center text-yellow-400">
            <Trophy className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white font-sans tracking-wide">Global Leaderboard</h1>
            <p className="text-xs text-slate-400 font-mono">Real-time competitive standings on TicTacLive.</p>
          </div>
        </div>

        {/* Input search panel */}
        <div className="relative">
          <Search className="absolute left-4 top-3.5 w-4.5 h-4.5 text-slate-500" />
          <input
            id="leaderboard-search"
            type="text"
            placeholder="Search competitor nickname..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-12 pr-4 py-3 text-xs text-white focus:outline-none focus:border-yellow-500 transition-all placeholder-slate-505 font-medium"
          />
        </div>

        {/* Stats Grid Dashboard */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className="glass-card p-4 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono text-slate-550 uppercase">Top Contender</span>
              <p className="text-sm font-semibold text-white truncate mt-0.5">
                {stats[0] ? stats[0].nickname : 'None yet'}
              </p>
            </div>
            <Medal className="w-5 h-5 text-yellow-500" />
          </div>

          <div className="glass-card p-4 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono text-slate-550 uppercase">Total Entrants</span>
              <p className="text-sm font-semibold text-white mt-0.5">{stats.length} Players</p>
            </div>
            <Target className="w-5 h-5 text-indigo-400" />
          </div>

          <div className="hidden md:flex glass-card p-4 rounded-xl items-center justify-between">
            <div>
              <span className="text-[10px] font-mono text-slate-550 uppercase">Elite Win Rate</span>
              <p className="text-sm font-semibold text-white mt-0.5">
                {stats[0] ? `${stats[0].winRate}%` : '0%'}
              </p>
            </div>
            <Star className="w-5 h-5 text-cyan-400" />
          </div>
        </div>

        {/* Main List Box */}
        <div className="glass-panel rounded-2xl overflow-hidden flex-grow flex flex-col border border-slate-800/80">
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900/60 border-b border-slate-800 font-mono text-[10px] text-slate-500 uppercase tracking-widest">
                  <th className="py-4 px-6 text-center">Rank</th>
                  <th className="py-4 px-4">Nickname</th>
                  <th className="py-4 px-4 text-center">Wins</th>
                  <th className="py-4 px-4 text-center">Losses</th>
                  <th className="py-4 px-4 text-center">Draws</th>
                  <th className="py-4 px-4 text-center">Games</th>
                  <th className="py-4 px-6 text-right">Win Rate</th>
                </tr>
              </thead>

              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-xs font-mono text-slate-500">
                      Querying Standings data engine...
                    </td>
                  </tr>
                ) : filteredStats.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-xs font-mono text-slate-500">
                      No matching guest statistics discovered.
                    </td>
                  </tr>
                ) : (
                  filteredStats.map((row, index) => {
                    const isTopThree = index < 3;
                    const rankBadgeColor = 
                      index === 0 ? 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30' :
                      index === 1 ? 'text-slate-350 bg-slate-300/10 border-slate-400/35' :
                      index === 2 ? 'text-amber-600 bg-amber-700/10 border-amber-800/30' : '';

                    return (
                      <motion.tr
                        key={row.userId}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(10, index) * 0.04 }}
                        className="border-b border-slate-900 hover:bg-slate-900/30 transition-all"
                      >
                        <td className="py-4 px-6 text-center font-mono">
                          {isTopThree ? (
                            <span className={`inline-flex items-center justify-center w-6 h-6 rounded-md border text-xs font-extrabold ${rankBadgeColor}`}>
                              {index + 1}
                            </span>
                          ) : (
                            <span className="text-slate-500 font-mono text-xs">{index + 1}</span>
                          )}
                        </td>

                        <td className="py-4 px-4">
                          <div className="flex items-center space-x-3">
                            <img
                              src={`https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(row.nickname)}`}
                              alt="Avatar"
                              referrerPolicy="no-referrer"
                              className="w-7 h-7 rounded bg-slate-950 border border-slate-850 flex-shrink-0"
                            />
                            <span className="text-xs font-semibold text-white font-sans">{row.nickname}</span>
                          </div>
                        </td>

                        <td className="py-4 px-4 text-center text-xs text-slate-300 font-mono font-medium">
                          {row.wins}
                        </td>

                        <td className="py-4 px-4 text-center text-xs text-slate-300 font-mono">
                          {row.losses}
                        </td>

                        <td className="py-4 px-4 text-center text-xs text-slate-300 font-mono">
                          {row.draws}
                        </td>

                        <td className="py-4 px-4 text-center text-xs text-slate-400 font-mono">
                          {row.gamesPlayed}
                        </td>

                        <td className="py-4 px-6 text-right font-mono text-xs">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                            row.winRate >= 65 ? 'text-emerald-400 bg-emerald-950/20' :
                            row.winRate >= 45 ? 'text-indigo-400 bg-indigo-950/20' : 'text-slate-400 bg-slate-900'
                          }`}>
                            {row.winRate}%
                          </span>
                        </td>
                      </motion.tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

        </div>

        <div className="text-[10px] text-slate-650 text-slate-500 font-mono text-center">
          Leaderboard records resets upon server deployment container changes. All rates strictly rounded.
        </div>

      </div>
    </div>
  );
}
