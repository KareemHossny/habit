/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Habit, NotificationLog } from './types';

// Get a date string in YYYY-MM-DD format (local time zone)
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Parse a date string YYYY-MM-DD back into a label like "May 29"
export function formatDateString(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// Format date string to full description (e.g. "Friday, May 29, 2026")
export function formatFullDateString(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

// Generate an array of YYYY-MM-DD date strings for the last N days (inclusive, in order)
export function getLastNDays(n: number, todayStr: string = getLocalDateString()): string[] {
  const dates: string[] = [];
  const [year, month, day] = todayStr.split('-').map(Number);
  
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, day);
    d.setDate(d.getDate() - i);
    dates.push(getLocalDateString(d));
  }
  return dates;
}

// Calculate the current consecutive streak for a habit
// A streak is maintained if completed yesterday or today.
export function calculateStreak(history: Record<string, boolean>, todayStr: string): number {
  let streak = 0;
  const today = new Date(todayStr);
  let checkDateStr = todayStr;
  
  // If completed today, count it and start scanning backwards
  if (history[checkDateStr]) {
    streak++;
    
    // Scan backward day by day
    while (true) {
      const d = new Date(checkDateStr);
      d.setDate(d.getDate() - 1);
      const prevDateStr = getLocalDateString(d);
      if (history[prevDateStr]) {
        streak++;
        checkDateStr = prevDateStr;
      } else {
        break;
      }
    }
  } else {
    // If not completed today, check if completed yesterday to maintain the streak
    const d = new Date(todayStr);
    d.setDate(d.getDate() - 1);
    const yesterdayDateStr = getLocalDateString(d);
    
    if (history[yesterdayDateStr]) {
      streak++;
      checkDateStr = yesterdayDateStr;
      
      // Keep scanning backward
      while (true) {
        const nextD = new Date(checkDateStr);
        nextD.setDate(nextD.getDate() - 1);
        const prevDateStr = getLocalDateString(nextD);
        if (history[prevDateStr]) {
          streak++;
          checkDateStr = prevDateStr;
        } else {
          break;
        }
      }
    }
  }
  
  return streak;
}

// Calculate longest streak historically
export function calculateMaxStreak(history: Record<string, boolean>, orderOfDates: string[]): number {
  let maxStreak = 0;
  let current = 0;
  
  for (const date of orderOfDates) {
    if (history[date]) {
      current++;
      if (current > maxStreak) {
        maxStreak = current;
      }
    } else {
      current = 0;
    }
  }
  
  return maxStreak;
}

// Request permission for push notifications
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) {
    return 'denied';
  }
  
  try {
    const permission = await Notification.requestPermission();
    return permission;
  } catch (error) {
    // Some older browsers might use callback structure rather than returning a Promise
    return new Promise((resolve) => {
      Notification.requestPermission((permission) => {
        resolve(permission);
      });
    });
  }
}

// Deliver native web notification
export function triggerNativeNotification(title: string, body: string, iconUrl?: string) {
  if (!('Notification' in window)) return false;
  
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, {
        body,
        icon: iconUrl || '/favicon.ico',
        tag: 'habit-tracker-reminder',
      });
      return true;
    } catch (e) {
      console.warn('Native notification failed, service worker fallback might be needed or ignored inside sandboxed iframe', e);
      return false;
    }
  }
  return false;
}

// Seed beautiful, rich pre-filled mock habits (last 30 days) so that the user immediately has data to gaze upon!
export function getSeedHabits(): Habit[] {
  const todayStr = getLocalDateString();
  const last30Days = getLastNDays(30, todayStr);
  
  const seedHabits: Omit<Habit, 'history' | 'streak' | 'maxStreak'>[] = [
    {
      id: 'seed-water',
      name: 'Hydrate (8 Glasses)',
      description: 'Drink 2.5L of mineral water throughout the day to support brain function and general metabolic rate.',
      category: 'Health',
      frequency: 'daily',
      createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
      archived: false,
      color: '#10b981', // emerald
      icon: 'Droplet',
      reminderTime: '10:00',
      reminderEnabled: true,
    },
    {
      id: 'seed-meditate',
      name: 'Morning Mindfulness',
      description: 'Complete a 10-minute sit centering on slow nasal breathing to steady the mind.',
      category: 'Mindfulness',
      frequency: 'daily',
      createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
      archived: false,
      color: '#8b5cf6', // purple
      icon: 'Heart',
      reminderTime: '08:00',
      reminderEnabled: true,
    },
    {
      id: 'seed-exercise',
      name: 'Physical Activity / Gym',
      description: 'A 45-minute anaerobic or aerobic session (running, walking, or weight lifting).',
      category: 'Health',
      frequency: 'daily',
      createdAt: Date.now() - 25 * 24 * 60 * 60 * 1000,
      archived: false,
      color: '#f43f5e', // rose
      icon: 'Activity',
      reminderTime: '18:00',
      reminderEnabled: false,
    },
    {
      id: 'seed-read',
      name: 'Read 10 Pages',
      description: 'Read informative non-fiction or quality fiction before switching off devices for bed.',
      category: 'Learning',
      frequency: 'daily',
      createdAt: Date.now() - 20 * 24 * 60 * 60 * 1000,
      archived: false,
      color: '#0ea5e9', // sky
      icon: 'BookOpen',
      reminderTime: '21:30',
      reminderEnabled: true,
    },
    {
      id: 'seed-budget',
      name: 'Audit Expenditures',
      description: 'Log any outgoing transactions into spreadsheet and categorize items.',
      category: 'Finance',
      frequency: 'daily',
      createdAt: Date.now() - 15 * 24 * 60 * 60 * 1000,
      archived: false,
      color: '#f59e0b', // amber
      icon: 'DollarSign',
      reminderTime: '20:00',
      reminderEnabled: false,
    }
  ];

  // Fill in histories with realistic randomly controlled distributions representing realistic gaps, streaks and misses
  return seedHabits.map(sh => {
    const history: Record<string, boolean> = {};
    let currentCompletes = 0;
    
    // Seed probability distribution
    let pct = 0.5;
    if (sh.id === 'seed-water') pct = 0.85;
    if (sh.id === 'seed-meditate') pct = 0.65;
    if (sh.id === 'seed-exercise') pct = 0.50;
    if (sh.id === 'seed-read') pct = 0.70;
    if (sh.id === 'seed-budget') pct = 0.40;
    
    last30Days.forEach((dateStr, index) => {
      // Keep today incomplete by default, except water is 50% chance, to let user click today
      if (dateStr === todayStr) {
        history[dateStr] = Math.random() < 0.3;
        return;
      }
      
      // High streak generation simulation
      // If we completed previous, slightly higher chance to maintain
      const isPrevComplete = index > 0 ? history[last30Days[index - 1]] : false;
      const finalPct = isPrevComplete ? Math.min(pct + 0.15, 0.95) : Math.max(pct - 0.1, 0.2);
      
      history[dateStr] = Math.random() < finalPct;
    });

    const streak = calculateStreak(history, todayStr);
    const maxStreak = calculateMaxStreak(history, last30Days);

    return {
      ...sh,
      history,
      streak,
      maxStreak,
    };
  });
}
