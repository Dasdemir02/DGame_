import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '../lib/firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, User as FirebaseUser, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, updateDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrorHandler';

interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  roomCount: number;
  xp: number;
  coins: number;
  vipLevel: number;
  language: string;
  region: string;
  birthDate: string;
  role: string;
}

interface ChatContextType {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        // Sync profile
        const userDoc = doc(db, 'users', user.uid);
        try {
          const snap = await getDoc(userDoc);
          
          if (!snap.exists()) {
            const newProfile = {
              uid: user.uid,
              displayName: user.displayName || 'Anon Player',
              photoURL: user.photoURL || '',
              roomCount: 0,
              xp: user.email === 'idemiralp6@gmail.com' ? 1000 : 0,
              coins: user.email === 'idemiralp6@gmail.com' ? 10000 : 100,
              vipLevel: user.email === 'idemiralp6@gmail.com' ? 10 : 1,
              language: 'TR',
              region: 'TR',
              birthDate: '',
              role: user.email === 'idemiralp6@gmail.com' ? 'OWNER' : 'USER'
            };
            await setDoc(userDoc, newProfile);
            setProfile(newProfile);
          } else {
            let currentProfile = snap.data() as UserProfile;
            // Force update for OWNER to ensure they always have VIP 10 and correct role
            if (user.email === 'idemiralp6@gmail.com' && (currentProfile.role !== 'OWNER' || currentProfile.vipLevel < 10)) {
              const godModeData = {
                role: 'OWNER',
                vipLevel: 10,
                xp: Math.max(currentProfile.xp, 1000),
                coins: Math.max(currentProfile.coins, 10000)
              };
              await updateDoc(userDoc, godModeData);
              currentProfile = { ...currentProfile, ...godModeData };
            }
            setProfile(currentProfile);
            
            // Listen for real-time profile updates
            onSnapshot(userDoc, (doc) => {
              if (doc.exists()) {
                setProfile(doc.data() as UserProfile);
              }
            }, (error) => {
              handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
            });
          }
        } catch (error) {
          if (error instanceof Error && error.message.includes('offline')) {
            console.warn("Client is offline, using cached profile if available.");
          } else {
            handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
          }
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const logout = () => signOut(auth);

  return (
    <ChatContext.Provider value={{ user, profile, loading, login, logout }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}
