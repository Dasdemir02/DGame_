import React from 'react';
import { motion } from 'motion/react';
import { 
  Gamepad2, Users, Trophy, MessageCircle, Star, 
  ChevronRight, Mic, Shield, Sparkles, Zap
} from 'lucide-react';
import { useChat } from '../context/ChatContext';

export default function LandingPage() {
  const { login } = useChat();

  return (
    <div className="min-h-screen bg-gaming-dark text-white overflow-hidden selection:bg-gaming-primary selection:text-black">
      {/* Animated Background Elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-gaming-primary/10 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-gaming-accent/10 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '2s' }} />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-blue-500/5 blur-[100px] rounded-full animate-pulse" style={{ animationDelay: '4s' }} />
      </div>

      <nav className="relative z-10 container mx-auto px-6 py-8 flex items-center justify-between">
        <div className="flex items-center gap-2 group cursor-pointer">
          <div className="w-10 h-10 bg-gaming-primary rounded-xl flex items-center justify-center rotate-3 group-hover:rotate-12 transition-transform shadow-[0_0_20px_rgba(0,255,135,0.3)]">
            <Gamepad2 className="text-black w-6 h-6" />
          </div>
          <span className="text-2xl font-display font-black tracking-tighter italic">
            D<span className="text-gaming-primary">GAME</span>
          </span>
        </div>
        
        <button 
          onClick={login}
          className="px-6 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full font-bold text-sm transition-all hover:scale-105 active:scale-95"
        >
          Sign In
        </button>
      </nav>

      <main className="relative z-10 container mx-auto px-6 pt-20 pb-32">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gaming-primary/10 border border-gaming-primary/20 text-gaming-primary text-xs font-bold mb-6 tracking-wider animate-bounce">
              <Sparkles className="w-3 h-3" />
              THE NEXT GEN GAMING HUB
            </div>
            
            <h1 className="text-6xl lg:text-8xl font-black font-display leading-[0.9] mb-8 italic uppercase">
              Play <br />
              <span className="text-gaming-primary text-glow-primary">Stream</span> <br />
              <span className="text-white">Connect.</span>
            </h1>
            
            <p className="text-xl text-slate-400 mb-10 max-w-lg leading-relaxed font-sans">
              Experience zero-latency voice rooms, direct web games, 
              and a thriving community of elite players.
            </p>

            <div className="flex flex-wrap gap-4">
              <button 
                onClick={login}
                className="group relative px-8 py-4 bg-gaming-primary text-black rounded-2xl font-black text-lg overflow-hidden transition-all hover:scale-105 active:scale-95 shadow-[0_0_30px_rgba(0,255,135,0.4)]"
              >
                <div className="relative z-10 flex items-center gap-2">
                  JOIN WITH GOOGLE
                  <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </div>
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
              </button>
              
              <div className="flex items-center gap-4 px-6 border-l border-white/10">
                <div className="flex -space-x-3">
                  {[1,2,3,4].map(i => (
                    <div key={i} className="w-10 h-10 rounded-full border-2 border-gaming-dark overflow-hidden">
                      <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${i + 10}`} alt="User" />
                    </div>
                  ))}
                </div>
                <div>
                  <div className="text-sm font-bold">500+ Online</div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-widest font-black">Active Rooms</div>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="relative"
          >
            {/* Main Image/UI Mockup */}
            <div className="relative z-10 rounded-3xl border-2 border-white/10 bg-slate-900/50 backdrop-blur-2xl p-4 shadow-2xl overflow-hidden group">
              <img 
                src="https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=2000" 
                alt="Gaming Interface" 
                className="rounded-2xl w-full h-auto object-cover opacity-80 group-hover:scale-105 transition-transform duration-700"
              />
              
              {/* Floating Widgets */}
              <motion.div 
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-10 -left-8 bg-gaming-dark/90 border border-gaming-primary/30 p-4 rounded-2xl shadow-xl backdrop-blur-md"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gaming-primary/20 flex items-center justify-center">
                    <Mic className="w-5 h-5 text-gaming-primary" />
                  </div>
                  <div>
                    <div className="text-xs font-black text-gaming-primary">AGORA VOICE</div>
                    <div className="text-[10px] text-white/60">Ultra Low Latency</div>
                  </div>
                </div>
              </motion.div>

              <motion.div 
                animate={{ y: [0, 10, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                className="absolute bottom-10 -right-8 bg-gaming-dark/90 border border-gaming-accent/30 p-4 rounded-2xl shadow-xl backdrop-blur-md"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gaming-accent/20 flex items-center justify-center">
                    <Zap className="w-5 h-5 text-gaming-accent" />
                  </div>
                  <div>
                    <div className="text-xs font-black text-gaming-accent">+250 XP</div>
                    <div className="text-[10px] text-white/60">Level Up Progress</div>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Decorative Rings */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] border border-white/5 rounded-full pointer-events-none" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[140%] h-[140%] border border-white/5 rounded-full pointer-events-none" />
          </motion.div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mt-40">
          <FeatureCard 
            icon={<Shield className="w-6 h-6 text-gaming-primary" />}
            title="Safe Community"
            description="Verified players and robust moderation systems ensure a toxic-free gaming environment."
          />
          <FeatureCard 
            icon={<Trophy className="w-6 h-6 text-yellow-500" />}
            title="Tournaments"
            description="Compete in daily tournaments and win real coins and exclusive VIP rewards."
          />
          <FeatureCard 
            icon={<Users className="w-6 h-6 text-blue-500" />}
            title="Voice Connect"
            description="Integrated Agora Voice technology for crystal clear, low-latency communication."
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 py-12">
        <div className="container mx-auto px-6 flex flex-col md:row items-center justify-between gap-8">
          <div className="flex items-center gap-2">
            <Gamepad2 className="text-gaming-primary w-6 h-6" />
            <span className="font-display font-black tracking-tighter italic">D<span className="text-gaming-primary">GAME</span></span>
          </div>
          <div className="flex gap-8 text-sm text-slate-500 font-bold uppercase tracking-widest">
            <a href="#" className="hover:text-white transition-colors">Discord</a>
            <a href="#" className="hover:text-white transition-colors">Twitter</a>
            <a href="#" className="hover:text-white transition-colors">Support</a>
          </div>
          <div className="text-[10px] text-slate-600 font-black uppercase tracking-[0.2em]">
            © 2026 DGAME ENTERTAINMENT. ALL RIGHTS RESERVED.
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="p-8 rounded-3xl bg-white/5 border border-white/10 hover:border-gaming-primary/30 transition-all group overflow-hidden relative">
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
        {icon}
      </div>
      <div className="relative z-10">
        <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
          {icon}
        </div>
        <h3 className="text-xl font-display font-black italic uppercase mb-4">{title}</h3>
        <p className="text-slate-400 leading-relaxed text-sm">{description}</p>
      </div>
    </div>
  );
}
