import { motion } from 'motion/react';
import { Play, Info, Trophy, Gamepad2 } from 'lucide-react';

export default function Hero() {
  return (
    <div className="relative h-full w-full bento-card bg-gradient-to-br from-indigo-950/50 to-slate-900 p-8 md:p-12 flex flex-col justify-end min-h-[500px]">
      <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
        <Gamepad2 className="w-64 h-64 text-gaming-primary" />
      </div>
      
      <div className="relative z-10 max-w-2xl">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-block bg-gaming-primary px-3 py-1 rounded text-[10px] font-bold uppercase tracking-widest mb-6"
        >
          Hot Highlight
        </motion.div>

        <motion.h1 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="font-display text-4xl md:text-6xl font-black mb-6 leading-none tracking-tighter"
        >
          NEON SYNDICATE:<br />
          <span className="text-gaming-primary">EDGE RUNNER</span>
        </motion.h1>

        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-slate-400 text-lg mb-8 leading-relaxed font-light"
        >
          Explore the sprawling megacity of Sector-4 in this high-octane open world RPG. Version 2.0 update now live with new districts and weapons.
        </motion.p>

        <div className="flex flex-wrap gap-4">
          <button className="h-14 px-8 bg-gaming-primary hover:bg-indigo-400 text-white rounded-xl font-bold transition-all shadow-lg shadow-gaming-primary/20 hover:scale-105 active:scale-95">
            Play Now
          </button>
          <button className="h-14 px-8 bg-slate-800/50 border border-slate-700 rounded-xl font-bold hover:bg-slate-800 transition-all">
            Details
          </button>
        </div>
      </div>

      <div className="absolute top-8 right-8 flex gap-2">
        {[1, 2, 3].map(i => (
          <div key={i} className={`w-2 h-2 rounded-full ${i === 1 ? 'bg-gaming-primary' : 'bg-slate-700'}`} />
        ))}
      </div>
    </div>
  );
}
