import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Send, Clock, User, MessageCircle, ChevronLeft, ShieldCheck, CheckCircle2, Image as ImageIcon } from 'lucide-react';
import { db } from '../lib/firebase';
import { 
  collection, query, where, orderBy, onSnapshot, 
  addDoc, updateDoc, serverTimestamp, doc, getDocs, limit 
} from 'firebase/firestore';
import { useChat } from '../context/ChatContext';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrorHandler';

const SYSTEM_CHAT_ID = 'SYSTEM_DGAME_GLOBAL';

export default function PrivateChat() {
  const { user, profile } = useChat();
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedChat, setSelectedChat] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);

  // Sync participant info in conversations if profile changes
  useEffect(() => {
    if (!user || !profile || conversations.length === 0) return;

    conversations.forEach(async (conv) => {
      // Don't sync system chat
      if (conv.id === SYSTEM_CHAT_ID) return;

      const myParticipant = conv.participants?.find((p: any) => p.uid === user.uid);
      if (myParticipant && (myParticipant.name !== profile.displayName || myParticipant.photoURL !== profile.photoURL)) {
        const updatedParticipants = conv.participants.map((p: any) => {
          if (p.uid === user.uid) {
            return { ...p, name: profile.displayName, photoURL: profile.photoURL };
          }
          return p;
        });
        
        try {
          await updateDoc(doc(db, 'conversations', conv.id), {
            participants: updatedParticipants
          });
        } catch (err) {
          console.error("Sync conversation participant error", err);
        }
      }
    });
  }, [profile?.displayName, profile?.photoURL, user?.uid, conversations.length]);

  // Load all conversations for the user
  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'conversations'),
      where('participantIds', 'array-contains', user.uid),
      orderBy('lastMessageAt', 'desc')
    );

    const unsub = onSnapshot(q, async (snap) => {
      const convs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Always add System Chat to the top
      const systemChatPlaceholder = {
        id: SYSTEM_CHAT_ID,
        participants: [
          { uid: 'admin', name: 'SİSTEM DGAME', photoURL: '' }
        ],
        lastMessage: 'Yönetici duyuruları ve sistem güncellemeleri.',
        lastMessageAt: serverTimestamp(),
        isSystem: true
      };

      setConversations([systemChatPlaceholder, ...convs]);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'conversations');
    });

    return () => unsub();
  }, [user]);

  // Load messages for selected chat
  useEffect(() => {
    if (!selectedChat) {
      setMessages([]);
      return;
    }

    const colPath = selectedChat.id === SYSTEM_CHAT_ID ? 'system_chat' : `conversations/${selectedChat.id}/messages`;
    const q = query(
      collection(db, colPath),
      orderBy('createdAt', 'asc'),
      limit(100)
    );

    const unsub = onSnapshot(q, (snap) => {
      const msgs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(msgs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, colPath);
    });

    return () => unsub();
  }, [selectedChat]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || !user || !selectedChat) return;

    const text = inputText;
    setInputText('');

    try {
      if (selectedChat.id === SYSTEM_CHAT_ID) {
        if (user.email !== 'idemiralp6@gmail.com') return;
        await addDoc(collection(db, 'system_chat'), {
          senderId: user.uid,
          senderName: profile?.displayName || 'Yönetici',
          text,
          createdAt: serverTimestamp()
        });
      } else {
        // Add message to conversation
        await addDoc(collection(db, 'conversations', selectedChat.id, 'messages'), {
          senderId: user.uid,
          text,
          createdAt: serverTimestamp()
        });

        // Update conversation last message
        await updateDoc(doc(db, 'conversations', selectedChat.id), {
          lastMessage: text,
          lastMessageAt: serverTimestamp(),
          lastMessageSenderId: user.uid
        });
      }

    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `chat/${selectedChat.id}`);
    }
  };

  const getOtherParticipant = (conv: any) => {
    if (conv.id === SYSTEM_CHAT_ID) {
      return { name: 'SİSTEM DGAME', photoURL: 'X', isSystem: true };
    }
    return conv.participants?.find((p: any) => p.uid !== user?.uid) || { name: 'Kullanıcı', photoURL: '' };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[600px]">
        <div className="w-12 h-12 border-4 border-gaming-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex h-[700px] bg-gaming-card border border-white/5 rounded-3xl overflow-hidden shadow-2xl">
      {/* Sidebar - Conversations List */}
      <div className={`w-full md:w-80 border-r border-white/5 flex flex-col ${selectedChat ? 'hidden md:flex' : 'flex'}`}>
        <div className="p-6 border-b border-white/5">
          <h2 className="text-white font-display font-black uppercase tracking-tight text-xl mb-4">Mesajlar</h2>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
            <input 
              type="text" 
              placeholder="Sohbet ara..." 
              className="w-full h-12 bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 text-xs font-bold text-white outline-none focus:border-gaming-primary transition-all"
            />
          </div>
        </div>

        <div className="flex-grow overflow-y-auto">
          {conversations.map(conv => {
            const other = getOtherParticipant(conv);
            const isSystem = conv.id === SYSTEM_CHAT_ID;
            return (
              <button 
                key={conv.id}
                onClick={() => setSelectedChat(conv)}
                className={`w-full p-6 flex items-center gap-4 hover:bg-white/5 transition-all text-left border-b border-white/[0.02]
                  ${selectedChat?.id === conv.id ? 'bg-gaming-primary/10 border-l-4 border-l-gaming-primary' : ''}
                  ${isSystem ? 'bg-gaming-primary/5' : ''}
                `}
              >
                {isSystem ? (
                  <div className="w-12 h-12 rounded-2xl bg-gaming-primary flex items-center justify-center text-black">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                ) : (
                  <img src={other.photoURL || 'https://via.placeholder.com/150'} alt="" className="w-12 h-12 rounded-2xl object-cover" referrerPolicy="no-referrer" />
                )}
                <div className="flex-grow overflow-hidden">
                  <div className="flex justify-between items-center mb-1">
                    <div className="flex items-center gap-1">
                      <span className="text-white font-bold text-sm truncate">{other.name}</span>
                      {isSystem && <CheckCircle2 className="w-3.5 h-3.5 text-gaming-primary" />}
                    </div>
                    {!isSystem && conv.lastMessageAt && (
                      <span className="text-[10px] font-black text-white/20 uppercase">
                        {conv.lastMessageAt instanceof Date ? conv.lastMessageAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (conv.lastMessageAt?.toDate?.() ? conv.lastMessageAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '')}
                      </span>
                    )}
                  </div>
                  <p className={`text-xs truncate ${isSystem ? 'text-gaming-primary' : 'text-white/40'}`}>{conv.lastMessage}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className={`flex-grow flex flex-col bg-black/20 ${!selectedChat ? 'hidden md:flex items-center justify-center' : 'flex'}`}>
        {!selectedChat ? (
          <div className="text-center">
            <div className="w-20 h-20 bg-gaming-primary/20 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <MessageCircle className="w-10 h-10 text-gaming-primary" />
            </div>
            <h3 className="text-white font-display font-black text-xl uppercase tracking-tight">Sohbet Seçin</h3>
            <p className="text-white/40 text-xs mt-2 uppercase tracking-widest font-bold">Mesajlaşmaya başlamak için bir sohbet seçin.</p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="p-6 border-b border-white/5 flex items-center justify-between bg-black/40 backdrop-blur-xl">
              <div className="flex items-center gap-4">
                <button onClick={() => setSelectedChat(null)} className="md:hidden p-2 text-white/40 hover:text-white">
                  <ChevronLeft className="w-6 h-6" />
                </button>
                {selectedChat.id === SYSTEM_CHAT_ID ? (
                  <div className="w-10 h-10 rounded-xl bg-gaming-primary flex items-center justify-center text-black">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                ) : (
                  <img 
                    src={getOtherParticipant(selectedChat).photoURL || 'https://via.placeholder.com/150'} 
                    alt="" 
                    className="w-10 h-10 rounded-xl object-cover" 
                    referrerPolicy="no-referrer"
                  />
                )}
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-white font-bold text-sm">{getOtherParticipant(selectedChat).name}</h4>
                    {selectedChat.id === SYSTEM_CHAT_ID && <CheckCircle2 className="w-4 h-4 text-gaming-primary" />}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
                    <span className="text-[10px] font-black text-white/30 uppercase tracking-widest">
                      {selectedChat.id === SYSTEM_CHAT_ID ? 'TÜM OYUNCULAR' : 'Çevrimiçi'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Messages container */}
            <div className="flex-grow overflow-y-auto p-6 space-y-4">
              {messages.map((msg, idx) => (
                <div 
                  key={msg.id || idx} 
                  className={`flex ${msg.senderId === user?.uid ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[70%] ${msg.senderId === user?.uid ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                    <div className={`p-4 rounded-2xl text-sm leading-relaxed shadow-xl
                      ${msg.senderId === user?.uid 
                        ? 'bg-gaming-primary text-black font-bold rounded-tr-none' 
                        : 'bg-white/5 text-white/90 rounded-tl-none font-medium backdrop-blur-md'}
                    `}>
                      {msg.text}
                    </div>
                    <span className="text-[8px] font-black text-white/20 uppercase tracking-widest px-1">
                      {msg.createdAt?.toDate?.() ? msg.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Az Önce'}
                    </span>
                  </div>
                </div>
              ))}
              {messages.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center opacity-20 py-20">
                    <MessageCircle className="w-12 h-12 mb-4" />
                    <p className="text-[10px] font-black uppercase tracking-widest">Henüz mesaj yok</p>
                </div>
              )}
            </div>

            {/* Input area */}
            {selectedChat.id === SYSTEM_CHAT_ID && user.email !== 'idemiralp6@gmail.com' ? (
              <div className="p-8 bg-black/60 border-t border-white/5 backdrop-blur-xl text-center">
                <div className="flex items-center justify-center gap-2 text-white/30">
                  <ShieldCheck className="w-4 h-4" />
                  <p className="text-[10px] font-black uppercase tracking-widest">BU GRUBA SADECE YÖNETİCİ MESAJ YAZABİLİR</p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSendMessage} className="p-6 bg-black/40 border-t border-white/5 backdrop-blur-xl">
                <div className="relative">
                  <input 
                    type="text" 
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={selectedChat.id === SYSTEM_CHAT_ID ? "Global sistem mesajı yazın..." : "Mesajınızı yazın..."}
                    className="w-full h-14 bg-white/5 border border-white/10 rounded-2xl px-6 pr-20 text-sm font-bold text-white outline-none focus:border-gaming-primary transition-all"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2">
                    {selectedChat.id === SYSTEM_CHAT_ID && (
                       <button 
                        type="button"
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white/40 hover:text-white hover:bg-white/5 transition-all"
                       >
                         <ImageIcon className="w-5 h-5" />
                       </button>
                    )}
                    <button 
                      type="submit"
                      className="w-10 h-10 bg-gaming-primary rounded-xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all text-black shadow-lg shadow-gaming-primary/20"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
