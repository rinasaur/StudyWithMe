/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  Circle, 
  Clock, 
  Calendar as CalendarIcon, 
  BarChart3, 
  Plus, 
  X, 
  ChevronLeft, 
  ChevronRight,
  Coffee,
  BookOpen,
  Keyboard,
  User as UserIcon,
  LogOut,
  LogIn
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, addDays, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay } from 'date-fns';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  deleteDoc, 
  setDoc
} from 'firebase/firestore';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { db, auth } from './firebase';
import { Task, Participant } from './types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const GlassCard = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn(
    "bg-white/10 backdrop-blur-2xl border border-white/20 rounded-2xl shadow-2xl overflow-hidden",
    className
  )}>
    {children}
  </div>
);

const WidgetHeader = ({ title, icon: Icon }: { title: string; icon: any }) => (
  <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5">
    <Icon size={14} className="text-white/50" />
    <h3 className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/60">{title}</h3>
  </div>
);

// --- Widgets ---

const TaskWidget = ({ userId }: { userId: string }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTask, setNewTask] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'tasks'), where('userId', '==', userId));
    return onSnapshot(q, (snapshot) => {
      setTasks(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Task)));
    });
  }, [userId]);

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    await addDoc(collection(db, 'tasks'), {
      userId,
      title: newTask,
      completed: false,
      createdAt: new Date().toISOString()
    });
    setNewTask('');
  };

  const toggleTask = async (task: Task) => {
    await updateDoc(doc(db, 'tasks', task.id), { completed: !task.completed });
  };

  const deleteTask = async (id: string) => {
    await deleteDoc(doc(db, 'tasks', id));
  };

  return (
    <GlassCard className="mb-4">
      <WidgetHeader title="Daily Tasks" icon={CheckCircle2} />
      <div className="p-4 max-h-60 overflow-y-auto custom-scrollbar">
        <form onSubmit={addTask} className="flex gap-2 mb-4">
          <input
            type="text"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder="Add a task..."
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-white/20 transition-all"
          />
          <button type="submit" className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-all active:scale-90">
            <Plus size={14} className="text-white/80" />
          </button>
        </form>
        <div className="space-y-2">
          {tasks.map(task => (
            <motion.div 
              layout
              key={task.id} 
              className="flex items-center gap-3 group"
            >
              <button onClick={() => toggleTask(task)} className="text-white/40 hover:text-white transition-colors">
                {task.completed ? <CheckCircle2 size={16} className="text-emerald-400" /> : <Circle size={16} />}
              </button>
              <span className={cn("text-xs flex-1 transition-all", task.completed ? "text-white/20 line-through" : "text-white/80")}>
                {task.title}
              </span>
              <button onClick={() => deleteTask(task.id)} className="opacity-0 group-hover:opacity-100 text-white/20 hover:text-red-400 transition-all">
                <X size={12} />
              </button>
            </motion.div>
          ))}
        </div>
      </div>
    </GlassCard>
  );
};

const TimerWidget = () => {
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [mode, setMode] = useState<'work' | 'break'>('work');

  useEffect(() => {
    let interval: any;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft(t => t - 1), 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
      const nextMode = mode === 'work' ? 'break' : 'work';
      setMode(nextMode);
      setTimeLeft(nextMode === 'work' ? 25 * 60 : 5 * 60);
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, mode]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <GlassCard className="mb-4">
      <WidgetHeader title="Focus Timer" icon={Clock} />
      <div className="p-6 flex flex-col items-center">
        <div className="text-4xl font-extralight text-white mb-6 tracking-tighter">
          {formatTime(timeLeft)}
        </div>
        <div className="flex gap-4 items-center">
          <button 
            onClick={() => setIsActive(!isActive)}
            className="px-8 py-2 bg-white/10 hover:bg-white/20 rounded-full text-xs font-bold text-white transition-all active:scale-95"
          >
            {isActive ? 'PAUSE' : 'START'}
          </button>
          <button 
            onClick={() => {
              setIsActive(false);
              setTimeLeft(mode === 'work' ? 25 * 60 : 5 * 60);
            }}
            className="text-[10px] font-bold text-white/30 hover:text-white transition-colors tracking-widest"
          >
            RESET
          </button>
        </div>
        <div className="mt-6 flex gap-3">
          <div className={cn("w-1.5 h-1.5 rounded-full transition-all duration-500", mode === 'work' ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" : "bg-white/10")} />
          <div className={cn("w-1.5 h-1.5 rounded-full transition-all duration-500", mode === 'break' ? "bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.8)]" : "bg-white/10")} />
        </div>
      </div>
    </GlassCard>
  );
};

const CalendarWidget = () => {
  const today = new Date();
  const start = startOfWeek(today);
  const days = eachDayOfInterval({ start, end: endOfWeek(today) });

  return (
    <GlassCard className="mb-4">
      <WidgetHeader title="Calendar" icon={CalendarIcon} />
      <div className="p-4">
        <div className="text-center mb-4">
          <span className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em]">{format(today, 'MMMM yyyy')}</span>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => (
            <div key={d} className="text-[9px] text-center text-white/20 font-black">{d}</div>
          ))}
          {days.map(day => (
            <div 
              key={day.toString()} 
              className={cn(
                "aspect-square flex items-center justify-center text-[10px] rounded-lg transition-all",
                isSameDay(day, today) ? "bg-white text-black font-bold shadow-lg" : "text-white/60 hover:bg-white/5"
              )}
            >
              {format(day, 'd')}
            </div>
          ))}
        </div>
      </div>
    </GlassCard>
  );
};

const ProgressWidget = () => {
  return (
    <GlassCard>
      <WidgetHeader title="Study Progress" icon={BarChart3} />
      <div className="p-4 space-y-4">
        <div>
          <div className="flex justify-between text-[9px] text-white/40 mb-2 uppercase font-bold tracking-widest">
            <span>Daily Goal</span>
            <span className="text-white/60">4 / 6 hrs</span>
          </div>
          <div className="h-1 bg-white/5 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: '66%' }}
              className="h-full bg-emerald-400/60 rounded-full shadow-[0_0_10px_rgba(52,211,153,0.3)]" 
            />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-[9px] text-white/40 mb-2 uppercase font-bold tracking-widest">
            <span>Weekly Focus</span>
            <span className="text-white/60">82%</span>
          </div>
          <div className="h-1 bg-white/5 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: '82%' }}
              className="h-full bg-indigo-400/60 rounded-full shadow-[0_0_10px_rgba(129,140,248,0.3)]" 
            />
          </div>
        </div>
      </div>
    </GlassCard>
  );
};

// --- Study Table Scene ---

const Avatar = ({ participant, index }: { participant: Participant; index: number; key?: string }) => {
  const actions = {
    reading: <BookOpen size={10} />,
    typing: <Keyboard size={10} />,
    sipping: <Coffee size={10} />,
    idle: null
  };

  const positions = [
    { bottom: '15%', left: '15%' },
    { bottom: '15%', right: '15%' },
    { top: '15%', left: '15%' },
    { top: '15%', right: '15%' },
    { bottom: '40%', left: '50%', transform: 'translateX(-50%)' },
  ];

  const pos = positions[index % positions.length];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.5, y: 30 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.5, y: 30 }}
      className="absolute flex flex-col items-center z-10"
      style={pos}
    >
      <div className="relative">
        <div className="w-14 h-14 rounded-full border-2 border-white/30 overflow-hidden bg-white/10 backdrop-blur-md shadow-2xl">
          {participant.photoURL ? (
            <img src={participant.photoURL} alt={participant.displayName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-white/80 font-bold bg-gradient-to-br from-indigo-500/40 to-purple-500/40">
              {participant.displayName[0]}
            </div>
          )}
        </div>
        <AnimatePresence>
          {participant.action !== 'idle' && (
            <motion.div
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, rotate: -45 }}
              className="absolute -top-1 -right-1 w-6 h-6 bg-white rounded-full flex items-center justify-center text-indigo-600 shadow-xl border border-indigo-100"
            >
              {actions[participant.action]}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-full mt-2 border border-white/10">
        <span className="text-[8px] text-white font-bold tracking-wider uppercase">{participant.displayName.split(' ')[0]}</span>
      </div>
    </motion.div>
  );
};

const StudyTable = ({ sessionId, user }: { sessionId: string; user: FirebaseUser }) => {
  const [participants, setParticipants] = useState<Participant[]>([]);

  useEffect(() => {
    const q = query(collection(db, `sessions/${sessionId}/participants`));
    return onSnapshot(q, (snapshot) => {
      setParticipants(snapshot.docs.map(d => d.data() as Participant));
    });
  }, [sessionId]);

  const updateAction = async (action: Participant['action']) => {
    await setDoc(doc(db, `sessions/${sessionId}/participants`, user.uid), {
      sessionId,
      userId: user.uid,
      displayName: user.displayName || 'Friend',
      photoURL: user.photoURL,
      joinedAt: new Date().toISOString(),
      action
    }, { merge: true });
  };

  return (
    <div className="fixed bottom-10 right-10 w-72 h-72 group">
      {/* Table Scene Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-amber-900/40 to-amber-950/60 backdrop-blur-xl border border-white/10 rounded-[60px] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)] overflow-hidden">
        {/* Warm Lighting Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-40 bg-amber-500/10 blur-[60px] rounded-full" />
        
        {/* Table Surface */}
        <div className="absolute inset-12 bg-amber-800/30 rounded-full border border-white/5 shadow-inner flex items-center justify-center">
          <div className="w-20 h-20 bg-amber-900/20 rounded-full blur-2xl" />
        </div>
        
        {/* Participants */}
        <AnimatePresence>
          {participants.map((p, i) => (
            <Avatar key={p.userId} participant={p} index={i} />
          ))}
        </AnimatePresence>

        {/* Action Overlay */}
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all duration-500 flex flex-col items-center justify-center gap-4 z-20">
          <p className="text-[9px] font-black text-white/40 uppercase tracking-[0.3em]">Status</p>
          <div className="flex gap-3">
            <button onClick={() => updateAction('reading')} className="p-3 bg-white/10 hover:bg-white/20 rounded-2xl text-white transition-all active:scale-90 border border-white/10"><BookOpen size={16} /></button>
            <button onClick={() => updateAction('typing')} className="p-3 bg-white/10 hover:bg-white/20 rounded-2xl text-white transition-all active:scale-90 border border-white/10"><Keyboard size={16} /></button>
            <button onClick={() => updateAction('sipping')} className="p-3 bg-white/10 hover:bg-white/20 rounded-2xl text-white transition-all active:scale-90 border border-white/10"><Coffee size={16} /></button>
            <button onClick={() => updateAction('idle')} className="p-3 bg-white/10 hover:bg-white/20 rounded-2xl text-white transition-all active:scale-90 border border-white/10"><UserIcon size={16} /></button>
          </div>
        </div>

        <div className="absolute top-6 left-1/2 -translate-x-1/2 text-[9px] font-black text-amber-100/20 uppercase tracking-[0.4em] whitespace-nowrap">
          Group Study
        </div>
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [currentSession, setCurrentSession] = useState<string | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        setCurrentSession('global-study-room');
        joinSession('global-study-room', u);
      }
    });
  }, []);

  const joinSession = async (sessionId: string, u: FirebaseUser) => {
    await setDoc(doc(db, `sessions/${sessionId}/participants`, u.uid), {
      sessionId,
      userId: u.uid,
      displayName: u.displayName || 'Friend',
      photoURL: u.photoURL,
      joinedAt: new Date().toISOString(),
      action: 'idle'
    });
  };

  const leaveSession = async () => {
    if (user && currentSession) {
      await deleteDoc(doc(db, `sessions/${currentSession}/participants`, user.uid));
      setCurrentSession(null);
    }
  };

  const login = () => signInWithPopup(auth, new GoogleAuthProvider());
  const logout = () => {
    leaveSession();
    signOut(auth);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-6 text-center">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-sm"
        >
          <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-[32px] mx-auto mb-10 flex items-center justify-center shadow-[0_20px_40px_-10px_rgba(99,102,241,0.5)]">
            <BookOpen size={40} className="text-white" />
          </div>
          <h1 className="text-4xl font-black text-white mb-4 tracking-tight">STUDYBUDDY</h1>
          <p className="text-white/40 text-sm mb-12 leading-relaxed font-medium uppercase tracking-widest">
            Cozy desktop companion for focused study sessions.
          </p>
          <button 
            onClick={login}
            className="w-full flex items-center justify-center gap-3 px-8 py-4 bg-white text-black rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-white/90 transition-all active:scale-95 shadow-xl"
          >
            <LogIn size={16} />
            Connect with Google
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] overflow-hidden font-sans selection:bg-white/20">
        {/* Dynamic Background */}
        <div className="fixed inset-0 pointer-events-none">
          <div className="absolute top-[-20%] right-[-10%] w-[60%] h-[60%] bg-indigo-500/5 blur-[150px] rounded-full" />
          <div className="absolute bottom-[-20%] left-[-10%] w-[60%] h-[60%] bg-emerald-500/5 blur-[150px] rounded-full" />
        </div>

        {/* Sidebar Toggle */}
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className={cn(
            "fixed top-10 z-50 p-3 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl text-white/40 hover:text-white transition-all duration-500 shadow-2xl",
            isSidebarOpen ? "left-[340px]" : "left-10"
          )}
        >
          {isSidebarOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
        </button>

        {/* Sidebar */}
        <motion.aside
          initial={false}
          animate={{ x: isSidebarOpen ? 0 : -360 }}
          transition={{ type: 'spring', damping: 25, stiffness: 120 }}
          className="fixed top-0 left-0 h-full w-[360px] p-8 z-40"
        >
          <div className="h-full overflow-y-auto custom-scrollbar pr-4">
            <div className="flex items-center justify-between mb-12 px-2">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-white/10 flex items-center justify-center">
                  <BookOpen size={20} className="text-indigo-400" />
                </div>
                <div>
                  <h1 className="text-xs font-black text-white tracking-[0.2em] uppercase">StudyBuddy</h1>
                  <p className="text-[8px] text-white/20 font-bold tracking-[0.3em] uppercase mt-0.5">macOS Edition</p>
                </div>
              </div>
              <button onClick={logout} className="p-2 text-white/20 hover:text-white transition-colors">
                <LogOut size={16} />
              </button>
            </div>

            <TaskWidget userId={user.uid} />
            <TimerWidget />
            <CalendarWidget />
            <ProgressWidget />
          </div>
        </motion.aside>

        {/* Main Content Area */}
        <main className={cn(
          "min-h-screen p-20 transition-all duration-700 flex items-center",
          isSidebarOpen ? "ml-[360px]" : "ml-0"
        )}>
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="max-w-2xl"
          >
            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.5em] mb-6 block">Workspace</span>
            <h2 className="text-7xl font-extralight text-white mb-8 tracking-tighter leading-none">
              Focus on what <br />
              <span className="text-white/20 italic">matters.</span>
            </h2>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
                <Clock size={20} className="text-white/20" />
              </div>
              <p className="text-sm text-white/30 font-medium tracking-wide">
                Your session started {format(new Date(), 'h:mm a')}. <br />
                Stay cozy and keep going.
              </p>
            </div>
          </motion.div>
        </main>

        {/* Study Table */}
        {currentSession && <StudyTable sessionId={currentSession} user={user} />}

        <style>{`
          .custom-scrollbar::-webkit-scrollbar {
            width: 2px;
          }
          .custom-scrollbar::-webkit-scrollbar-track {
            background: transparent;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb {
            background: rgba(255, 255, 255, 0.05);
            border-radius: 10px;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb:hover {
            background: rgba(255, 255, 255, 0.1);
          }
          @keyframes float {
            0% { transform: translateY(0px); }
            50% { transform: translateY(-10px); }
            100% { transform: translateY(0px); }
          }
        `}</style>
      </div>
  );
}
