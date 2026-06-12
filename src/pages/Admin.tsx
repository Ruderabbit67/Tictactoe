import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { 
  ShieldCheck, 
  ChevronLeft, 
  Users, 
  Radio, 
  Activity, 
  Tv, 
  Database, 
  Cpu, 
  Send, 
  MessageSquare, 
  Clock, 
  Terminal, 
  RefreshCw 
} from 'lucide-react';
import { GlobalDashboardStats } from '../types.js';

export default function Admin() {
  const [panelStats, setPanelStats] = useState<GlobalDashboardStats | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboard = async () => {
    try {
      const res = await fetch('/api/admin/dashboard');
      const data = await res.json();
      setPanelStats(data);
      
      // Inject dummy real-time engine logging
      const timeStr = new Date().toLocaleTimeString();
      const logsToInsert = [
        `[${timeStr}] Engine telemetry logs updated successfully`,
        `[${timeStr}] Active polling websockets: ${data.onlinePlayers} registered clients`,
        `[${timeStr}] Matchmaking queue evaluated: count=${data.matchmakingQueueSize}`,
        `[${timeStr}] Total game sessions created: active=${data.activeRooms}`
      ];
      setLogs(prev => [logsToInsert[0], logsToInsert[1], ...prev.slice(0, 10)]);

    } catch (err) {
      console.error('Failed to query admin stats endpoints', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
    // Auto-refresh every 3 seconds for professional active feel
    const interval = setInterval(fetchDashboard, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 gaming-grid relative flex flex-col p-4 md:p-8 font-sans">
      
      {/* Dynamic Background Spotlight */}
      <div className="absolute top-1/2 left-1/3 w-64 h-64 rounded-full bg-indigo-500/5 blur-[120px] pointer-events-none"></div>

      <div className="max-w-4xl w-full mx-auto flex-grow flex flex-col z-10 space-y-6">

        {/* Dashboard Navigation */}
        <div className="flex justify-between items-center">
          <Link
            id="admin-to-lobby-btn"
            to="/"
            className="flex items-center space-x-2 text-slate-400 hover:text-white transition-colors text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-850 bg-slate-900/40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Return to Lobby</span>
          </Link>

          <span className="flex items-center space-x-1.5 text-[10px] font-mono text-emerald-400 uppercase tracking-widest border border-emerald-900/40 px-3 py-1 bg-emerald-950/20 rounded-full">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
            <span>Live Monitor Active</span>
          </span>
        </div>

        {/* Header Title */}
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-indigo-500/10 border border-indigo-500/30 rounded-xl flex items-center justify-center text-indigo-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white font-sans tracking-wide">Admin Control Console</h1>
            <p className="text-xs text-slate-400 font-mono">TicTacLive platform telemetry database gauges.</p>
          </div>
        </div>

        {/* Loader Status */}
        {isLoading && !panelStats ? (
          <div className="py-20 text-center font-mono text-xs text-slate-500">
            Scanning platform system gauges...
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* Grid layout panel for Stats indicators */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
              
              {/* Stat 1: Total Players */}
              <div className="glass-panel p-5 rounded-2xl border-slate-800">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-[10px] font-mono uppercase text-slate-500 tracking-wider">Total Registered guests</span>
                  <Users className="w-4 h-4 text-slate-500" />
                </div>
                <div className="flex items-baseline space-x-2">
                  <h3 className="text-2xl font-black text-white font-mono">{panelStats?.totalPlayers}</h3>
                  <span className="text-[10px] text-indigo-400 font-mono">records</span>
                </div>
              </div>

              {/* Stat 2: Online Players */}
              <div className="glass-panel p-5 rounded-2xl border-indigo-500/40 neon-border-primary">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-[10px] font-mono uppercase text-indigo-400 tracking-wider">Active Websockets</span>
                  <Radio className="w-4 h-4 text-indigo-400 animate-pulse" />
                </div>
                <div className="flex items-baseline space-x-2">
                  <h3 className="text-2xl font-black text-white font-mono">{panelStats?.onlinePlayers}</h3>
                  <span className="text-[10px] text-emerald-400 font-mono animate-pulse">online</span>
                </div>
              </div>

              {/* Stat 3: Active Rooms */}
              <div className="glass-panel p-5 rounded-2xl border-purple-500/30">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-[10px] font-mono uppercase text-purple-400 tracking-wider">Live Arenas</span>
                  <Tv className="w-4 h-4 text-purple-400" />
                </div>
                <div className="flex items-baseline space-x-2">
                  <h3 className="text-2xl font-black text-white font-mono">{panelStats?.activeRooms}</h3>
                  <span className="text-[10px] text-purple-350 font-mono">gaming</span>
                </div>
              </div>

              {/* Stat 4: Games Played Today */}
              <div className="glass-panel p-5 rounded-2xl border-slate-800">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-[10px] font-mono uppercase text-slate-500 tracking-wider">Matches Today</span>
                  <Activity className="w-4 h-4 text-slate-500" />
                </div>
                <div className="flex items-baseline space-x-2">
                  <h3 className="text-2xl font-black text-white font-mono">{panelStats?.gamesPlayedToday}</h3>
                  <span className="text-[10px] text-slate-450 font-mono">duels</span>
                </div>
              </div>

              {/* Stat 5: Matchmaking Queue */}
              <div className="glass-panel p-5 rounded-2xl border-slate-800">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-[10px] font-mono uppercase text-cyan-400 tracking-wider">Queue Pool</span>
                  <Cpu className="w-4 h-4 text-cyan-400 animate-spin" style={{ animationDuration: '4s' }} />
                </div>
                <div className="flex items-baseline space-x-2">
                  <h3 className="text-2xl font-black text-white font-mono">{panelStats?.matchmakingQueueSize}</h3>
                  <span className="text-[10px] text-cyan-400 font-mono">waiting</span>
                </div>
              </div>

              {/* Stat 6: Chat Messages Sent */}
              <div className="glass-panel p-5 rounded-2xl border-slate-800">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-[10px] font-mono uppercase text-slate-500 tracking-wider">Chat Volume</span>
                  <MessageSquare className="w-4 h-4 text-slate-500" />
                </div>
                <div className="flex items-baseline space-x-2">
                  <h3 className="text-2xl font-black text-white font-mono">{panelStats?.chatMessagesSent}</h3>
                  <span className="text-[10px] text-slate-450 font-mono">messages</span>
                </div>
              </div>

            </div>

            {/* Diagnostic Console panel */}
            <div className="glass-panel rounded-2xl p-6 border-slate-850 flex flex-col space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-slate-900">
                <div className="flex items-center space-x-2">
                  <Terminal className="w-4.5 h-4.5 text-indigo-400" />
                  <h3 className="text-xs font-semibold text-white font-mono">Active Socket Server Logs</h3>
                </div>
                <span className="text-[9px] font-mono text-slate-500 uppercase">Reserves 10 latest logs</span>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-900 h-56 overflow-y-auto font-mono text-xs space-y-2 text-indigo-300">
                {logs.length === 0 ? (
                  <div className="text-center text-slate-700 py-12">No console operations recorded. Poll stats to trigger logs.</div>
                ) : (
                  logs.map((log, lIdx) => (
                    <div key={lIdx} className="hover:bg-slate-900 py-0.5 px-1 rounded truncate">
                      <span className="text-slate-650 text-slate-550 mr-2">&gt;</span>
                      <span>{log}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Admin action buttons */}
            <div className="flex justify-center">
              <button
                onClick={fetchDashboard}
                className="py-2.5 px-6 rounded-xl border border-slate-800 bg-slate-900/80 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-900 transition-all flex items-center space-x-2 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '3s' }} />
                <span>Force Telemetry Sync</span>
              </button>
            </div>

          </div>
        )}

        <footer className="text-[10px] text-slate-550 text-slate-505 font-mono text-center">
          Operations parameters are fully bound to the running Socket.IO process port 3000 on node system container.
        </footer>

      </div>
    </div>
  );
}
