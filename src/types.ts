export interface User {
  uid: string;
  displayName: string;
  photoURL?: string;
  status: 'online' | 'studying' | 'offline';
  lastSeen: string;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

export interface StudySession {
  id: string;
  name: string;
  createdAt: string;
  active: boolean;
}

export interface Participant {
  sessionId: string;
  userId: string;
  displayName: string;
  photoURL?: string;
  joinedAt: string;
  action: 'reading' | 'typing' | 'sipping' | 'idle';
}
