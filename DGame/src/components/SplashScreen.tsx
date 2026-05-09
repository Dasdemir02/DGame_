import React from 'react';
import { motion } from 'motion/react';
import { Gamepad2 } from 'lucide-react';

export default function SplashScreen() {
  return (
    <div className="fixed inset-0 bg-gaming-dark flex flex-col items-center justify-center z-[9999]">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="flex flex-col items-center"
      >
        <div className="w-20 h-20 bg-gaming-primary rounded-3xl flex items-center justify-center shadow-[0_0_50px_rgba(0,255,135,0.3)] mb-8">
          <Gamepad2 className="text-black w-10 h-10" />
        </div>
        <div className="flex flex-col items-center">
          <h1 className="text-4xl font-display font-black tracking-tighter italic text-white mb-2">
            D<span className="text-gaming-primary">GAME</span>
          </h1>
          <div className="w-48 h-1 bg-white/10 rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-gaming-primary"
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ duration: 1.5, ease: "easeInOut" }}
            />
          </div>
          <p className="mt-4 text-[10px] text-slate-500 font-black uppercase tracking-[0.3em]">
            INITIALIZING CORE SYSTEMS...
          </p>
        </div>
      </motion.div>
    </div>
  );
}
