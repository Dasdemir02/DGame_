import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Camera, Save, Globe, Info, 
  MapPin, Calendar, User, LogOut, Image as ImageIcon, CheckCircle2
} from 'lucide-react';
import { useChat } from '../context/ChatContext';
import { languages } from '../lib/translations';
import { db } from '../lib/firebase';
import { doc, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrorHandler';

interface UserSettingsProps {
  onClose: () => void;
}

export default function UserSettings({ onClose }: UserSettingsProps) {
  const { profile, logout } = useChat();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lang = (profile?.language || 'TR') as keyof typeof languages;
  const t = languages[lang];

  const [formData, setFormData] = useState({
    displayName: profile?.displayName || '',
    birthDate: profile?.birthDate || '',
    language: profile?.language || 'TR',
    region: profile?.region || 'TR',
  });

  const [saving, setSaving] = useState(false);
  const [photoLoading, setPhotoLoading] = useState(false);

  const syncProfileChanges = async (newProfile: any) => {
    if (!profile) return;
    
    const updates: any = {
      name: newProfile.displayName || profile.displayName,
      photoURL: newProfile.photoURL || profile.photoURL
    };

    try {
      // 1. Update rooms where I am the creator
      const roomsQuery = query(collection(db, 'rooms'), where('creatorId', '==', profile.uid));
      const roomsSnap = await getDocs(roomsQuery);
      const roomUpdatePromises = roomsSnap.docs.map(roomDoc => 
        updateDoc(doc(db, 'rooms', roomDoc.id), {
          creatorName: updates.name,
          creatorPhoto: updates.photoURL,
          creatorRole: newProfile.role || profile.role,
          creatorVip: newProfile.vipLevel || profile.vipLevel
        })
      );
      await Promise.all(roomUpdatePromises);

      // 2. Update conversations where I am a participant
      const convsQuery = query(collection(db, 'conversations'), where('participantIds', 'array-contains', profile.uid));
      const convsSnap = await getDocs(convsQuery);
      const convUpdatePromises = convsSnap.docs.map(convDoc => {
        const convData = convDoc.data();
        const updatedParticipants = convData.participants?.map((p: any) => {
          if (p.uid === profile.uid) {
            return { 
              ...p, 
              name: updates.name, 
              photoURL: updates.photoURL 
            };
          }
          return p;
        });
        return updateDoc(doc(db, 'conversations', convDoc.id), { participants: updatedParticipants });
      });
      await Promise.all(convUpdatePromises);

      // 3. Update Discovery Posts
      const postsQuery = query(collection(db, 'discovery_posts'), where('uid', '==', profile.uid));
      const postsSnap = await getDocs(postsQuery);
      const postUpdatePromises = postsSnap.docs.map(postDoc => 
        updateDoc(doc(db, 'discovery_posts', postDoc.id), {
          displayName: updates.name,
          photoURL: updates.photoURL
        })
      );
      await Promise.all(postUpdatePromises);

    } catch (err) {
      console.error("Sync error:", err);
    }
  };

  const handleProfilePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    // Increased upload limit to 5MB as we resize it on client-side anyway
    if (file.size > 5 * 1024 * 1024) {
      alert("Resim boyutu 5MB'dan küçük olmalıdır. Lütfen daha küçük bir resim seçin. (Sizin seçtiğiniz: " + Math.round(file.size/1024) + "KB)");
      return;
    }

    setPhotoLoading(true);
    const img = new Image();
    img.onload = async () => {
      // Create canvas for compression and resizing (512x512 for better resolution)
      const canvas = document.createElement('canvas');
      const MAX_SIZE = 512;
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > MAX_SIZE) {
          height *= MAX_SIZE / width;
          width = MAX_SIZE;
        }
      } else {
        if (height > MAX_SIZE) {
          width *= MAX_SIZE / height;
          height = MAX_SIZE;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setPhotoLoading(false);
        URL.revokeObjectURL(img.src);
        alert("Resim işlenirken canvas hatası oluştu.");
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      // Compress as JPEG with higher quality
      const compressedBase64 = canvas.toDataURL('image/jpeg', 0.9);
      URL.revokeObjectURL(img.src);

      try {
        // 1. Update User Profile first
        const userRef = doc(db, 'users', profile.uid);
        await updateDoc(userRef, { photoURL: compressedBase64 });
        
        // 2. Sync to other collections in background
        syncProfileChanges({ photoURL: compressedBase64 }).catch(syncErr => {
          console.error("Background sync failed:", syncErr);
        });

        setPhotoLoading(false);
        alert("Profil resmi başarıyla güncellendi!");
        if (fileInputRef.current) fileInputRef.current.value = '';
      } catch (err) {
        setPhotoLoading(false);
        console.error("Profile photo update error:", err);
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}/photo`);
      }
    };
    img.onerror = (e) => {
      console.error("Image loading error:", e);
      setPhotoLoading(false);
      URL.revokeObjectURL(img.src);
      alert("Resim yüklenirken hata oluştu. Lütfen başka bir dosya deneyin.");
    };
    img.src = URL.createObjectURL(file);
  };

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', profile.uid), formData);
      // Sync to other collections
      await syncProfileChanges(formData);
      setSaving(false);
      onClose();
    } catch (err) {
      setSaving(false);
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-lg bento-card bg-gaming-card p-0 overflow-hidden"
      >
        <div className="p-8 border-b border-white/5 flex justify-between items-center bg-white/5 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gaming-primary flex items-center justify-center text-white">
              <User className="w-6 h-6" />
            </div>
            <h2 className="font-display font-black text-2xl text-white tracking-tight uppercase">{t.AYARLAR}</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X className="w-6 h-6 text-white/40" />
          </button>
        </div>

        <div className="p-8 space-y-8 max-h-[70vh] overflow-y-auto">
          {/* Avatar Section */}
          <div className="flex flex-col items-center">
            <div className="relative group">
              <div className="w-24 h-24 rounded-3xl border-2 border-gaming-primary p-1 overflow-hidden shadow-2xl shadow-gaming-primary/20 relative">
                {profile?.photoURL ? (
                  <img src={profile.photoURL} alt="" className="w-full h-full rounded-2xl object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-full h-full bg-slate-800 rounded-2xl" />
                )}
                
                {photoLoading && (
                  <div className="absolute inset-0 bg-black/60 rounded-2xl flex items-center justify-center">
                    <div className="w-6 h-6 border-2 border-gaming-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*"
                onChange={handleProfilePhotoChange}
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-2 -right-2 w-10 h-10 bg-gaming-dark border border-white/10 rounded-xl flex items-center justify-center text-gaming-primary hover:scale-110 transition-transform"
              >
                <Camera className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 text-center">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <h3 className="font-display font-bold text-white uppercase tracking-tight">{profile?.displayName}</h3>
                {profile?.email === 'idemiralp6@gmail.com' && (
                  <CheckCircle2 className="w-4 h-4 text-cyan-400 fill-cyan-400/20" />
                )}
              </div>
              <div className="flex items-center justify-center gap-3 text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">
                <span>LVL {Math.floor((profile?.xp || 0) / 100) + 1}</span>
                <span>•</span>
                <span>{profile?.followers?.length || 0} Takipçi</span>
                <span>•</span>
                <span>VIP {profile?.vipLevel}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Görüntülenen Ad</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                <input 
                  type="text" 
                  value={formData.displayName}
                  onChange={(e) => setFormData({...formData, displayName: e.target.value})}
                  className="w-full h-14 bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 text-white font-medium outline-none focus:border-gaming-primary transition-colors"
                  placeholder="Adınızı girin..."
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{t.DOGUM_TARIHI}</label>
              <div className="relative">
                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                <input 
                  type="date" 
                  value={formData.birthDate}
                  onChange={(e) => setFormData({...formData, birthDate: e.target.value})}
                  className="w-full h-14 bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 text-white font-medium outline-none focus:border-gaming-primary transition-colors"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{t.DIL}</label>
              <div className="relative">
                <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                <select 
                  value={formData.language}
                  onChange={(e) => setFormData({...formData, language: e.target.value})}
                  className="w-full h-14 bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 text-white font-medium outline-none focus:border-gaming-primary transition-colors appearance-none"
                >
                  <option value="AZ">Azərbaycan</option>
                  <option value="TR">Türkçe</option>
                  <option value="RU">Русский</option>
                  <option value="ENG">English</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{t.REGION}</label>
              <div className="relative">
                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                <select 
                  value={formData.region}
                  onChange={(e) => setFormData({...formData, region: e.target.value})}
                  className="w-full h-14 bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 text-white font-medium outline-none focus:border-gaming-primary transition-colors appearance-none"
                >
                  <option value="AZ">Azerbaijan</option>
                  <option value="TR">Turkey</option>
                  <option value="DE">Germany</option>
                  <option value="RU">Russia</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Kullanıcı Rolü</label>
              <div className="h-14 bg-white/5 border border-white/10 rounded-xl flex items-center px-6">
                <span className={`text-xs font-black uppercase tracking-widest ${profile?.role === 'OWNER' ? 'text-gaming-primary' : 'text-white/40'}`}>
                  {profile?.role || 'PLAYER'}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 space-y-4">
            <button 
              onClick={handleSave}
              disabled={saving}
              className="w-full h-14 bg-gaming-primary text-white rounded-xl font-display font-black tracking-widest hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-gaming-primary/20 flex items-center justify-center gap-3"
            >
              <Save className="w-5 h-5" />
              {saving ? 'KAYDEDİLİYOR...' : t.KAYDET}
            </button>
            <button 
              onClick={logout}
              className="w-full h-14 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl font-display font-black tracking-widest hover:bg-rose-500/20 transition-all flex items-center justify-center gap-3"
            >
              <LogOut className="w-5 h-5" />
              ÇIKIŞ YAP
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
