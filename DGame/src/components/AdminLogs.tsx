import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, Shield, Clock, Hash, MessageCircle } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { useChat } from '../context/ChatContext';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrorHandler';

interface AdminLogsProps {
  onClose: () => void;
}

export default function AdminLogs({ onClose }: AdminLogsProps) {
  const { user } = useChat();
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    if (user?.email !== 'idemiralp6@gmail.com') return;

    const q = query(
      collection(db, 'message_archives'),
      orderBy('archivedAt', 'desc'),
      limit(200)
    );

    const unsubscribe = onSnapshot(q, (snap) => {
      const docs: any[] = [];
      snap.forEach(doc => docs.push({ id: doc.id, ...doc.data() }));
      setLogs(docs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'message_archives');
    });

    return () => unsubscribe();
  }, [user]);

  if (user?.email !== 'idemiralp6@gmail.com') return null;

  return (
    <motion.div 
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      className="fixed inset-0 z-[200] bg-gaming-dark flex flex-col"
    >
      <header className="p-6 border-b border-white/5 flex items-center justify-between bg-black/40 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
            <Shield className="w-6 h-6 text-cyan-500" />
          </div>
          <div>
            <h2 className="text-white font-display font-black uppercase tracking-tight text-xl">Admin Arşiv</h2>
            <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest">Tüm Mesajlaşma Kayıtları (Gizli)</p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/40">
          <X className="w-6 h-6" />
        </button>
      </header>

      <div className="flex-grow overflow-y-auto p-4 space-y-3">
        {logs.map((log) => (
          <div key={log.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 hover:bg-white/[0.08] transition-colors">
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <img src={log.senderPhoto} alt="" className="w-6 h-6 rounded-lg object-cover" />
                <span className="text-xs font-black text-white">{log.senderName}</span>
                <span className="text-[9px] font-bold text-white/20 uppercase">ID: {log.senderId.slice(0, 4)}</span>
              </div>
              <div className="flex items-center gap-2 text-[8px] font-bold text-white/30 uppercase">
                <Clock className="w-3 h-3" />
                {log.archivedAt?.toDate().toLocaleTimeString()}
              </div>
            </div>
            
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[9px] font-black text-cyan-500 bg-cyan-500/10 px-2 py-0.5 rounded uppercase">
                <Hash className="inline w-2 h-2 mr-1" /> {log.roomName || 'Bilinmeyen Oda'}
              </span>
              {log.type === 'gift' && (
                <span className="text-[9px] font-black text-yellow-500 bg-yellow-500/10 px-2 py-0.5 rounded uppercase">
                  Hediye
                </span>
              )}
            </div>

            <p className={`text-sm ${log.type === 'gift' ? 'text-yellow-500 font-bold' : 'text-white/80'}`}>
              {log.text}
            </p>
          </div>
        ))}

        {logs.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-white/20">
            <MessageCircle className="w-16 h-16 mb-4 opacity-10" />
            <p className="font-bold uppercase tracking-widest text-xs">Henüz Kayıt Yok</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
