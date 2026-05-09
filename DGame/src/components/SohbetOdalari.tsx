import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, Users, Trophy, Star, ChevronRight, Search, 
  Gamepad2, Crown, MessageCircle, Lock, Mic, X, CheckCircle2
} from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, onSnapshot, query, addDoc, doc, updateDoc, increment, serverTimestamp } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrorHandler';
import { useChat } from '../context/ChatContext';
import { Room } from '../types/chat';
import ChatRoom from './ChatRoom';

export default function SohbetOdalari() {
  const { user, profile, login } = useChat();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [roomName, setRoomName] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'rooms'));
    const unsub = onSnapshot(q, (snap) => {
      const roomList: Room[] = [];
      snap.forEach(doc => roomList.push({ id: doc.id, ...doc.data() } as Room));
      setRooms(roomList);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'rooms');
    });
    return () => unsub();
  }, []);

  const handleCreateRoom = async () => {
    if (!user || !profile) return;
    if (profile.roomCount >= (profile.role === 'OWNER' ? 100 : 5)) {
      alert(`Her kullanıcının en fazla ${profile.role === 'OWNER' ? 100 : 5} oda kurma hakkı vardır.`);
      return;
    }
    if (!roomName.trim()) return;

    try {
      const seats = Array.from({ length: 10 }, (_, i) => ({
        uid: i === 0 ? user.uid : null,
        displayName: i === 0 ? profile.displayName : null,
        photoURL: i === 0 ? profile.photoURL : null,
        slotIndex: i,
        isMutedByAdmin: false
      }));

      const newRoom = {
        name: roomName,
        creatorId: user.uid,
        creatorName: profile.displayName,
        creatorPhoto: profile.photoURL,
        creatorRole: profile.role,
        creatorVip: profile.vipLevel,
        admins: [],
        followers: [],
        backgroundUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=2070&auto=format&fit=crop',
        coverUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2070&auto=format&fit=crop',
        xp: user.email === 'idemiralp6@gmail.com' ? 1000 : 0,
        seats,
        createdAt: serverTimestamp()
      };

      await addDoc(collection(db, 'rooms'), newRoom);
      await updateDoc(doc(db, 'users', user.uid), {
        roomCount: increment(1)
      });

      setRoomName('');
      setShowCreateModal(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'rooms/create');
    }
  };

  return (
    <div className="space-y-12">
      {/* Header & Stats */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-gaming-primary/10 text-gaming-primary rounded-full text-[10px] font-bold tracking-widest uppercase mb-4 border border-gaming-primary/20">
            <MessageCircle className="w-3 h-3" />
            Canlı Sohbet Odaları
          </div>
          <h1 className="font-display text-5xl md:text-7xl font-black tracking-tighter leading-none text-white">
            DGAME <span className="text-gaming-primary">LOUNGE</span>
          </h1>
          <p className="text-slate-500 mt-4 max-w-md font-light leading-relaxed">
            Sesli ve yazılı sohbet edin, yeni arkadaşlar edinin ve DGAME ekosisteminde yerinizi alın.
          </p>
        </div>

        <div className="flex gap-4">
          <button 
            onClick={() => user ? setShowCreateModal(true) : login()}
            className="h-16 px-8 gaming-gradient text-black rounded-2xl flex items-center gap-3 font-display font-black tracking-widest hover:scale-105 active:scale-95 transition-all shadow-xl shadow-gaming-primary/20"
          >
            <Plus className="w-5 h-5 stroke-[3]" />
            ODA KUR
          </button>
        </div>
      </div>

      {/* Hero Stats Card */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bento-card p-8 bg-gradient-to-br from-indigo-950/30 to-transparent flex flex-col justify-between h-48">
          <div className="w-10 h-10 rounded-xl bg-gaming-primary/20 border border-gaming-primary/40 flex items-center justify-center text-gaming-primary">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Online Oyuncu</div>
            <div className="text-3xl font-display font-black text-white">2,401</div>
          </div>
        </div>
        <div className="bento-card p-8 bg-gradient-to-br from-yellow-500/10 to-transparent flex flex-col justify-between h-48">
          <div className="w-10 h-10 rounded-xl bg-yellow-500/20 border border-yellow-500/40 flex items-center justify-center text-yellow-500">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Haftalık XP Havuzu</div>
            <div className="text-3xl font-display font-black text-white">1.2M</div>
          </div>
        </div>
        <div className="col-span-1 md:col-span-2 bento-card p-8 flex items-center justify-between overflow-hidden relative group">
          <div className="absolute -right-10 -bottom-10 opacity-10 group-hover:scale-110 transition-transform duration-700">
            <Crown className="w-48 h-48 text-gaming-primary" />
          </div>
          <div className="relative z-10">
            <h3 className="font-display font-black text-2xl text-white mb-2 tracking-tight">KENDİ ODANI YÖNET</h3>
            <p className="text-slate-500 text-sm max-w-sm font-light">Odanda adminler ata, katılımcıları yönet ve XP kazanarak zirveye yerleş.</p>
          </div>
          <ChevronRight className="w-8 h-8 text-gaming-primary" />
        </div>
      </div>

      {/* Room Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <AnimatePresence>
          {rooms.map((room) => (
            <motion.div
              key={room.id}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              whileHover={{ y: -8 }}
              className="group bento-card h-80 relative flex flex-col cursor-pointer"
              onClick={() => setSelectedRoomId(room.id)}
            >
              <div className="h-2/3 relative overflow-hidden">
                <img 
                  src={room.coverUrl} 
                  alt={room.name} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" 
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-gaming-dark via-transparent to-transparent opacity-60" />
                <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                  <span className="px-2 py-1 bg-black/60 backdrop-blur-md rounded border border-white/10 text-[9px] font-bold text-white flex items-center gap-1">
                    <Users className="w-3 h-3" /> {room.seats.filter(s => s.uid).length}/10
                  </span>
                  <span className="px-2 py-1 bg-gaming-primary text-black rounded text-[9px] font-black flex items-center gap-1 shadow-lg shadow-gaming-primary/20">
                    <Mic className="w-3 h-3" /> LIVE VOICE
                  </span>
                  <span className={`px-2 py-1 rounded text-[9px] font-black flex items-center gap-1 shadow-lg
                    ${(room.creatorRole === 'OWNER' || (room.creatorVip && room.creatorVip >= 10)) 
                      ? 'gold-gradient text-black animate-pulse shadow-yellow-500/30' 
                      : 'bg-yellow-500 text-black shadow-yellow-500/10'}
                  `}>
                    <Star className="w-3 h-3 fill-current" /> LVL {Math.floor(room.xp / 100) + 1}
                  </span>
                  {(room.creatorRole === 'OWNER' || (room.creatorVip && room.creatorVip >= 10)) && (
                    <span className="px-2 py-1 gold-gradient text-black rounded text-[9px] font-black flex items-center gap-1 shadow-lg shadow-yellow-500/30">
                      <Crown className="w-3 h-3" /> PREMIUM
                    </span>
                  )}
                </div>
              </div>
              <div className="p-6 bg-gaming-card/50 backdrop-blur-lg flex-grow flex items-center justify-between border-t border-white/5">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gaming-primary/20 border border-gaming-primary/40 flex items-center justify-center p-1 overflow-hidden">
                    {room.creatorPhoto ? (
                      <img src={room.creatorPhoto} alt="" className="w-full h-full object-cover rounded-lg" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-full h-full rounded-lg bg-slate-800" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-display font-black text-xl text-white tracking-tight leading-none mb-1 group-hover:text-gaming-primary transition-colors">
                      {room.name}
                    </h4>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                      <Crown className="w-3 h-3 text-yellow-500" /> {room.creatorName}
                      {room.creatorRole === 'OWNER' && <CheckCircle2 className="w-2.5 h-2.5 text-cyan-400" />}
                    </span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center group-hover:border-gaming-primary transition-colors group-hover:bg-gaming-primary group-hover:text-black">
                  <ChevronRight className="w-5 h-5" />
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Empty State */}
      {rooms.length === 0 && (
        <div className="py-24 text-center bento-card bg-gaming-card/30 border-dashed">
          <div className="w-20 h-20 mx-auto mb-6 bg-white/5 rounded-3xl flex items-center justify-center text-slate-700">
            <Lock className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-display font-black text-white mb-2">HENÜZ ODA YOK</h3>
          <p className="text-slate-500 font-light">İlk odayı sen kur ve eğlenceyi başlat!</p>
        </div>
      )}

      {/* Modals */}
      <AnimatePresence>
        {selectedRoomId && (
          <ChatRoom roomId={selectedRoomId} onClose={() => setSelectedRoomId(null)} />
        )}

        {showCreateModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md bento-card bg-gaming-card p-10 relative overflow-hidden"
            >
              <div className="absolute -top-10 -right-10 w-40 h-40 gaming-gradient opacity-10 blur-3xl" />
              
              <div className="flex justify-between items-center mb-10 relative z-10">
                <h2 className="font-display font-black text-3xl tracking-tight text-white uppercase">ODA OLUŞTUR</h2>
                <button onClick={() => setShowCreateModal(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/50 hover:text-white">
                  <X className="w-8 h-8" />
                </button>
              </div>

              <div className="space-y-8 relative z-10">
                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-3">Oda İsmi</label>
                  <input 
                    type="text" 
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="Eğlence Odası..."
                    className="w-full h-16 bg-white/5 border border-white/10 rounded-2xl px-6 font-display font-bold text-white outline-none focus:border-gaming-primary transition-colors"
                  />
                </div>

                <div className="flex items-center gap-4 p-4 rounded-2xl bg-gaming-primary/5 border border-gaming-primary/10">
                  <div className="w-10 h-10 rounded-xl bg-gaming-primary/20 flex items-center justify-center text-gaming-primary">
                    <Star className="w-5 h-5" />
                  </div>
                  <p className="text-[10px] text-slate-400 font-medium leading-relaxed">
                    Unutma! Her oyuncunun sadece <span className="text-gaming-primary">1 oda</span> açma hakkı vardır. Odanı silsen bile yeni oda için beklemen gerekebilir.
                  </p>
                </div>

                <button 
                  onClick={handleCreateRoom}
                  className="w-full h-16 gaming-gradient text-black rounded-2xl font-display font-black tracking-widest hover:scale-105 active:scale-95 transition-all shadow-xl shadow-gaming-primary/10"
                >
                  ODAYI KUR VE BAŞLAT
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return null; // Removing the separate X function if it clashes with lucide-react
}
