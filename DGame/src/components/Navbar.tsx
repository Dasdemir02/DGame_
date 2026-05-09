import { motion } from 'motion/react';
import { Gamepad2, Search, Bell, User, LogIn, Coins, Settings } from 'lucide-react';
import { useChat } from '../context/ChatContext';
import UserSettings from './UserSettings';
import { useState } from 'react';

interface NavbarProps {
  activeTab: string;
  onTabChange: (tab: any) => void;
}

export default function Navbar({ activeTab, onTabChange }: NavbarProps) {
  const { user, login, logout, profile } = useChat();
  const [showProfileSettings, setShowProfileSettings] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-gaming-dark/80 backdrop-blur-md h-20 px-6 md:px-12 flex items-center justify-between border-b border-gaming-border">
      <div className="flex items-center gap-8">
        {user ? (
          <div 
            onClick={() => setShowProfileSettings(true)}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className={`w-12 h-12 rounded-xl p-0.5 transition-all duration-300 ${profile?.role === 'OWNER' ? 'bg-gradient-to-tr from-yellow-400 via-yellow-600 to-yellow-400 rotate-45 group-hover:rotate-[225deg]' : 'bg-gaming-primary'}`}>
              <div className={`w-full h-full rounded-lg overflow-hidden border-2 border-gaming-dark ${profile?.role === 'OWNER' ? '-rotate-45 group-hover:-rotate-[225deg] transition-all duration-300' : ''}`}>
                {profile?.photoURL ? (
                  <img src={profile.photoURL} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-full h-full bg-slate-800" />
                )}
              </div>
            </div>
            <div className="hidden lg:block">
              <div className={`text-xs font-black uppercase tracking-widest ${profile?.role === 'OWNER' ? 'text-yellow-500' : 'text-white'}`}>{profile?.displayName}</div>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">LVL {Math.floor((profile?.xp || 0) / 100) + 1}</div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => onTabChange('HOME')}>
            <div className="w-10 h-10 bg-gaming-primary rounded-xl flex items-center justify-center shadow-lg shadow-gaming-primary/20">
              <Gamepad2 className="text-white w-6 h-6" />
            </div>
            <span className="font-display text-2xl font-black tracking-tighter text-gaming-primary neon-text uppercase">DGAME.</span>
          </div>
        )}
        
        <div className="hidden md:flex items-center gap-8 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
          {[
            { id: 'HOME', label: 'Ana Sayfa' },
            { id: 'SOHBET', label: 'Sohbet Odaları' },
            { id: 'CHAT', label: 'Chat' },
            { id: 'KESFET', label: 'Keşfet' },
            { id: 'AYARLAR', label: 'Ayarlar' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`hover:text-white transition-all relative py-2 ${activeTab === tab.id ? 'text-gaming-primary' : ''}`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <motion.div layoutId="nav-glow" className="absolute -bottom-1 left-0 right-0 h-[2px] bg-gaming-primary shadow-[0_0_10px_rgba(99,102,241,0.8)]" />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-6">
        {user && (
          <div className="hidden sm:flex bg-gaming-primary/10 border border-gaming-primary/20 h-10 px-4 rounded-full items-center gap-2">
            <Coins className="w-4 h-4 text-yellow-500" />
            <span className="text-[10px] font-black text-gaming-primary tracking-widest">{profile?.coins?.toLocaleString() || 0}</span>
          </div>
        )}

        {user ? (
          <div className="flex items-center gap-4">
            <button className="p-2 hover:bg-white/10 rounded-full transition-colors relative">
              <Bell className="w-5 h-5 text-slate-400" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-gaming-accent rounded-full border-2 border-gaming-dark"></span>
            </button>
            <button 
              onClick={() => onTabChange('AYARLAR')}
              className="p-2 hover:bg-white/10 rounded-full transition-colors"
            >
              <Settings className="w-5 h-5 text-slate-400" />
            </button>
          </div>
        ) : (
          <button 
            onClick={login}
            className="flex items-center gap-2 h-10 px-6 bg-gaming-primary text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-lg shadow-gaming-primary/20"
          >
            <LogIn className="w-4 h-4" />
            Giriş Yap
          </button>
        )}
      </div>

      {showProfileSettings && <UserSettings onClose={() => setShowProfileSettings(false)} />}
    </nav>
  );
}

