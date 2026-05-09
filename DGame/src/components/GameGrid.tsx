import GameCard from './GameCard';
import { motion } from 'motion/react';
import { ChevronRight, Trophy, Download } from 'lucide-react';

const GAMES = [
  {
    title: "CYBERPULSE",
    category: "Action RPG",
    players: "12K",
    rating: "4.9",
    image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2070&auto=format&fit=crop",
    isTrending: true
  },
  {
    title: "NEON DRIFT",
    category: "Racing",
    players: "8K",
    rating: "4.7",
    image: "https://images.unsplash.com/photo-1511512578047-dfb367046420?q=80&w=2070&auto=format&fit=crop",
    isTrending: true
  },
  {
    title: "VOID RUNNER",
    category: "Platformer",
    players: "5K",
    rating: "4.5",
    image: "https://images.unsplash.com/photo-1614027164847-1b28014329e2?q=80&w=2070&auto=format&fit=crop"
  },
  {
    title: "QUANTUM SIEGE",
    category: "Strategy",
    players: "15K",
    rating: "4.8",
    image: "https://images.unsplash.com/photo-1552820728-8b83bb6b773f?q=80&w=2070&auto=format&fit=crop"
  },
  {
    title: "SHADOW OPS",
    category: "Shooter",
    players: "22K",
    rating: "4.9",
    image: "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?q=80&w=2070&auto=format&fit=crop",
    isTrending: true
  },
  {
    title: "MYSTIC REALM",
    category: "MMORPG",
    players: "45K",
    rating: "4.6",
    image: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=2070&auto=format&fit=crop"
  }
];

export default function GameGrid() {
  return (
    <>
      <div className="col-span-12 xl:col-span-3 row-span-3 bento-card p-6 flex flex-col">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-bold text-slate-200">Friends Online</h3>
          <span className="text-xs text-gaming-primary font-bold cursor-pointer hover:underline">View All</span>
        </div>
        <div className="space-y-6">
          {[
            { name: "Alex Vance", game: "Cyberpulse", color: "bg-orange-500", initial: "AV" },
            { name: "Kira Storm", game: "Away - 5m", color: "bg-blue-500", initial: "KS" },
            { name: "Maka_King", game: "Neon Drift", color: "bg-emerald-500", initial: "MK" }
          ].map((friend, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl ${friend.color}/20 border border-${friend.color.split('-')[1]}-500/40 flex items-center justify-center font-bold text-${friend.color.split('-')[1]}-500 text-xs`}>
                {friend.initial}
              </div>
              <div>
                <div className="text-sm font-bold text-slate-200">{friend.name}</div>
                <div className={`text-[10px] ${friend.game.includes('Away') ? 'text-slate-500' : 'text-green-400 font-medium'}`}>
                  {friend.game.includes('Away') ? friend.game : `Playing: ${friend.game}`}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="col-span-12 xl:col-span-3 row-span-3 bento-card p-6 flex flex-col">
        <h3 className="font-bold text-slate-200 mb-6">Global Ranking</h3>
        <div className="flex-grow flex flex-col justify-center gap-6">
          <div className="bg-slate-800/40 p-4 rounded-2xl border border-slate-700/50 flex items-end justify-between">
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Current Rank</div>
              <div className="text-3xl font-black text-gaming-primary">#1,248</div>
            </div>
            <div className="text-right">
              <div className="text-xs font-bold text-slate-300">Top 2%</div>
              <div className="w-24 h-1.5 bg-slate-700 rounded-full mt-2 overflow-hidden">
                <div className="bg-gaming-primary h-full w-[82%]"></div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-800/40 p-4 rounded-2xl border border-slate-700/50 text-center">
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Matches</div>
              <div className="text-xl font-bold text-slate-200">482</div>
            </div>
            <div className="bg-slate-800/40 p-4 rounded-2xl border border-slate-700/50 text-center">
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Win Rate</div>
              <div className="text-xl font-bold text-green-400">64%</div>
            </div>
          </div>
        </div>
      </div>

      <div className="col-span-12 xl:col-span-3 row-span-2 bg-gradient-to-br from-rose-900 to-rose-950 rounded-3xl border border-rose-500/30 p-8 flex flex-col justify-between group overflow-hidden relative">
        <div className="absolute -top-10 -right-10 opacity-10 group-hover:scale-110 transition-transform duration-700 pointer-events-none">
          <Trophy className="w-48 h-48 text-rose-300" />
        </div>
        <div className="relative z-10">
          <span className="text-[10px] font-bold text-rose-300 uppercase tracking-widest bg-rose-500/20 px-3 py-1 rounded-full border border-rose-500/30">Major Event</span>
          <h4 className="mt-6 font-display font-black text-2xl text-white tracking-tight">WINTER OPEN '24</h4>
          <p className="text-xs text-rose-200/60 mt-2">Qualifiers end in 2 days. Register your team now.</p>
        </div>
        <button className="w-full bg-rose-600 hover:bg-rose-500 py-3 rounded-xl text-xs font-bold text-white transition-all shadow-lg shadow-rose-950/50 hover:scale-105 active:scale-95 relative z-10 mt-6 md:mt-0">
          Register Team
        </button>
      </div>

      <div className="col-span-12 xl:col-span-3 row-span-2 bento-card p-8 flex flex-col justify-between">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 bg-slate-800 rounded-2xl border border-slate-700 flex items-center justify-center flex-shrink-0">
            <Download className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="font-bold text-slate-200 text-lg">Quick Patch</div>
            <div className="text-xs text-slate-500 italic mt-1">v2.01 hotfix is live</div>
          </div>
        </div>
        <div className="flex items-center justify-between mt-8 md:mt-0 pt-4 border-t border-gaming-border">
          <span className="text-xs font-medium text-slate-500">1.2 GB required</span>
          <button className="text-xs text-gaming-primary font-bold hover:underline tracking-widest uppercase">Update Now</button>
        </div>
      </div>

      {GAMES.slice(0, 4).map((game, i) => (
        <div key={i} className="col-span-12 md:col-span-6 xl:col-span-3 row-span-3">
          <GameCard {...game} />
        </div>
      ))}
    </>
  );
}
