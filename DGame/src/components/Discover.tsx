import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, Send, X, Heart, MessageSquare, Plus, ShieldCheck, CheckCircle2, Pin } from 'lucide-react';
import { useChat } from '../context/ChatContext';
import { db } from '../lib/firebase';
import { collection, onSnapshot, query, orderBy, limit, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrorHandler';

interface DiscoveryPost {
  id: string;
  uid: string;
  displayName: string;
  photoURL: string;
  text: string;
  imageUrl?: string;
  createdAt: any;
  role?: string;
}

const ADMIN_EMAIL = 'idemiralp6@gmail.com';

export default function Discover() {
  const { user, profile } = useChat();
  const [posts, setPosts] = useState<DiscoveryPost[]>([]);
  const [showPostModal, setShowPostModal] = useState(false);
  const [postText, setPostText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const q = query(collection(db, 'discovery_posts'), orderBy('createdAt', 'desc'), limit(50));
    const unsub = onSnapshot(q, (snap) => {
      const list: DiscoveryPost[] = [];
      snap.forEach(doc => list.push({ id: doc.id, ...doc.data() } as DiscoveryPost));
      
      // Pinning logic: Find latest post from admin/owner and move to top
      const adminPostIndex = list.findIndex(p => 
        p.uid === 'ppBRuXBWZRbZ6DNCG5E8aLQoMvq1' || 
        p.role === 'admin' || 
        p.role === 'OWNER' ||
        p.displayName === 'SİSTEM DGAME'
      ); 
      // Note: Using the UID provided in your error message logs for accuracy if possible, 
      // but p.role === 'admin' or filtering by specifically the admin's post is safer.
      
      let processedPosts = [...list];
      if (adminPostIndex > 0) {
        const adminPost = processedPosts.splice(adminPostIndex, 1)[0];
        processedPosts = [adminPost, ...processedPosts];
      }
      
      setPosts(processedPosts);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'discovery_posts');
    });
    return () => unsub();
  }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 800 * 1024) {
      alert("Resim boyutu 800KB'dan küçük olmalıdır.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setSelectedImage(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleCreatePost = async () => {
    if (!user || !profile || (!postText.trim() && !selectedImage)) return;
    
    setUploading(true);
    try {
      await addDoc(collection(db, 'discovery_posts'), {
        uid: user.uid,
        displayName: profile.displayName,
        photoURL: profile.photoURL,
        text: postText,
        imageUrl: selectedImage || null,
        role: profile.role || (user.email === ADMIN_EMAIL ? 'admin' : 'user'),
        createdAt: serverTimestamp()
      });
      setPostText('');
      setSelectedImage(null);
      setShowPostModal(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'discovery_posts');
    } finally {
      setUploading(false);
    }
  };

  const isAdminPost = (post: DiscoveryPost) => {
    return post.role === 'admin' || post.uid === 'ppBRuXBWZRbZ6DNCG5E8aLQoMvq1';
  };

  return (
    <div className="max-w-3xl mx-auto space-y-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-4xl font-black text-white tracking-tighter">KEŞFET</h1>
          <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mt-1">Topluluk Paylaşımları</p>
        </div>
        <button 
          onClick={() => setShowPostModal(true)}
          className="h-12 px-6 bg-gaming-primary text-black rounded-xl flex items-center gap-2 text-xs font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-lg shadow-gaming-primary/20"
        >
          <Plus className="w-4 h-4" />
          PAYLAŞIM YAP
        </button>
      </div>

      <div className="space-y-8">
        {posts.map((post, index) => {
          const isPinned = isAdminPost(post) && index === 0;
          return (
            <motion.div 
              key={post.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`bento-card overflow-hidden group transition-all duration-500
                ${isPinned ? 'border-2 border-gaming-primary/50 shadow-2xl shadow-gaming-primary/10' : 'bg-gaming-card/40 backdrop-blur-md'}
              `}
            >
              {isPinned && (
                <div className="bg-gaming-primary px-4 py-1.5 flex items-center gap-2">
                  <Pin className="w-3 h-3 text-black fill-black" />
                  <span className="text-[10px] font-black text-black uppercase tracking-widest">SABİTLENMİŞ DUYURU</span>
                </div>
              )}

              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl p-0.5 border-2 ${isAdminPost(post) ? 'border-gaming-primary' : 'border-white/10'}`}>
                      {post.photoURL ? (
                        <img src={post.photoURL} alt="" className="w-full h-full rounded-xl object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="w-full h-full bg-slate-800 rounded-xl" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-display font-black text-white uppercase tracking-tight text-sm">
                          {post.displayName}
                        </h4>
                        {isAdminPost(post) && <CheckCircle2 className="w-4 h-4 text-gaming-primary" />}
                      </div>
                      <span className="text-[10px] text-white/30 font-black uppercase tracking-widest">
                        {post.createdAt?.toDate?.() ? post.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'AZ ÖNCE'}
                      </span>
                    </div>
                  </div>
                </div>

                {post.text && (
                  <p className={`font-medium leading-relaxed mb-6 ${isAdminPost(post) ? 'text-white text-xl' : 'text-white/80 text-base'}`}>
                    {post.text}
                  </p>
                )}

                {post.imageUrl && (
                  <div className="rounded-3xl overflow-hidden border border-white/5 mb-8 bg-black/20">
                    <img src={post.imageUrl} alt="" className="w-full h-auto max-h-[600px] object-contain group-hover:scale-[1.02] transition-transform duration-700" referrerPolicy="no-referrer" />
                  </div>
                )}

                <div className="pt-6 border-t border-white/5 flex items-center gap-8">
                  <button className="flex items-center gap-2 text-white/30 hover:text-gaming-accent transition-colors group/btn">
                    <Heart className="w-5 h-5 group-hover/btn:fill-gaming-accent transition-all" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Beğen</span>
                  </button>
                  <button className="flex items-center gap-2 text-white/30 hover:text-gaming-primary transition-colors">
                    <MessageSquare className="w-5 h-5" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Yorum Yap</span>
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}

        {posts.length === 0 && (
          <div className="py-24 text-center">
            <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-6 text-white/10">
              <Plus className="w-10 h-10" />
            </div>
            <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">Henüz paylaşılan bir şey yok</p>
          </div>
        )}
      </div>

      {/* Post Modal */}
      <AnimatePresence>
        {showPostModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/95 backdrop-blur-xl">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="w-full max-w-xl bento-card bg-gaming-card p-10 border border-white/10"
            >
              <div className="flex justify-between items-center mb-10">
                <div>
                  <h3 className="font-display font-black text-2xl text-white uppercase tracking-tight">Yeni Paylaşım</h3>
                  <p className="text-[10px] font-black text-white/30 uppercase tracking-widest mt-1">Keşfet vitrininde görünür</p>
                </div>
                <button onClick={() => setShowPostModal(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                  <X className="w-6 h-6 text-white/40" />
                </button>
              </div>

              <textarea 
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                placeholder="Neler düşünüyorsun?"
                className="w-full h-40 bg-white/5 border border-white/10 rounded-3xl p-8 text-white font-bold outline-none focus:border-gaming-primary transition-all resize-none mb-8 placeholder:text-white/10 text-lg shadow-inner"
              />

              {selectedImage && (
                <div className="relative rounded-2xl overflow-hidden mb-8 border border-white/10 group">
                  <img src={selectedImage} alt="Preview" className="w-full h-48 object-cover" />
                  <button 
                    onClick={() => setSelectedImage(null)}
                    className="absolute top-4 right-4 p-2 bg-black/60 backdrop-blur-md rounded-xl text-white hover:bg-red-500 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="flex gap-4">
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={handleImageChange}
                  accept="image/*"
                  className="hidden" 
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-grow h-16 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center gap-3 text-white/40 hover:text-white hover:bg-white/10 transition-all font-black uppercase text-[10px] tracking-widest"
                >
                  <Camera className="w-5 h-5 mx-auto" />
                  <span>Fotoğraf Ekle</span>
                </button>
                <button 
                  onClick={handleCreatePost}
                  disabled={uploading || (!postText.trim() && !selectedImage)}
                  className="w-24 h-16 bg-gaming-primary rounded-2xl flex items-center justify-center text-black hover:scale-105 active:scale-95 transition-all shadow-lg shadow-gaming-primary/20 disabled:opacity-50 disabled:scale-100"
                >
                  {uploading ? (
                    <div className="w-6 h-6 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Send className="w-6 h-6" />
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
