import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, ShieldCheck, Send, Bell } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useChat } from '../context/ChatContext';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrorHandler';

export default function GlobalBroadcast({ onClose }: { onClose: () => void }) {
  const { user } = useChat();
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  if (user?.email !== 'idemiralp6@gmail.com') return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || loading) return;

    setLoading(true);
    try {
      await addDoc(collection(db, 'global_announcements'), {
        text,
        senderId: user.uid,
        createdAt: serverTimestamp()
      });
      setText('');
      onClose();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'global_announcements');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-lg bg-gaming-card border border-white/10 rounded-3xl p-8 overflow-hidden shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gaming-primary/10 border border-gaming-primary/20 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-gaming-primary" />
            </div>
            <div>
              <h2 className="text-white font-display font-black uppercase tracking-tight text-xl">SİSTEM DGAME</h2>
              <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest leading-relaxed">Global Duyuru Gönder</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/40">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSend} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-white/30 uppercase tracking-widest pl-1 text-center block">DUYURU MESAJI</label>
            <textarea 
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Tüm kullanıcılara gidecek mesajı buraya yazın..."
              className="w-full h-40 bg-white/5 border border-white/10 rounded-2xl p-6 text-white text-sm font-medium outline-none focus:border-gaming-primary transition-all resize-none"
              autoFocus
            />
          </div>

          <button 
            type="submit"
            disabled={loading}
            className="w-full gaming-gradient py-4 rounded-2xl flex items-center justify-center gap-3 text-black font-black uppercase text-xs tracking-widest hover:scale-[1.02] active:scale-0.98 transition-all shadow-lg shadow-gaming-primary/20 disabled:opacity-50"
          >
            <Send className="w-5 h-5 fill-current" />
            {loading ? 'GÖNDERİLİYOR...' : 'GLOBAL BROADCAST GÖNDER'}
          </button>

          <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-2xl flex items-start gap-3">
            <Bell className="w-4 h-4 text-yellow-500 mt-0.5" />
            <p className="text-[10px] font-bold text-yellow-500/70 leading-relaxed uppercase tracking-widest">
              DİKKAT: Bu mesaj anlık olarak tüm kullanıcıların ekranında belirecektir. Lütfen dikkatli kullanın.
            </p>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
