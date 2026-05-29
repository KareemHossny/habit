/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Habit {
  id: string;
  name: string;
  description: string;
  category: string; // e.g., 'Health', 'Finance', 'Mindfulness', 'Learning', 'Work', 'Social'
  frequency: 'daily' | 'weekly';
  createdAt: number;
  archived: boolean;
  streak: number;
  maxStreak: number;
  color: string; // Hex code or Tailwind color descriptor (e.g. 'emerald', 'sky', etc)
  icon: string; // Lucide icon identifier
  history: Record<string, boolean>; // key is 'YYYY-MM-DD', value is completion status
  reminderTime?: string; // 'HH:MM'
  reminderEnabled: boolean;
}

export interface NotificationLog {
  id: string;
  title: string;
  body: string;
  timestamp: number;
  read: boolean;
  type: 'reminder' | 'streak' | 'achievement' | 'alert';
}

export interface DailyStats {
  date: string; // 'YYYY-MM-DD'
  completed: number;
  total: number;
  rate: number; // percentage
}

export interface CategorySummary {
  category: string;
  completed: number;
  total: number;
  color: string;
}
