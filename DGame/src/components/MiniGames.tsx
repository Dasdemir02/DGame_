import { motion } from 'motion/react';
import { Gamepad2, Users, Star, Trophy, ChevronRight } from 'lucide-react';
import { useChat } from '../context/ChatContext';
import { languages } from '../lib/translations';

const MINI_GAMES = [
  { id: 'jackaroo', name: 'Jackaroo', icon: '🃏', color: 'from-purple-500 to-indigo-500' },
  { id: 'ludo', name: 'Ludo', icon: '🎲', color: 'from-red-500 to-orange-500' },
  { id: 'uno', name: 'Uno', icon: '🎴', color: 'from-green-500 to-teal-500' },
  { id: 'domino', name: 'Domino', icon: '🧱', color: 'from-blue-500 to-cyan-500' },
];

export default function MiniGames() {
  const { profile } = useChat();
  const lang = (profile?.language || 'TR') as keyof typeof languages;
  const t = languages[lang];

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-gaming-primary/10 text-gaming-primary rounded-full text-[10px] font-bold tracking-widest uppercase mb-4 border border-gaming-primary/20">
            <Gamepad2 className="w-3 h-3" />
            {t.MINI_GAMES}
          </div>
          <h1 className="font-display text-5xl md:text-7xl font-black tracking-tighter leading-none text-white">
            DGAME <span className="text-gaming-primary">ARCADE</span>
          </h1>
          <p className="text-slate-500 mt-4 max-w-md font-light leading-relaxed">
            Arkadaşlarınla gerçek zamanlı mini oyunlar oyna ve ödüller kazan.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {MINI_GAMES.map((game) => (
          <motion.div
            key={game.id}
            whileHover={{ y: -10, scale: 1.02 }}
            className="bento-card group h-64 relative flex flex-col p-8 cursor-pointer overflow-hidden border-white/5 hover:border-gaming-primary/50 transition-all duration-300"
          >
            <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${game.color} opacity-10 blur-3xl group-hover:opacity-30 transition-opacity`} />
            
            <div className="text-6xl mb-6 transform group-hover:scale-110 transition-transform duration-500">{game.icon}</div>
            
            <div className="mt-auto">
              <h3 className="font-display text-2xl font-black text-white tracking-tight leading-none mb-2">
                {game.name}
              </h3>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gaming-primary uppercase tracking-widest">
                  {t.SONRA_GELECEK}
                </span>
                <ChevronRight className="w-5 h-5 text-gaming-primary opacity-0 group-hover:opacity-100 transform translate-x-4 group-hover:translate-x-0 transition-all" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Placeholder for more games */}
      <div className="bento-card p-12 text-center border-dashed">
        <div className="w-16 h-16 mx-auto mb-6 bg-white/5 rounded-2xl flex items-center justify-center text-slate-700">
          <Star className="w-8 h-8" />
        </div>
        <h4 className="font-display font-black text-white mb-2 uppercase tracking-tighter">Daha Fazla Oyun Ekleniyor</h4>
        <p className="text-slate-500 text-sm font-light">Tavla, Okey ve Bilardo yakında burada olacak.</p>
      </div>
    </div>
  );
}
