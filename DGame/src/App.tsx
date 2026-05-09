/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import SohbetOdalari from './components/SohbetOdalari';
import MiniGames from './components/MiniGames';
import Discover from './components/Discover';
import UserSettings from './components/UserSettings';
import LandingPage from './components/LandingPage';
import SplashScreen from './components/SplashScreen';
import AdminLogs from './components/AdminLogs';
import PrivateChat from './components/PrivateChat';
import GlobalBroadcast from './components/GlobalBroadcast';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Bell, X, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useChat } from './context/ChatContext';
import { db } from './lib/firebase';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from './lib/firestoreErrorHandler';

export default function App() {
  const [activeTab, setActiveTab] = useState<'HOME' | 'SOHBET' | 'CHAT' | 'KESFET' | 'AYARLAR'>('SOHBET');
  const [showSystemMsg, setShowSystemMsg] = useState(false);
  const [lastSystemMsg, setLastSystemMsg] = useState<any>(null);
  const [showAdminLogs, setShowAdminLogs] = useState(false);
  const [showGlobalBroadcast, setShowGlobalBroadcast] = useState(false);
  const { user, loading } = useChat();

  useEffect(() => {
    if (user) {
      const q = query(
        collection(db, 'global_announcements'),
        orderBy('createdAt', 'desc'),
        limit(1)
      );

      const unsub = onSnapshot(q, (snap) => {
        if (!snap.empty) {
          const data = snap.docs[0].data();
          setLastSystemMsg(data);
          setShowSystemMsg(true);
          
          // Auto hide after 15 seconds
          const timer = setTimeout(() => setShowSystemMsg(false), 15000);
          return () => clearTimeout(timer);
        }
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, 'global_announcements');
      });
      return () => unsub();
    }
  }, [user]);

  if (loading) {
    return <SplashScreen />;
  }

  if (!user) {
    return <LandingPage />;
  }

  return (
    <div className="min-h-screen bg-gaming-dark select-none">
      <Navbar onTabChange={setActiveTab} activeTab={activeTab} />
      
      <main className="pt-24 pb-12 px-6 md:px-12 max-w-[1600px] mx-auto min-h-screen relative">
        <AnimatePresence mode="wait">
          {activeTab === 'HOME' && (
            <motion.div key="home" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
              <MiniGames />
            </motion.div>
          )}
          {activeTab === 'SOHBET' && (
            <motion.div key="sohbet" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
              <SohbetOdalari />
            </motion.div>
          )}
          {activeTab === 'KESFET' && (
            <motion.div key="kesfet" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
              <Discover />
            </motion.div>
          )}
          {activeTab === 'AYARLAR' && (
            <motion.div key="ayarlar" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
              <UserSettings onClose={() => setActiveTab('SOHBET')} />
            </motion.div>
          )}
          {activeTab === 'CHAT' && (
            <motion.div key="chat" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
              <PrivateChat />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Global System Message Popup */}
        <AnimatePresence>
          {showSystemMsg && (
            <motion.div 
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="fixed bottom-10 left-10 z-50 w-full max-w-sm bento-card bg-gaming-primary p-6 text-white shadow-2xl shadow-gaming-primary/40 border-none"
            >
              <button 
                onClick={() => setShowSystemMsg(false)}
                className="absolute top-4 right-4 p-1 hover:bg-white/10 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-lg bg-black/20 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-display font-black text-sm tracking-widest">SİSTEM DGAME</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-white fill-white/20" />
                </div>
              </div>
              <p 
                onDoubleClick={() => user?.email === 'idemiralp6@gmail.com' && setShowAdminLogs(true)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  if (user?.email === 'idemiralp6@gmail.com') setShowGlobalBroadcast(true);
                }}
                className="text-xs font-bold leading-relaxed mb-4"
              >
                {lastSystemMsg?.text || "DGAME v2.0'a hoş geldiniz! Yeni nesil mini oyunlar ve profesyonel sohbet odaları artık aktif. Keyifli oyunlar dileriz!"}
              </p>
              <div className="text-[10px] uppercase font-black tracking-widest text-white/50">
                {lastSystemMsg?.createdAt ? lastSystemMsg.createdAt.toDate().toLocaleDateString() : 'Az Önce'} • Global Duyuru
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {showAdminLogs && (
            <AdminLogs onClose={() => setShowAdminLogs(false)} />
          )}
        </AnimatePresence>
        <AnimatePresence>
          {showGlobalBroadcast && (
            <GlobalBroadcast onClose={() => setShowGlobalBroadcast(false)} />
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}


