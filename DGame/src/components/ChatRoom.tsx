import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import AgoraRTC, { IAgoraRTCClient, IMicrophoneAudioTrack } from 'agora-rtc-sdk-ng';
import { 
  X, Mic, MicOff, Send, Image as ImageIcon, Settings, 
  UserPlus, Crown, Shield, Star, Hash, Trophy, MoreVertical,
  Volume2, VolumeX, Edit2, Check, Gift, MessageSquare, Heart, CheckCircle2, LogOut
} from 'lucide-react';
import { db } from '../lib/firebase';
import { 
  doc, onSnapshot, updateDoc, arrayUnion, arrayRemove,
  collection, query, orderBy, limit, addDoc, serverTimestamp, increment, setDoc, getDoc, where 
} from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrorHandler';
import { useChat } from '../context/ChatContext';
import { Room, Message, Seat } from '../types/chat';

interface ChatRoomProps {
  roomId: string;
  onClose: () => void;
}

export default function ChatRoom({ roomId, onClose }: ChatRoomProps) {
  const { profile, user } = useChat();
  const [room, setRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Agora State
  const [agoraClient] = useState<IAgoraRTCClient>(() => AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' }));
  const [localAudioTrack, setLocalAudioTrack] = useState<IMicrophoneAudioTrack | null>(null);
  const joiningRef = useRef(false);
  const [isJoined, setIsJoined] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [micError, setMicError] = useState<string | null>(null);
  const [isSpeakerOff, setIsSpeakerOff] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState('');
  const [showFollowers, setShowFollowers] = useState(false);
  const [showGiftShop, setShowGiftShop] = useState(false);

  const [selectedUser, setSelectedUser] = useState<{uid: string, name: string, photoURL?: string, role?: string} | null>(null);
  const [selectedUserProfile, setSelectedUserProfile] = useState<any>(null);

  useEffect(() => {
    if (selectedUser?.uid) {
      const unsub = onSnapshot(doc(db, 'users', selectedUser.uid), (snap) => {
        if (snap.exists()) {
          setSelectedUserProfile(snap.data());
        }
      });
      return () => unsub();
    } else {
      setSelectedUserProfile(null);
    }
  }, [selectedUser?.uid]);
  
  const gifts = [
    { id: 'rose', name: 'Gül', icon: '🌹', xp: 10, price: 10, color: 'text-rose-500' },
    { id: 'heart', name: 'Kalp', icon: '❤️', xp: 20, price: 25, color: 'text-red-500' },
    { id: 'diamond', name: 'Elmas', icon: '💎', xp: 50, price: 100, color: 'text-blue-400' },
    { id: 'car', name: 'Spor Araba', icon: '🏎️', xp: 200, price: 500, color: 'text-orange-500' },
    { id: 'castle', name: 'Şato', icon: '🏰', xp: 500, price: 1500, color: 'text-purple-500' },
    { id: 'crown', name: 'Kral Tacı', icon: '👑', xp: 1000, price: 5000, color: 'text-yellow-500' },
  ];

  // Sync seat name/photo and room metadata if profile changes while sitting or being the creator
  useEffect(() => {
    if (!room || !user || !profile) return;
    
    const updates: any = {};
    
    // 1. Sync seat info
    const mySeat = room.seats.find(s => s.uid === user.uid);
    if (mySeat && (mySeat.displayName !== profile.displayName || mySeat.photoURL !== profile.photoURL || mySeat.role !== profile.role)) {
      const updatedSeats = room.seats.map(s => {
        if (s.uid === user.uid) {
          return { ...s, displayName: profile.displayName, photoURL: profile.photoURL, role: profile.role };
        }
        return s;
      });
      updates.seats = updatedSeats;
    }

    // 2. Sync room creator metadata if I am the creator
    if (room.creatorId === user.uid) {
      if (room.creatorName !== profile.displayName) updates.creatorName = profile.displayName;
      if (room.creatorPhoto !== profile.photoURL) updates.creatorPhoto = profile.photoURL;
      if (room.creatorRole !== profile.role) updates.creatorRole = profile.role;
      if (room.creatorVip !== profile.vipLevel) updates.creatorVip = profile.vipLevel;
    }

    if (Object.keys(updates).length > 0) {
      updateDoc(doc(db, 'rooms', roomId), updates).catch(e => console.error("Sync room/seat error", e));
    }
  }, [profile?.displayName, profile?.photoURL, profile?.role, profile?.vipLevel, room?.seats, room?.creatorId, room?.creatorName, room?.creatorPhoto, room?.creatorRole, room?.creatorVip, user?.uid, roomId]);

  // Monitor Admin Mute and Room Ownership
  useEffect(() => {
    if (room && user && profile) {
      // Logic for automatic seating of room creator
      const isRoomCreator = room.creatorId === user.uid;
      const creatorInSeat = room.seats.find(s => s.uid === user.uid);
      const isCreatorInSeatZero = room.seats[0].uid === user.uid;
      const seatZeroEmpty = !room.seats[0].uid;

      if (isRoomCreator && !isCreatorInSeatZero && seatZeroEmpty) {
        handleJoinSeat(0);
      }

      // Handle Admin Mute
      const mySeat = room.seats.find(s => s.uid === user.uid);
      if (mySeat?.isMutedByAdmin && !isMuted) {
        toggleMic(true); // Force mute
      }
    }
  }, [room?.seats, user?.uid, profile]);

  useEffect(() => {
    let mounted = true;
    const appId = import.meta.env.VITE_AGORA_APP_ID;
    const token = import.meta.env.VITE_AGORA_TOKEN || null;

    const initAgora = async () => {
      if (!roomId || !user || !appId || joiningRef.current) return;

      try {
        joiningRef.current = true;
        
        // Fully stop previous connection before starting new one
        if (agoraClient.connectionState !== 'DISCONNECTED') {
          await agoraClient.leave();
        }

        if (!mounted) {
          joiningRef.current = false;
          return;
        }

        await agoraClient.join(appId, roomId, token, user.uid);
        
        if (!mounted) {
          await agoraClient.leave();
          joiningRef.current = false;
          return;
        }
        
        let audioTrack: IMicrophoneAudioTrack;
        try {
          audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
        } catch (micErr) {
          console.error("Microphone Permission Denied:", micErr);
          setMicError("Mikrofon izni reddedildi veya cihaz bulunamadı.");
          joiningRef.current = false;
          return;
        }

        if (!mounted) {
          audioTrack.close();
          await agoraClient.leave();
          joiningRef.current = false;
          return;
        }

        await agoraClient.publish([audioTrack]);
        audioTrack.setEnabled(false); // Initially muted
        
        setLocalAudioTrack(audioTrack);
        setIsJoined(true);
        setIsMuted(true);
        setMicError(null);
        joiningRef.current = false;

        agoraClient.removeAllListeners('user-published');
        agoraClient.on('user-published', async (remoteUser, mediaType) => {
          await agoraClient.subscribe(remoteUser, mediaType);
          if (mediaType === 'audio') {
            if (isSpeakerOff) {
              remoteUser.audioTrack?.stop();
            } else {
              remoteUser.audioTrack?.play();
            }
          }
        });

      } catch (err: any) {
        joiningRef.current = false;
        if (err?.code === 'OPERATION_ABORTED') {
          console.warn('Agora Join aborted');
          return;
        }
        console.error('Agora Initialization Error:', err);
        if (err?.message?.includes('dynamic use static key') || err?.message?.includes('CAN_NOT_GET_GATEWAY_SERVER')) {
          setMicError("Agora Bağlantı Hatası: Proje Ayarlarınızı Kontrol Edin (Token Gerekiyor Olabilir)");
        } else if (err?.message?.includes('PERMISSION_DENIED')) {
          setMicError("Mikrofon izni verilmedi.");
        } else {
          setMicError("Ses sunucusuna bağlanılamadı.");
        }
      }
    };

    initAgora();

    return () => {
      mounted = false;
      if (localAudioTrack) {
        localAudioTrack.stop();
        localAudioTrack.close();
      }
      agoraClient.leave();
    };
  }, [roomId, user?.uid]);

  const toggleMic = async (forceMute?: boolean) => {
    if (!room) return;
    
    if (!localAudioTrack) {
      if (!micError) {
        alert("Mikrofon başlatılamadı. Lütfen sayfayı yenileyin veya izinleri kontrol edin.");
      } else {
        alert("Mikrofon Hatası: " + micError);
      }
      return;
    }

    try {
      const mySeatIndex = room.seats.findIndex(s => s.uid === user?.uid);
      if (mySeatIndex === -1 && !forceMute) {
        alert("Konuşmak için önce bir koltuğa oturmalısın! Boş bir koltuğa tıkla.");
        return;
      }

      const mySeat = room.seats[mySeatIndex];
      if (mySeat?.isMutedByAdmin && !forceMute) {
         // Cannot unmute if admin muted you
         return;
      }
      
      const newMutedState = forceMute !== undefined ? forceMute : !isMuted;
      await localAudioTrack.setEnabled(!newMutedState);
      setIsMuted(newMutedState);

      // Sync mute status to seat so others can see it
      if (mySeatIndex !== -1) {
        const updatedSeats = [...room.seats];
        updatedSeats[mySeatIndex] = { ...updatedSeats[mySeatIndex], isSelfMuted: newMutedState };
        await updateDoc(doc(db, 'rooms', roomId), { seats: updatedSeats });
      }
    } catch (err) {
      console.error('Toggle Mic Error:', err);
    }
  };

  const toggleSpeaker = () => {
    const newState = !isSpeakerOff;
    setIsSpeakerOff(newState);
    
    // Agora remote tracks management
    agoraClient.remoteUsers.forEach(u => {
      if (newState) {
        u.audioTrack?.stop();
      } else {
        u.audioTrack?.play();
      }
    });
  };

  const handleToggleRemoteMic = async (seatIndex: number) => {
    if (!isAdmin || !room) return;
    const updatedSeats = room.seats.map((s, i) => {
      if (i === seatIndex) return { ...s, isMutedByAdmin: !s.isMutedByAdmin };
      return s;
    });
    try {
      await updateDoc(doc(db, 'rooms', roomId), { seats: updatedSeats });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `rooms/${roomId}/admin-mute`);
    }
  };

  const handleUpdateRoomName = async () => {
    if (!isCreator || !newName.trim() || !room) return;
    try {
      await updateDoc(doc(db, 'rooms', roomId), { name: newName.trim() });
      setIsEditingName(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `rooms/${roomId}/rename`);
    }
  };

  useEffect(() => {
    if (!roomId) return;

    const roomRef = doc(db, 'rooms', roomId);
    const unsubRoom = onSnapshot(roomRef, (snap) => {
      if (snap.exists()) {
        setRoom({ id: snap.id, ...snap.data() } as Room);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `rooms/${roomId}`);
    });

    const msgRef = collection(db, 'rooms', roomId, 'messages');
    const q = query(
      msgRef, 
      orderBy('createdAt', 'asc'), 
      limit(50)
    );
    const unsubMsgs = onSnapshot(q, (snap) => {
      const msgs: Message[] = [];
      snap.forEach((doc) => {
        const data = doc.data();
        // Only show messages created after the room's last clear time (if it exists)
        if (!room?.lastClearedAt || (data.createdAt && data.createdAt.toMillis() > room.lastClearedAt.toMillis())) {
          msgs.push({ id: doc.id, ...data } as Message);
        }
      });
      setMessages(msgs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `rooms/${roomId}/messages`);
    });

    return () => {
      unsubRoom();
      unsubMsgs();
    };
  }, [roomId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || !user || !profile) return;

    const text = inputText;
    setInputText('');

    const messageData = {
      senderId: user.uid,
      senderName: profile.displayName,
      senderPhoto: profile.photoURL,
      senderRole: profile.role,
      text,
      type: 'text' as const,
      createdAt: serverTimestamp()
    };

    try {
      // Direct message
      await addDoc(collection(db, 'rooms', roomId, 'messages'), messageData);
      
      // Archive for admin
      await addDoc(collection(db, 'message_archives'), {
        ...messageData,
        roomId,
        roomName: room?.name,
        archivedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `rooms/${roomId}/messages`);
    }
  };

  const toggleAdmin = async (targetUid: string) => {
    if (!isCreator || !room) return;
    
    let newAdmins = [...(room.admins || [])];
    if (newAdmins.includes(targetUid)) {
      newAdmins = newAdmins.filter(id => id !== targetUid);
    } else {
      newAdmins.push(targetUid);
    }

    try {
      await updateDoc(doc(db, 'rooms', roomId), { admins: newAdmins });
      setSelectedUser(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `rooms/${roomId}/admins`);
    }
  };

  const handleFollow = async () => {
    if (!user || !room) return;
    const isFollowing = room.followers?.includes(user.uid);
    let newFollowers = [...(room.followers || [])];
    
    if (isFollowing) {
      newFollowers = newFollowers.filter(id => id !== user.uid);
    } else {
      newFollowers.push(user.uid);
    }

    try {
      await updateDoc(doc(db, 'rooms', roomId), { followers: newFollowers });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `rooms/${roomId}/follow`);
    }
  };

  const handleJoinSeat = async (slotIndex: number) => {
    if (!room || !user || !profile) return;
    
    // Room Owner MUST stay in seat 0 and cannot move to others
    if (isCreator && slotIndex !== 0) {
      return;
    }

    // If another user tries to join seat 0, prevent if creator exists or is likely to join
    if (!isCreator && slotIndex === 0) {
      return;
    }

    const updatedSeats = room.seats.map(s => {
      if (s.uid === user.uid) return { ...s, uid: null, displayName: null, photoURL: null, role: null, isSelfMuted: true, isMutedByAdmin: false };
      if (s.slotIndex === slotIndex) return { ...s, uid: user.uid, displayName: profile.displayName, photoURL: profile.photoURL, role: profile.role, isSelfMuted: true };
      return s;
    });

    try {
      await updateDoc(doc(db, 'rooms', roomId), { seats: updatedSeats });
      // Ensure mic is muted when switching seats
      if (localAudioTrack) {
        await localAudioTrack.setEnabled(false);
        setIsMuted(true);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `rooms/${roomId}/seats`);
    }
  };

  const handleFollowUser = async (targetUid: string) => {
    if (!user || !profile || targetUid === user.uid) return;
    
    const targetRef = doc(db, 'users', targetUid);
    const userRef = doc(db, 'users', user.uid);
    
    const isFollowing = profile.following?.includes(targetUid);
    
    try {
      if (isFollowing) {
        await updateDoc(userRef, { following: arrayRemove(targetUid) });
        await updateDoc(targetRef, { followers: arrayRemove(user.uid) });
      } else {
        await updateDoc(userRef, { following: arrayUnion(targetUid) });
        await updateDoc(targetRef, { followers: arrayUnion(user.uid) });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}/follow`);
    }
  };

  const handleStartPrivateChat = async (targetUser: {uid: string, name: string, photoURL?: string}) => {
    if (!user || !profile || targetUser.uid === user.uid) return;

    try {
      const participantIds = [user.uid, targetUser.uid].sort();
      const convId = participantIds.join('_');
      const convRef = doc(db, 'conversations', convId);
      const convSnap = await getDoc(convRef);

      if (!convSnap.exists()) {
        await setDoc(convRef, {
          participantIds,
          participants: [
            { uid: user.uid, name: profile.displayName, photoURL: profile.photoURL },
            { uid: targetUser.uid, name: targetUser.name, photoURL: targetUser.photoURL || '' }
          ],
          createdAt: serverTimestamp(),
          lastMessageAt: serverTimestamp(),
          lastMessage: 'Sohbet başladı...',
          lastMessageSenderId: user.uid
        });
      }
      
      alert("Mesajlaşma başlatıldı. Chat sekmesinden devam edebilirsiniz!");
      setSelectedUser(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'conversations/init');
    }
  };

  const handleSendGift = async (targetUser: {uid: string, name: string}, gift: typeof gifts[0]) => {
    if (!user || !profile || !room) return;

    if ((profile.coins || 0) < gift.price) {
      alert("Yetersiz coin!");
      return;
    }

    try {
      // Deduct coins and add XP to sender
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        coins: increment(-gift.price),
        xp: increment(gift.xp)
      });

      // Update recipient's profile with gift history
      const targetUserRef = doc(db, 'users', targetUser.uid);
      await updateDoc(targetUserRef, {
        lastGiftIcon: gift.icon,
        lastGiftByName: profile.displayName,
        receivedXP: increment(gift.xp / 2),
        // Add to a small gift collection (top unique gifts)
        gifts: arrayUnion({
          id: gift.id,
          icon: gift.icon,
          name: gift.name,
          timestamp: new Date().toISOString()
        })
      });

      // Random coin explosion logic (10% chance to get some coins back)
      const isExplosion = Math.random() < 0.1;
      const bonusCoins = isExplosion ? Math.floor(gift.price * 0.2) : 0;
      if (bonusCoins > 0) {
        await updateDoc(userRef, { coins: increment(bonusCoins) });
      }

      // Add gift message to chat
      const giftMessage = {
        senderId: user.uid,
        senderName: profile.displayName,
        senderPhoto: profile.photoURL,
        text: `${profile.displayName}, ${targetUser.name} kullanıcısına ${gift.icon} ${gift.name} gönderdi! ${bonusCoins > 0 ? `🎊 COIN PATLAMASI! +${bonusCoins} Coin geri kazandın!` : ''}`,
        type: 'gift' as const,
        createdAt: serverTimestamp()
      };

      await addDoc(collection(db, 'rooms', roomId, 'messages'), giftMessage);

      // Archive gift for admin
      await addDoc(collection(db, 'message_archives'), {
        ...giftMessage,
        roomId,
        roomName: room?.name,
        giftId: gift.id,
        price: gift.price,
        archivedAt: serverTimestamp()
      });

      // Update room XP (slowly, e.g. 1/5th of gift XP)
      await updateDoc(doc(db, 'rooms', roomId), { xp: increment(Math.max(1, Math.floor(gift.xp / 5))) });
      
      setShowGiftShop(false);
      setSelectedUser(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `rooms/${roomId}/gift`);
    }
  };

  const handleLeaveSeat = async () => {
    if (!room || !user) return;
    const updatedSeats = room.seats.map(s => {
      if (s.uid === user.uid) return { ...s, uid: null, displayName: null, photoURL: null, role: null };
      return s;
    });
    try {
      await updateDoc(doc(db, 'rooms', roomId), { seats: updatedSeats });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `rooms/${roomId}/seats`);
    }
  };

  const isCreator = room?.creatorId === user?.uid;
  const isOwnerProfile = profile?.role === 'OWNER';
  const isAdmin = isCreator || room?.admins?.includes(user?.uid || '') || isOwnerProfile;
  const isGoldVIP = profile?.role === 'OWNER' || profile?.vipLevel >= 10;

  // VIP Entry Animation State
  const [entryEffect, setEntryEffect] = useState<{ name: string, vip: number } | null>(null);

  useEffect(() => {
    // Basic logic for entry effect visibility
    if (user && profile) {
      setEntryEffect({ name: profile.displayName, vip: profile.vipLevel });
      const timer = setTimeout(() => setEntryEffect(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [user]);

  const handleKickFromSeat = async (seatIndex: number) => {
    if (!isAdmin || !room) return;
    const updatedSeats = room.seats.map((s, i) => {
      if (i === seatIndex) return { ...s, uid: null, displayName: null, photoURL: null, isMutedByAdmin: false };
      return s;
    });
    try {
      await updateDoc(doc(db, 'rooms', roomId), { seats: updatedSeats });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `rooms/${roomId}/kick`);
    }
  };

  const renderSeat = (i: number, isLarge: boolean = false) => {
    const seat = room.seats[i];
    const isSelf = seat.uid === user?.uid;
    const isSeatAdmin = seat.uid === room.creatorId || room.admins.includes(seat.uid || '');
    const isSeatOwner = seat.role === 'OWNER';

    return (
      <div key={i} className="flex flex-col items-center gap-2">
        <motion.div 
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            if (seat.uid) {
              setSelectedUser({ uid: seat.uid, name: seat.displayName || 'Kullanıcı', photoURL: seat.photoURL, role: seat.role || '' });
            } else {
              handleJoinSeat(i);
            }
          }}
          className={`rounded-full flex items-center justify-center relative cursor-pointer transition-all
            ${isLarge ? 'w-20 h-20' : 'w-14 h-14'}
            ${seat.uid ? 'bg-gaming-card border-2' : 'bg-white/5 border border-white/10 border-dashed'}
            ${seat.uid && (i === 0 || isGoldVIP) ? 'border-yellow-500 shadow-[0_0_30px_rgba(234,179,8,0.6)] ring-2 ring-yellow-500/20' : 'border-gaming-primary'}
            ${seat.isMutedByAdmin ? 'border-rose-500' : ''}
            ${isGoldVIP && seat.uid ? 'animate-pulse' : ''}
          `}
        >
          {seat.uid && seat.photoURL ? (
            <>
              {/* Golden Halo for VIPs */}
              {isGoldVIP && (
                <div className="absolute inset-[-4px] rounded-full border border-yellow-500/50 animate-spin-slow pointer-events-none" />
              )}
              
              <img src={seat.photoURL} alt="User" className="w-full h-full rounded-full object-cover p-0.5" referrerPolicy="no-referrer" />
              {(i === 0 || isGoldVIP) && <Crown className={`absolute -top-2 -right-1 text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.8)] ${isLarge ? 'w-8 h-8' : 'w-5 h-5'}`} />}
              
              {/* Mic Icon Overlay for Occupied Seat */}
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  if (isSelf) {
                    toggleMic();
                  } else if (isAdmin) {
                    handleToggleRemoteMic(i);
                  }
                }}
                className={`absolute -bottom-1 -right-1 p-1.5 rounded-full shadow-lg transition-transform hover:scale-110 z-20
                  ${seat.isMutedByAdmin || seat.isSelfMuted ? 'bg-rose-500 text-white' : (i === 0 || isGoldVIP ? 'bg-yellow-500 text-black' : 'bg-gaming-primary text-black')}
                `}
              >
                {seat.isMutedByAdmin || seat.isSelfMuted ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
              </button>

              {/* Admin Badge */}
              {isSeatAdmin && i !== 0 && (
                <div className="absolute -top-1 -left-1 bg-blue-500 rounded-full p-1 shadow-lg">
                  <Shield className="w-3 h-3 text-white" />
                </div>
              )}

              {/* Kick Button for Admin */}
              {isAdmin && seat.uid && seat.uid !== room.creatorId && !isSelf && (
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleKickFromSeat(i);
                  }}
                  className="absolute -top-1 -right-1 bg-rose-500 text-white rounded-full p-1 shadow-lg hover:scale-110 transition-transform"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </>
          ) : (
            <>
              <span className="text-white/20 font-display font-bold">{i + 1}</span>
              {/* Admin Control for Empty Seats */}
              {isAdmin && (
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleRemoteMic(i);
                  }}
                  className={`absolute -bottom-1 -right-1 p-1 rounded-full shadow-lg transition-transform hover:scale-110 z-20
                    ${seat.isMutedByAdmin ? 'bg-rose-500 text-white' : 'bg-white/10 text-white/40 border border-white/10'}
                  `}
                >
                  {seat.isMutedByAdmin ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                </button>
              )}
            </>
          )}
        </motion.div>
        <span className={`font-bold uppercase tracking-widest truncate text-center flex items-center justify-center gap-1
          ${isLarge ? 'text-xs text-white w-24' : 'text-[10px] text-white/50 w-16'}
        `}>
          {seat.displayName || 'Empty'}
          {isSeatOwner && <CheckCircle2 className="w-2.5 h-2.5 text-cyan-400" />}
        </span>
      </div>
    );
  };

  if (!room) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-0 md:p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="relative w-full max-w-lg h-full md:h-[90vh] bg-gaming-dark rounded-none md:rounded-[32px] overflow-hidden flex flex-col border border-white/5 shadow-2xl"
        style={{
          backgroundImage: room.backgroundUrl ? `url(${room.backgroundUrl})` : 'none',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        {/* Overlay to ensure readability */}
        <div className="absolute inset-0 bg-black/40 -z-10" />

        {/* VIP Entry Effect Notification */}
        <AnimatePresence>
          {entryEffect && (
            <motion.div 
              initial={{ x: '-100%', opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0 }}
              className={`absolute top-24 left-0 z-50 h-14 flex items-center px-8 rounded-r-full shadow-[0_0_40px_rgba(234,179,8,0.3)] pointer-events-none overflow-hidden
                ${entryEffect.vip >= 10 ? 'gold-gradient border-r border-t border-b border-yellow-300 ring-1 ring-yellow-400/50' : 'bg-gaming-primary/80 backdrop-blur-md'}
              `}
            >
              {entryEffect.vip >= 10 && (
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
              )}
              <div className="flex items-center gap-4 relative z-10">
                <div className={`p-2 rounded-full ${entryEffect.vip >= 10 ? 'bg-black/20' : 'bg-black/10'}`}>
                  <Crown size={20} className={entryEffect.vip >= 10 ? 'text-black' : 'text-white'} />
                </div>
                <div>
                  <div className={`text-[10px] font-black uppercase tracking-[0.2em] mb-0.5 ${entryEffect.vip >= 10 ? 'text-black/60' : 'text-white/60'}`}>
                    Efsanevi Giriş
                  </div>
                  <div className={`text-sm font-display font-black uppercase tracking-widest ${entryEffect.vip >= 10 ? 'text-black' : 'text-white'}`}>
                    {entryEffect.name} Odaya Katıldı!
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Room Header */}
        <header className="p-6 flex items-center justify-between z-10 glass-light border-b-0 rounded-t-[32px]">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl border-2 border-gaming-primary overflow-hidden">
              <img src={room.coverUrl || 'https://via.placeholder.com/150'} alt="Room" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
            <div>
              {isEditingName ? (
                <div className="flex items-center gap-2">
                  <input 
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="bg-white/10 border border-white/20 rounded px-2 py-1 text-sm text-white outline-none focus:border-gaming-primary w-40"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleUpdateRoomName();
                      if (e.key === 'Escape') setIsEditingName(false);
                    }}
                  />
                  <button onClick={handleUpdateRoomName} className="text-gaming-primary hover:text-white">
                    <Check className="w-4 h-4" />
                  </button>
                  <button onClick={() => setIsEditingName(false)} className="text-white/40 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <h2 className="font-display font-black text-xl tracking-tight leading-none text-white">{room.name}</h2>
                  {isCreator && (
                    <button 
                      onClick={() => {
                        setNewName(room.name);
                        setIsEditingName(true);
                      }}
                      className="text-white/20 hover:text-white transition-colors"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
              <div className="flex items-center gap-3 mt-1.5">
                <button 
                  onClick={handleFollow}
                  className={`flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full transition-all
                    ${room.followers?.includes(user?.uid || '') 
                      ? 'bg-gaming-primary text-black shadow-lg shadow-gaming-primary/20' 
                      : 'bg-white/10 text-white/60 hover:bg-white/20 hover:text-white'}
                  `}
                >
                  <UserPlus className="w-3 h-3" />
                  {room.followers?.includes(user?.uid || '') ? 'TAKİP EDİLDİ' : 'TAKİP ET'}
                </button>
                <span className="flex items-center gap-1 text-[10px] font-bold text-gaming-primary uppercase tracking-widest bg-gaming-primary/10 px-2 py-0.5 rounded">
                  <Hash className="w-3 h-3" /> ID: {room.id.slice(0, 5)}
                </span>
                <span className="flex items-center gap-1 text-[10px] font-bold text-yellow-500 uppercase tracking-widest bg-yellow-500/10 px-2 py-0.5 rounded">
                  <Trophy className="w-3 h-3" /> XP: {room.xp}
                </span>
                {micError && (
                  <span className="flex items-center gap-1 text-[9px] font-black text-rose-500 uppercase tracking-widest bg-rose-500/10 px-2 py-0.5 rounded shadow-[0_0_15px_rgba(244,63,94,0.3)] animate-pulse">
                    Mikrofon Hatası: {micError}
                  </span>
                )}
              </div>
              
              {/* Admin Dots Below Name */}
              {room.admins && room.admins.length > 0 && (
                <div className="flex items-center gap-2 mt-2">
                  <div className="text-[8px] font-black text-white/30 uppercase tracking-[0.2em]">Admins:</div>
                  <div className="flex -space-x-1.5">
                    {room.admins.slice(0, 3).map((_, idx) => (
                      <div key={idx} className="w-4 h-4 rounded-full bg-blue-500/40 border border-gaming-dark flex items-center justify-center">
                        <Shield className="w-2 h-2 text-white" />
                      </div>
                    ))}
                    {room.admins.length > 3 && (
                      <div className="w-4 h-4 rounded-full bg-white/10 border border-gaming-dark flex items-center justify-center text-[6px] text-white font-bold">
                        +{room.admins.length - 3}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => isAdmin && setShowSettings(true)}
              className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/70"
              title="Oda Ayarları"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button 
              onClick={async () => {
                if (isCreator) {
                  // Creator leaving Clears the room for new joiners
                  try {
                    await updateDoc(doc(db, 'rooms', roomId), { 
                      lastClearedAt: serverTimestamp() 
                    });
                  } catch (e) {
                    console.error("Clear chat error", e);
                  }
                }
                onClose();
              }} 
              className="px-4 py-2 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-500 hover:text-white transition-all flex items-center gap-2"
              title="Odadan Çık"
            >
              <LogOut className="w-4 h-4" />
              ÇIKIŞ
            </button>
          </div>
        </header>

        {/* Seating Area Layout */}
        <div className="p-4 space-y-6 z-10 flex-shrink-0">
          {/* Top 2 Big Seats */}
          <div className="flex justify-center gap-12">
            {[0, 1].map(index => renderSeat(index, true))}
          </div>

          <div className="flex justify-between px-4">
            {/* Middle Left (2) */}
            <div className="space-y-6">
              {[2, 3].map(index => renderSeat(index))}
            </div>

            {/* Middle Right (2) */}
            <div className="space-y-6">
              {[4, 5].map(index => renderSeat(index))}
            </div>
          </div>

          <div className="flex justify-between px-4">
             {/* Bottom Left (2) */}
             <div className="flex gap-10">
              {[6, 7].map(index => renderSeat(index))}
            </div>

            {/* Bottom Right (2) */}
            <div className="flex gap-10">
              {[8, 9].map(index => renderSeat(index))}
            </div>
          </div>
        </div>

        {/* Chat Area */}
        <div 
          ref={scrollRef}
          className="flex-grow overflow-y-auto p-6 space-y-4 scroll-smooth z-10"
        >
          {messages.map((msg, i) => (
            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              key={msg.id} 
              className={`flex items-start gap-3 ${msg.senderId === user?.uid ? 'flex-row-reverse' : ''}`}
            >
              {msg.senderPhoto && (
                <img 
                  src={msg.senderPhoto} alt="" 
                  className="w-8 h-8 rounded-lg object-cover cursor-pointer hover:opacity-80" 
                  referrerPolicy="no-referrer" 
                  onClick={() => setSelectedUser({ uid: msg.senderId, name: msg.senderName, photoURL: msg.senderPhoto, role: msg.senderRole })}
                />
              )}
              <div className={`max-w-[70%] ${msg.senderId === user?.uid ? 'items-end' : ''}`}>
                <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-1 px-1 flex items-center gap-1">
                  {msg.senderName}
                  {msg.senderRole === 'OWNER' && <CheckCircle2 className="w-2.5 h-2.5 text-cyan-400" />}
                </div>
                {msg.type === 'gift' ? (
                  <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-2xl text-yellow-500 font-black text-xs uppercase tracking-widest shadow-[0_0_20px_rgba(234,179,8,0.1)]">
                    {msg.text}
                  </div>
                ) : (
                  <div className={`p-4 rounded-2xl text-sm leading-relaxed
                    ${msg.senderId === user?.uid 
                      ? `text-white rounded-tr-none shadow-lg ${isGoldVIP ? 'gold-gradient font-serif font-semibold text-black shadow-yellow-500/30' : 'bg-gaming-primary text-black shadow-gaming-primary/10 font-bold'}` 
                      : 'bg-white/5 text-white/90 rounded-tl-none backdrop-blur-md font-light'}
                  `}>
                    {msg.text}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>

        {/* User Context Menu for Admins/Owners */}
        <AnimatePresence>
          {selectedUser && (
            <div 
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
              onClick={() => {
                setSelectedUser(null);
                setShowGiftShop(false);
              }}
            >
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="w-full max-w-xs bg-gaming-card border border-white/10 rounded-3xl p-6 overflow-hidden shadow-2xl"
                onClick={e => e.stopPropagation()}
              >
                {!showGiftShop ? (
                  <>
                    <div className="flex flex-col items-center mb-6">
                      <div className="relative mb-4">
                        <img 
                          src={selectedUser.photoURL || 'https://via.placeholder.com/150'} 
                          alt="" 
                          className="w-24 h-24 rounded-full object-cover border-4 border-gaming-primary p-1 shadow-lg shadow-gaming-primary/20"
                          referrerPolicy="no-referrer" 
                        />
                        <div className="absolute -bottom-1 -right-1 bg-gaming-dark border border-white/10 rounded-full p-2">
                          <Crown className="w-4 h-4 text-yellow-500" />
                        </div>
                      </div>
                      <div className="flex items-center justify-center gap-1.5 mb-1">
                        <h4 className="text-white font-display font-black uppercase tracking-tight text-xl">{selectedUser.name}</h4>
                        {selectedUserProfile?.role === 'OWNER' && <CheckCircle2 className="w-5 h-5 text-cyan-400 fill-cyan-400/20" />}
                      </div>
                      
                      <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-white/40 mb-4">
                        <div className="flex flex-col items-center">
                          <span className="text-white text-sm">{selectedUserProfile?.followers?.length || 0}</span>
                          <span>Takipçi</span>
                        </div>
                        <div className="w-px h-6 bg-white/10" />
                        <div className="flex flex-col items-center">
                          <span className="text-white text-sm">LVL {Math.floor((selectedUserProfile?.xp || 0) / 100) + 1}</span>
                          <span>Seviye</span>
                        </div>
                        <div className="w-px h-6 bg-white/10" />
                        <div className="flex flex-col items-center">
                          <span className="text-white text-sm">{selectedUserProfile?.following?.length || 0}</span>
                          <span>Takip</span>
                        </div>
                      </div>
                      
                      {selectedUserProfile?.gifts && selectedUserProfile.gifts.length > 0 && (
                        <div className="w-full bg-white/5 border border-white/10 rounded-2xl p-3 mb-6">
                          <div className="text-[8px] font-black text-white/30 uppercase tracking-[0.2em] mb-2 px-1">Koleksiyon</div>
                          <div className="flex flex-wrap gap-2">
                            {selectedUserProfile.gifts.slice(-6).map((g: any, idx: number) => (
                              <div key={idx} className="w-10 h-10 bg-black/40 rounded-xl flex items-center justify-center text-xl shadow-inner" title={g.name}>
                                {g.icon}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-1 gap-3">
                      <div className="grid grid-cols-2 gap-3">
                        <button 
                          onClick={() => handleFollowUser(selectedUser.uid)}
                          className={`flex flex-col items-center gap-2 p-4 border rounded-2xl transition-all group
                            ${profile?.following?.includes(selectedUser.uid)
                              ? 'bg-gaming-primary/20 border-gaming-primary text-gaming-primary'
                              : 'bg-white/5 border-white/10 hover:bg-gaming-primary/10 hover:border-gaming-primary/20 text-white'}
                          `}
                        >
                          <UserPlus className={`w-5 h-5 group-hover:scale-110 transition-transform ${profile?.following?.includes(selectedUser.uid) ? 'fill-current' : 'text-gaming-primary'}`} />
                          <span className="text-[10px] font-black uppercase tracking-widest">
                            {profile?.following?.includes(selectedUser.uid) ? 'Takip Ediliyor' : 'Takip Et'}
                          </span>
                        </button>
                        <button 
                          onClick={() => handleStartPrivateChat(selectedUser)}
                          className="flex flex-col items-center gap-2 p-4 bg-white/5 border border-white/10 rounded-2xl hover:bg-blue-500/10 hover:border-blue-500/20 transition-all text-white group"
                        >
                          <MessageSquare className="w-5 h-5 text-blue-500 group-hover:scale-110 transition-transform" />
                          <span className="text-[10px] font-black uppercase tracking-widest">Mesaj Yaz</span>
                        </button>
                      </div>

                      <button 
                        onClick={() => setShowGiftShop(true)}
                        className="w-full py-4 gaming-gradient text-black rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-lg shadow-gaming-primary/20"
                      >
                        <Gift className="w-5 h-5 fill-current" />
                        Hediye Gönder
                      </button>

                      {isCreator && selectedUser.uid !== user?.uid && (
                        <button 
                          onClick={() => toggleAdmin(selectedUser.uid)}
                          className={`w-full py-3 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2
                            ${room?.admins.includes(selectedUser.uid) 
                              ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' 
                              : 'bg-blue-500/10 text-blue-500 border border-blue-500/20'}
                          `}
                        >
                          <Shield className="w-4 h-4" />
                          {room?.admins.includes(selectedUser.uid) ? 'YETKİYİ AL' : 'ADMİN YAP'}
                        </button>
                      )}
                      
                      <button 
                        onClick={() => {
                          setSelectedUser(null);
                          setShowGiftShop(false);
                        }}
                        className="w-full py-3 bg-white/5 text-white/40 border border-white/10 rounded-2xl font-bold text-xs uppercase tracking-widest hover:text-white transition-colors mt-2"
                      >
                        KAPAT
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-3 mb-6">
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => setShowGiftShop(false)}
                          className="p-2 hover:bg-white/10 rounded-full transition-colors"
                        >
                          <X className="w-4 h-4 text-white/40" />
                        </button>
                        <h4 className="text-white font-display font-black uppercase tracking-tight text-lg">Hediye Dükkanı</h4>
                      </div>
                      <div className="flex items-center gap-2 bg-yellow-500/10 border border-yellow-500/20 px-3 py-1.5 rounded-full">
                        <div className="w-4 h-4 bg-yellow-500 rounded-full flex items-center justify-center text-[10px] font-black text-black">C</div>
                        <span className="text-xs font-black text-yellow-500">{profile?.coins || 0}</span>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3 mb-6 max-h-68 overflow-y-auto px-1">
                      {gifts.map(gift => (
                        <button 
                          key={gift.id}
                          onClick={() => handleSendGift(selectedUser, gift)}
                          className="flex flex-col items-center gap-2 p-4 bg-white/5 border border-white/10 rounded-2xl hover:bg-gaming-primary/10 hover:border-gaming-primary/20 transition-all text-white group relative"
                        >
                          <span className="text-3xl group-hover:scale-125 transition-transform">{gift.icon}</span>
                          <span className="text-[10px] font-black uppercase tracking-widest">{gift.name}</span>
                          <div className="flex items-center gap-1">
                            <div className="w-3 h-3 bg-yellow-500 rounded-full flex items-center justify-center text-[7px] font-black text-black">C</div>
                            <span className="text-[10px] font-black text-yellow-500">{gift.price}</span>
                          </div>
                          <span className={`text-[8px] font-black uppercase tracking-widest ${gift.color} opacity-60`}>+{gift.xp} XP</span>
                        </button>
                      ))}
                    </div>
                    
                    <button 
                      onClick={() => setShowGiftShop(false)}
                      className="w-full py-3 bg-white/5 text-white/40 border border-white/10 rounded-2xl font-bold text-xs uppercase tracking-widest hover:text-white transition-colors"
                    >
                      GERİ DÖN
                    </button>
                  </>
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Input Area */}
        <footer className="p-4 md:p-6 z-10 space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <button 
                onClick={() => toggleMic()}
                className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center transition-all shadow-xl
                  ${isMuted ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' : 'bg-gaming-primary text-black shadow-gaming-primary/40'}
                `}
                title={isMuted ? "Mikrofonu Aç" : "Mikrofonu Kapat"}
              >
                {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                <span className="text-[7px] font-black uppercase mt-1 tracking-widest">{isMuted ? 'KAPALI' : 'AÇIK'}</span>
              </button>
              <button 
                onClick={toggleSpeaker}
                className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center transition-all border
                  ${isSpeakerOff ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' : 'bg-white/5 text-gaming-primary border-white/10'}
                `}
                title={isSpeakerOff ? "Sesi Aç" : "Sesi Kapat"}
              >
                {isSpeakerOff ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                <span className="text-[7px] font-black uppercase mt-1 tracking-widest">{isSpeakerOff ? 'SESSIZ' : 'SESLI'}</span>
              </button>
            </div>
            <div className="flex-grow">
              <form 
                onSubmit={handleSendMessage}
                className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-2xl px-5 py-4 backdrop-blur-md focus-within:border-gaming-primary/40 transition-all"
              >
                <button type="button" className="hidden sm:block text-white/40 hover:text-white transition-colors">
                  <ImageIcon className="w-5 h-5" />
                </button>
                <input 
                  type="text" 
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Mesaj yazın..."
                  className="flex-grow bg-transparent border-none outline-none text-sm text-white placeholder-white/20"
                />
                <button 
                  type="submit" 
                  onClick={(e) => { e.preventDefault(); handleSendMessage(); }}
                  className="w-10 h-10 gaming-gradient rounded-full flex items-center justify-center text-black hover:scale-110 active:scale-95 transition-transform shadow-lg shadow-gaming-primary/20"
                >
                  <Send className="w-4 h-4 fill-current" />
                </button>
              </form>
            </div>
          </div>
        </footer>

        {/* Settings Panel */}
        <AnimatePresence>
          {showSettings && (
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="absolute inset-x-0 bottom-0 z-20 bg-gaming-card border-t border-white/10 rounded-t-[32px] p-8 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-8">
                <h3 className="font-display font-black text-2xl tracking-tight text-white uppercase">Oda Ayarları</h3>
                <button onClick={() => setShowSettings(false)} className="p-2 hover:bg-white/10 rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-8">
                {isCreator && (
                  <div>
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest block mb-4">Takipçileri Yönet (Admin Yetkisi)</label>
                    <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
                      <div className="max-h-40 overflow-y-auto p-2 space-y-1">
                        {room?.followers && room.followers.length > 0 ? (
                          room.followers.map(fId => (
                            <div key={fId} className="flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition-colors">
                              <span className="text-xs text-white/80 font-medium">Kullanıcı: {fId.slice(0, 8)}...</span>
                              <button 
                                onClick={() => toggleAdmin(fId)}
                                className={`px-3 py-1 rounded-lg text-[9px] font-bold uppercase tracking-widest transition-all
                                  ${room.admins.includes(fId) 
                                    ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' 
                                    : 'bg-blue-500/10 text-blue-500 border border-blue-500/20'}
                                `}
                              >
                                {room.admins.includes(fId) ? 'YETKİSİZ YAP' : 'ADMİN YAP'}
                              </button>
                            </div>
                          ))
                        ) : (
                          <div className="p-4 text-center text-[10px] text-white/20 font-bold uppercase tracking-widest">Takipçi Yok</div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest block mb-4">Oda Kapağı Seçin</label>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      'https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2070&auto=format&fit=crop',
                      'https://images.unsplash.com/photo-1511512578047-dfb367046420?q=80&w=2070&auto=format&fit=crop'
                    ].map((url, i) => (
                      <div 
                        key={i} 
                        onClick={() => updateDoc(doc(db, 'rooms', roomId), { coverUrl: url })}
                        className={`aspect-video rounded-xl overflow-hidden cursor-pointer border-2 transition-all
                          ${room.coverUrl === url ? 'border-gaming-primary scale-105' : 'border-transparent opacity-50 hover:opacity-100'}
                        `}
                      >
                        <img src={url} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest block mb-4">Arka Plan Seçin</label>
                  <div className="grid grid-cols-4 gap-4">
                    {[
                      'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=2070&auto=format&fit=crop',
                      'https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2070&auto=format&fit=crop',
                      'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?q=80&w=2070&auto=format&fit=crop',
                      'https://images.unsplash.com/photo-1511512578047-dfb367046420?q=80&w=2070&auto=format&fit=crop'
                    ].map((url, i) => (
                      <div 
                        key={i} 
                        onClick={() => {
                          updateDoc(doc(db, 'rooms', roomId), { 
                            backgroundUrl: url,
                            xp: increment(10) // Small reward for customization
                          });
                        }}
                        className={`aspect-video rounded-xl overflow-hidden cursor-pointer border-2 transition-all
                          ${room.backgroundUrl === url ? 'border-gaming-primary scale-105' : 'border-transparent opacity-50 hover:opacity-100'}
                        `}
                      >
                        <img src={url} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </div>
                    ))}
                  </div>
                </div>

                {isCreator && (
                  <div>
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest block mb-4">Yönetim</label>
                    <button 
                      onClick={() => {
                        if (confirm("Odayı silmek istediğinize emin misiniz?")) {
                          onClose();
                          // Room deletion logic
                        }
                      }}
                      className="w-full h-14 rounded-2xl bg-gaming-accent/10 border border-gaming-accent/20 text-gaming-accent font-bold hover:bg-gaming-accent/20 transition-all uppercase tracking-widest text-xs"
                    >
                      Odayı Kapat
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
