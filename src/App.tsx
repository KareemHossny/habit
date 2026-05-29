/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, 
  ChevronLeft, 
  ChevronRight, 
  Calendar, 
  Sparkles, 
  Volume2, 
  X,
  Bell,
  Activity,
  Award,
  Flame,
  Info
} from 'lucide-react';

import { Habit, NotificationLog } from './types';
import { 
  getLocalDateString, 
  formatFullDateString, 
  formatDateString, 
  getSeedHabits, 
  calculateStreak, 
  calculateMaxStreak, 
  getLastNDays,
  triggerNativeNotification
} from './utils';
import { playNotificationSound, playSuccessSound } from './audio';

// Subcomponents
import { HabitCard } from './components/HabitCard';
import { HabitForm } from './components/HabitForm';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { NotificationCenter } from './components/NotificationCenter';

export default function App() {
  // --- STATE DECLARATIONS ---
  const [habits, setHabits] = useState<Habit[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>('All');
  const [showForm, setShowForm] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  
  // Notification logs state
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  
  // Audio chime enabled
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState(true);

  // In-app floating toast alerts
  const [toasts, setToasts] = useState<{ id: string; title: string; body: string; type: 'success' | 'alert' | 'achievement' }[]>([]);

  // Track already alerted times in this browser session to prevent duplicate alarms
  const alertedTimesRef = useRef<Record<string, boolean>>({});

  // --- INITIALIZATION ---
  useEffect(() => {
    // 1. Set current date on load
    const todayStr = getLocalDateString();
    setSelectedDate(todayStr);

    // 2. Load habits from localStorage (or seed them)
    const storedHabits = localStorage.getItem('habit-tracker-habits-v1');
    if (storedHabits) {
      try {
        setHabits(JSON.parse(storedHabits));
      } catch (err) {
        console.error('Error parsing stored habits, loading seed habits', err);
        const seeds = getSeedHabits();
        setHabits(seeds);
        localStorage.setItem('habit-tracker-habits-v1', JSON.stringify(seeds));
      }
    } else {
      const seeds = getSeedHabits();
      setHabits(seeds);
      localStorage.setItem('habit-tracker-habits-v1', JSON.stringify(seeds));
    }

    // 3. Load notifications logs from localStorage
    const storedLogs = localStorage.getItem('habit-tracker-notifications-v1');
    if (storedLogs) {
      try {
        setNotifications(JSON.parse(storedLogs));
      } catch {
        setNotifications([]);
      }
    }
  }, []);

  // Sync state to LocalStorage
  const saveHabitsToStorage = (updatedHabits: Habit[]) => {
    setHabits(updatedHabits);
    localStorage.setItem('habit-tracker-habits-v1', JSON.stringify(updatedHabits));
  };

  const saveNotificationsToStorage = (updatedLogs: NotificationLog[]) => {
    setNotifications(updatedLogs);
    localStorage.setItem('habit-tracker-notifications-v1', JSON.stringify(updatedLogs));
  };

  // --- COMPILATION HELPER FOR CATEGORIES ---
  const categories = ['All', ...Array.from(new Set(habits.filter(h => !h.archived).map(h => h.category)))];

  // --- GENTLE TOAST SYSTEM ---
  const triggerToast = (title: string, body: string, type: 'success' | 'alert' | 'achievement' = 'success') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, title, body, type }]);
    
    // Auto clear after 4.5 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  const closeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // --- REMINDER TICKER SYSTEM (PUSH SIMULATOR) ---
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const currentHour = String(now.getHours()).padStart(2, '0');
      const currentMinute = String(now.getMinutes()).padStart(2, '0');
      const timeStr = `${currentHour}:${currentMinute}`;
      const todayStr = getLocalDateString();

      habits.forEach((habit) => {
        if (!habit.archived && habit.reminderEnabled && habit.reminderTime === timeStr) {
          const alertKey = `${habit.id}-${todayStr}-${timeStr}`;
          
          // Check if already dispatched to prevent spamming
          if (!alertKey[alertKey]) {
            alertedTimesRef.current[alertKey] = true;
            
            // If already complete for today, don't nag!
            if (habit.history[todayStr] === true) return;

            // Trigger notification!
            if (soundEffectsEnabled) {
              playNotificationSound();
            }

            // Push native browser notification
            triggerNativeNotification(
              `🔔 Habit Reminder: ${habit.name}`,
              `Time to lock in your rhythm! "${habit.description.substring(0, 50)}..."`
            );

            // Log notification historically
            const newLog: NotificationLog = {
              id: Math.random().toString(36).substr(2, 9),
              title: `Reminder: ${habit.name}`,
              body: `Scheduled daily prompt initiated for ${timeStr}. Keeping consistency alive!`,
              timestamp: Date.now(),
              read: false,
              type: 'reminder',
            };

            const updatedLogs = [newLog, ...notifications].slice(0, 50); // limit 50 logs
            saveNotificationsToStorage(updatedLogs);

            // Toast overlay
            triggerToast(
              `Time for ${habit.name}!`,
              `Your configured reminder is ringing. Slay this block!`,
              'alert'
            );
          }
        }
      });
    };

    // Spin every 10 seconds to check reminders accurately
    const interval = setInterval(checkReminders, 13000);
    return () => clearInterval(interval);
  }, [habits, notifications, soundEffectsEnabled]);

  // --- ACTIONS: HABITS MUTATIONS ---

  // 1. Toggle completability
  const handleToggleHabit = (habitId: string, date: string) => {
    const updated = habits.map((habit) => {
      if (habit.id === habitId) {
        const historyCopy = { ...habit.history };
        const newStatus = !historyCopy[date];
        
        if (newStatus) {
          historyCopy[date] = true;
        } else {
          delete historyCopy[date];
        }

        // Re-evaluate current streaks and historic peaks
        const last30Days = getLastNDays(30, getLocalDateString());
        const currentStreak = calculateStreak(historyCopy, getLocalDateString());
        const maxStreak = calculateMaxStreak(historyCopy, last30Days);

        // Achievement Triggers
        if (newStatus) {
          // Check streak jumps
          if (currentStreak === 3) {
            triggerToast('🔥 Flame Growing!', `3-Day Streak achieved on "${habit.name}"! Habit loop is locking.`, 'achievement');
          } else if (currentStreak === 7) {
            triggerToast('👑 Dedication Unlocked!', `Amazing! 1-week streak on "${habit.name}". Visual markers are thriving.`, 'achievement');
          } else {
            // General motivation toast
            triggerToast('Habit Completed!', `Saved Check-In for "${habit.name}". Great work!`, 'success');
          }
        }

        return {
          ...habit,
          history: historyCopy,
          streak: currentStreak,
          maxStreak: Math.max(habit.maxStreak, maxStreak),
        };
      }
      return habit;
    });

    saveHabitsToStorage(updated);
  };

  // 2. Submit form parameters (Handles Adding & Editing)
  const handleFormSubmit = (formData: Omit<Habit, 'id' | 'createdAt' | 'streak' | 'maxStreak' | 'history'>) => {
    if (editingHabit) {
      // Modify configuration
      const updated = habits.map((h) => {
        if (h.id === editingHabit.id) {
          return {
            ...h,
            ...formData,
            // maintain history and recalculate streaks under new metadata
            streak: calculateStreak(h.history, getLocalDateString()),
          };
        }
        return h;
      });
      saveHabitsToStorage(updated);
      triggerToast('Habit Modified', `Settings successfully saved for "${formData.name}".`, 'success');
    } else {
      // Insert brand new tracking point
      const newHabit: Habit = {
        ...formData,
        id: `habit-${Date.now()}`,
        createdAt: Date.now(),
        streak: 0,
        maxStreak: 0,
        history: {},
      };
      saveHabitsToStorage([...habits, newHabit]);
      triggerToast('Habit Unveiled!', `Started tracking "${formData.name}". Ready to compound positive habits.`, 'success');
    }

    setEditingHabit(null);
    setShowForm(false);
  };

  // 3. Initiate edit screen
  const handleEditInitiate = (habit: Habit) => {
    setEditingHabit(habit);
    setShowForm(true);
    // Smooth scroll page focus back to coordinates of editor
    const viewPort = document.getElementById('habit-entry-block-dock');
    if (viewPort) {
      viewPort.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // 4. Delete Habit completely
  const handleDeleteHabit = (habitId: string) => {
    const toDelete = habits.find(h => h.id === habitId);
    if (!toDelete) return;

    const confirmed = window.confirm(`Are you absolutely sure you want to cease tracking and release history for "${toDelete.name}"?`);
    if (confirmed) {
      const filtered = habits.filter(h => h.id !== habitId);
      saveHabitsToStorage(filtered);
      triggerToast('Habit Terminated', `Purged "${toDelete.name}" from your active ledger.`, 'alert');
    }
  };

  // 5. Shift Dates Simulator (Adjusting dashboard viewer)
  const handleNavigateDays = (increment: number) => {
    const [year, month, day] = selectedDate.split('-').map(Number);
    const curr = new Date(year, month - 1, day);
    curr.setDate(curr.getDate() + increment);
    setSelectedDate(getLocalDateString(curr));
  };

  const handleResetToToday = () => {
    setSelectedDate(getLocalDateString());
  };

  // Clear logs helper
  const handleClearLogs = () => {
    saveNotificationsToStorage([]);
    triggerToast('Audit Terminated', 'Notification logs deleted.', 'success');
  };

  // Manual Demo Notification trigger for instant presentation
  const handleTriggerQuickDemoInfo = () => {
    if (soundEffectsEnabled) {
      playNotificationSound();
    }
    
    const messages = [
      { title: "🎉 Streak Achieved!", body: "You are crushing it. Hydration habit is soaring with a 5-day active streak." },
      { title: "🌟 Consistency Verified", body: "Check-in logged successfully! 80% daily completion reached." },
      { title: "🚀 Neuroplasticity Loading", body: "Consistent actions restructure cortical maps. Keep going!" }
    ];
    
    const randomMsg = messages[Math.floor(Math.random() * messages.length)];
    
    // Fire real desktop push
    triggerNativeNotification(randomMsg.title, randomMsg.body);

    const testLog: NotificationLog = {
      id: Math.random().toString(36).substr(2, 9),
      title: randomMsg.title,
      body: randomMsg.body,
      timestamp: Date.now(),
      read: false,
      type: 'achievement',
    };

    saveNotificationsToStorage([testLog, ...notifications]);
    triggerToast(randomMsg.title, randomMsg.body, 'achievement');
  };

  // Filter items matching layout criteria
  const activeHabits = habits.filter(h => !h.archived);
  const filteredHabits = activeHabits.filter(h => 
    activeCategoryFilter === 'All' ? true : h.category === activeCategoryFilter
  );

  return (
    <div className="min-h-screen bg-[#050505] text-white/90 flex flex-col justify-between selection:bg-white selection:text-black">
      
      {/* Dynamic Toast overlays right-hand side */}
      <div className="fixed bottom-5 right-5 z-[100] max-w-sm mt-4 space-y-3">
        {toasts.map(toast => (
          <div 
            key={toast.id} 
            className={`p-4 rounded-sm shadow-xl border flex items-start gap-3 transition-all duration-300 transform scale-100 animate-slide-in ${
              toast.type === 'achievement' 
                ? 'bg-black border-white/20 text-white/95'
                : toast.type === 'alert'
                  ? 'bg-black border-white/25 text-white/95'
                  : 'bg-black border-white/10 text-white/80'
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {toast.type === 'achievement' && <Award className="w-4 h-4 text-white" />}
              {toast.type === 'alert' && <Bell className="w-4 h-4 text-white animate-pulse" />}
              {toast.type === 'success' && <div className="w-4 h-4 rounded-none bg-white flex items-center justify-center text-black font-bold text-[9px]">✓</div>}
            </div>
            
            <div className="flex-1 space-y-0.5">
              <h5 className="font-sans font-semibold text-xs tracking-wide uppercase">{toast.title}</h5>
              <p className="font-serif italic text-[11px] leading-relaxed text-white/50">{toast.body}</p>
            </div>

            <button 
              onClick={() => closeToast(toast.id)} 
              className="text-white/40 hover:text-white transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Primary Header Segment */}
      <header className="border-b border-white/10 bg-[#050505]/80 backdrop-blur-md sticky top-0 z-40 px-4 py-5 md:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-4xl font-light tracking-tighter italic font-serif text-white">Habitus</h1>
              <p className="text-[10px] uppercase tracking-[0.3em] text-white/30 mt-1 flex items-center gap-2">
                <span>Precision Habit Architecture</span>
                <span className="inline-block w-1.5 h-1.5 rounded-none bg-white"></span>
              </p>
            </div>
          </div>

          {/* Quick utility controls */}
          <div className="flex items-center gap-3">
            <button
              id="btn-sound-toggle"
              onClick={() => {
                setSoundEffectsEnabled(!soundEffectsEnabled);
                triggerToast(
                  soundEffectsEnabled ? 'Sound Off' : 'Sound Restored',
                  soundEffectsEnabled ? 'High frequency synth chimes muted.' : 'Success and system notifications enabled.',
                  'success'
                );
              }}
              className={`px-3 py-1.5 rounded-sm border flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider transition cursor-pointer ${
                soundEffectsEnabled 
                  ? 'bg-white/5 border-white/15 text-white hover:bg-white/10' 
                  : 'bg-transparent border-white/5 text-white/30 hover:border-white/10'
              }`}
              title="Toggle audio interface synthesis on interaction"
            >
              <Volume2 className={`w-3.5 h-3.5 ${soundEffectsEnabled ? 'text-white' : 'text-white/30'}`} />
              <span>{soundEffectsEnabled ? 'CHIMES' : 'MUTED'}</span>
            </button>

            <button
              id="btn-demo-push-trigger font-serif"
              onClick={handleTriggerQuickDemoInfo}
              className="px-3.5 py-1.5 text-[10px] uppercase tracking-widest bg-white hover:bg-white/90 active:bg-white/80 text-black rounded-sm font-semibold transition flex items-center gap-1.5 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Dispatch Prompt</span>
            </button>
          </div>

        </div>
      </header>

      {/* Main Body Grid */}
      <main className="max-w-7xl mx-auto w-full px-4 py-6 md:px-8 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-7">
        
        {/* LEFT COMPANION: Playbook checklist & Editor Form (7/12 Cols) */}
        <section className="lg:col-span-7 space-y-6">
          
          {/* Calendar Day Picker Console */}
          <div className="bg-transparent border border-white/5 rounded-sm p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
            
            <div className="flex items-center gap-1">
              <button 
                id="btn-day-prev"
                onClick={() => handleNavigateDays(-1)}
                className="p-1 px-2.5 hover:bg-white/5 rounded-sm text-white/40 hover:text-white transition cursor-pointer"
                title="Previous Day"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="px-3 text-center sm:text-left min-w-44 select-none">
                <div className="flex items-center gap-1.5 justify-center sm:justify-start">
                  <Calendar className="w-3.5 h-3.5 text-white/50" />
                  <span className="font-serif italic font-light text-base text-white/90">
                    {selectedDate === getLocalDateString() ? 'Today' : formatDateString(selectedDate)}
                  </span>
                </div>
                <span className="block font-mono text-[9px] uppercase tracking-wider text-white/30 mt-0.5">
                  {formatFullDateString(selectedDate)}
                </span>
              </div>

              <button 
                id="btn-day-next"
                onClick={() => handleNavigateDays(1)}
                className="p-1 px-2.5 hover:bg-white/5 rounded-sm text-white/40 hover:text-white transition cursor-pointer"
                title="Next Day"
                disabled={selectedDate === getLocalDateString()}
                style={{ opacity: selectedDate === getLocalDateString() ? 0.2 : 0.8 }}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Hop quickly back to Today */}
            {selectedDate !== getLocalDateString() && (
              <button
                id="btn-back-to-today"
                onClick={handleResetToToday}
                className="w-full sm:w-auto px-3 py-1.5 font-mono text-[9px] uppercase tracking-widest bg-white/[0.02] text-white/70 hover:bg-white/5 transition border border-white/10 rounded-sm cursor-pointer"
              >
                Today
              </button>
            )}

          </div>

          {/* Create/Edit Form Display anchor */}
          <div id="habit-entry-block-dock" className="transition-all duration-300">
            {showForm ? (
              <HabitForm 
                editHabit={editingHabit}
                onSubmit={handleFormSubmit}
                onCancel={() => {
                  setEditingHabit(null);
                  setShowForm(false);
                }}
              />
            ) : (
              <button
                id="btn-unveil-creator"
                onClick={() => setShowForm(true)}
                className="w-full py-4 px-4 bg-white/[0.01] hover:bg-white/[0.02] active:bg-white/[0.04] border border-white/10 hover:border-white/20 text-white/85 font-sans font-medium tracking-[0.15em] text-[10px] uppercase rounded-sm flex items-center justify-center gap-2.5 transition group cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 opacity-60 group-hover:scale-110 transition duration-300" />
                <span>Formulate Habit</span>
              </button>
            )}
          </div>

          {/* Active Ledger / Habits Directory */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-2">
                <span className="font-serif font-light text-xl italic text-white/90">Playbook Catalogue</span>
                <span className="bg-white/[0.02] border border-white/5 text-white/40 px-2 py-0.2 rounded-sm text-[9px] font-mono uppercase tracking-wider">
                  {filteredHabits.length} Active
                </span>
              </div>
              
              {/* Categories filters filter panel */}
              <div className="flex flex-wrap gap-1 bg-white/[0.01] p-1 border border-white/5 rounded-sm">
                {categories.map((catName) => {
                  const isCurMatch = activeCategoryFilter === catName;
                  return (
                    <button
                      key={catName}
                      onClick={() => setActiveCategoryFilter(catName)}
                      className={`px-2.5 py-1 rounded-sm text-[9px] uppercase tracking-wider transition cursor-pointer font-sans ${isCurMatch ? 'bg-white text-black font-semibold' : 'text-white/40 hover:text-white/85'}`}
                    >
                      {catName}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredHabits.length === 0 ? (
              <div className="bg-transparent border border-white/5 border-dashed rounded-sm py-16 px-6 text-center select-none">
                <Calendar className="w-6 h-6 text-white/20 mx-auto mb-3" />
                <h5 className="font-serif text-sm italic text-white/40">Ledger clear for "{activeCategoryFilter}"</h5>
                <p className="font-sans text-[11px] text-white/30 max-w-sm mx-auto mt-2 leading-relaxed">
                  {activeCategoryFilter === 'All' 
                    ? "Schedule regular routines by tapping Formulate Habit. All metrics scale across responsive days."
                    : "No records found matching this domain. Reset filters to preview historic items."}
                </p>
                {activeCategoryFilter !== 'All' && (
                  <button 
                    onClick={() => setActiveCategoryFilter('All')}
                    className="mt-4 text-[10px] uppercase tracking-wider text-white hover:underline transition cursor-pointer font-medium"
                  >
                    Clear Filter
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredHabits.map((habit) => (
                  <HabitCard 
                    key={habit.id}
                    habit={habit}
                    selectedDate={selectedDate}
                    onToggle={handleToggleHabit}
                    onEdit={handleEditInitiate}
                    onDelete={handleDeleteHabit}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Core Science tip */}
          <div className="bg-white/[0.01] border border-white/5 rounded-sm p-5 flex gap-3.5 select-none hover:border-white/10 transition-colors">
            <Info className="w-5 h-5 text-white/45 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs leading-relaxed">
              <span className="font-sans text-[10px] uppercase tracking-[0.2em] text-white/40 block">Architecture Tip</span>
              <p className="text-white/50 text-[11px] font-serif italic leading-relaxed text-justify">
                Leverage <strong>&ldquo;Habit Stacking&rdquo;</strong> to quickly cement trackers. Chain a newly formulated action directly after an established task (e.g., <em>&ldquo;Immediately after making morning tea, I sit down for 5 minutes of nasal mindfulness.&rdquo;</em>). This triggers faster automatic execution.
              </p>
            </div>
          </div>

        </section>

        {/* RIGHT PANELS: Visual analytics dashboard & Notifications (5/12 Cols) */}
        <aside className="lg:col-span-5 space-y-6">
          
          {/* Interactive visual stats panel */}
          <AnalyticsDashboard 
            habits={habits}
            selectedDate={selectedDate}
            onSelectDate={(newDate) => {
              setSelectedDate(newDate);
              triggerToast('Jumped to date', `Focus shifted to ${formatDateString(newDate)}.`, 'success');
            }}
          />

          {/* Notification hub setup widget panel */}
          <NotificationCenter 
            notifications={notifications}
            onClearLogs={handleClearLogs}
          />

        </aside>

      </main>

      {/* Standard Footer */}
      <footer className="border-t border-white/5 py-8 px-4 text-center text-white/30 bg-[#050505] mt-12">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-[9px] uppercase font-mono tracking-widest text-[#71717a]">
          <p>© 2026 Habitus. Deeply engineered for neurological consistency.</p>
          <div className="flex gap-4">
            <span>Neuroscience Coaligned</span>
            <span className="text-white">✓ Standalone Architecture</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
