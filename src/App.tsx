import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { GameProvider, useGame } from './context/GameContext';
import Lobby from './pages/Lobby';
import Room from './pages/Room';
import Leaderboard from './pages/Leaderboard';
import History from './pages/History';
import Admin from './pages/Admin';
import { Award, Trophy, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

function FloatingAchievements() {
  const { recentBanners } = useGame();

  return (
    <div className="fixed top-4 right-4 z-50 pointer-events-none flex flex-col space-y-3 w-80 max-w-full">
      <AnimatePresence>
        {recentBanners.map((banner) => (
          <motion.div
            key={banner.id}
            initial={{ opacity: 0, x: 50, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 50, scale: 0.95 }}
            className="pointer-events-auto p-4 rounded-xl glass-panel border border-yellow-500/50 shadow-xl shadow-yellow-500/10 flex items-start space-x-3 bg-slate-900"
          >
            <div className="w-10 h-10 rounded-lg bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center text-yellow-400 flex-shrink-0">
              <Trophy className="w-5 h-5 animate-bounce" />
            </div>
            
            <div className="flex-grow min-w-0">
              <span className="text-[10px] font-mono font-bold text-yellow-500 uppercase tracking-widest">
                Achievement Unlocked!
              </span>
              <h4 className="text-sm font-bold text-white truncate">{banner.name}</h4>
              <p className="text-[11px] text-slate-350 leading-tight mt-0.5">{banner.desc}</p>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <GameProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Lobby />} />
          <Route path="/room/:code" element={<Room />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/history" element={<History />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
        
        {/* Floating overlays */}
        <FloatingAchievements />
      </BrowserRouter>
    </GameProvider>
  );
}
