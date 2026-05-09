import { motion } from 'motion/react';
import { Star, TrendingUp, Users } from 'lucide-react';

interface GameCardProps {
  title: string;
  category: string;
  players: string;
  rating: string;
  image: string;
  isTrending?: boolean;
}

export default function GameCard({ title, category, players, rating, image, isTrending }: GameCardProps) {
  return (
    <motion.div 
      whileHover={{ y: -5 }}
      className="group bento-card relative h-full flex flex-col"
    >
      <div className="aspect-video relative overflow-hidden">
        {image ? (
          <img 
            src={image} 
            alt={title} 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-full h-full bg-slate-800" />
        )}
        {isTrending && (
          <div className="absolute top-4 left-4 bg-gaming-accent text-white px-2 py-1 rounded text-[10px] font-bold shadow-lg">
            TRENDING
          </div>
        )}
      </div>
      
      <div className="p-6 flex-grow flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold text-gaming-primary uppercase tracking-widest">{category}</span>
            <div className="flex items-center gap-1 text-yellow-500">
              <Star className="w-3 h-3 fill-current" />
              <span className="text-xs font-bold">{rating}</span>
            </div>
          </div>
          <h3 className="font-display text-xl font-bold mb-4 tracking-tight group-hover:text-gaming-primary transition-colors">{title}</h3>
        </div>

        <div className="flex items-center justify-between mt-auto pt-4 border-t border-gaming-border">
          <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
            <Users className="w-3 h-3" />
            <span>{players} playing</span>
          </div>
          <button className="text-[10px] font-bold text-gaming-primary uppercase tracking-widest hover:underline">
            Play Now
          </button>
        </div>
      </div>
    </motion.div>
  );
}
