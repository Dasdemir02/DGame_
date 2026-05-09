export interface Seat {
  uid: string | null;
  displayName: string | null;
  photoURL: string | null;
  role?: string | null;
  slotIndex: number;
  isMutedByAdmin?: boolean;
  isSelfMuted?: boolean;
}

export interface Room {
  id: string;
  name: string;
  creatorId: string;
  creatorName: string;
  creatorPhoto: string;
  creatorRole?: string;
  creatorVip?: number;
  admins: string[];
  followers: string[];
  backgroundUrl: string;
  coverUrl: string;
  xp: number;
  seats: Seat[];
  createdAt: any;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderPhoto: string;
  senderRole?: string;
  text: string;
  imageUrl?: string;
  type: 'text' | 'image' | 'gift';
  createdAt: any;
}
