/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Plus, X, Check, Droplet, Heart, Activity, BookOpen, DollarSign, Smile } from 'lucide-react';
import { Habit } from '../types';

interface HabitFormProps {
  editHabit?: Habit | null;
  onSubmit: (habitData: Omit<Habit, 'id' | 'createdAt' | 'streak' | 'maxStreak' | 'history'>) => void;
  onCancel: () => void;
}

const CATEGORY_PRESETS = [
  'Health', 'Mindfulness', 'Learning', 'Finance', 'Work', 'Social'
];

const COLOR_PRESETS = [
  { hex: '#10b981', label: 'Emerald' },
  { hex: '#8b5cf6', label: 'Violet' },
  { hex: '#f43f5e', label: 'Rose' },
  { hex: '#0ea5e9', label: 'Sky' },
  { hex: '#f59e0b', label: 'Amber' },
  { hex: '#ec4899', label: 'Fuchsia' }
];

const ICON_PRESETS = [
  { name: 'Droplet', component: Droplet, label: 'Hydration' },
  { name: 'Heart', component: Heart, label: 'Serenity / Self Care' },
  { name: 'Activity', component: Activity, label: 'Gym / Fitness' },
  { name: 'BookOpen', component: BookOpen, label: 'Reading / Learn' },
  { name: 'DollarSign', component: DollarSign, label: 'Wealth / Audit' },
  { name: 'Smile', component: Smile, label: 'Mood / Social' }
];

export function HabitForm({ editHabit, onSubmit, onCancel }: HabitFormProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Health');
  const [frequency, setFrequency] = useState<'daily' | 'weekly'>('daily');
  const [color, setColor] = useState('#10b981'); // default emerald
  const [icon, setIcon] = useState('Droplet');
  
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('08:00');

  useEffect(() => {
    if (editHabit) {
      setName(editHabit.name);
      setDescription(editHabit.description);
      setCategory(editHabit.category);
      setFrequency(editHabit.frequency);
      setColor(editHabit.color);
      setIcon(editHabit.icon);
      setReminderEnabled(editHabit.reminderEnabled);
      setReminderTime(editHabit.reminderTime || '08:00');
    } else {
      // Clear inputs for fresh additions
      setName('');
      setDescription('');
      setCategory('Health');
      setFrequency('daily');
      setColor('#10b981');
      setIcon('Droplet');
      setReminderEnabled(false);
      setReminderTime('08:00');
    }
  }, [editHabit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSubmit({
      name: name.trim(),
      description: description.trim(),
      category,
      frequency,
      archived: false,
      color,
      icon,
      reminderEnabled,
      reminderTime: reminderEnabled ? reminderTime : undefined,
    });
  };

  return (
    <div id="habit-creator-form-panel" className="bg-transparent border border-white/5 rounded-sm p-6">
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-sans text-[10px] uppercase tracking-[0.2em] text-white/40">
          {editHabit ? 'Modify Habit Parameters' : 'Formulate New Habit'}
        </h3>
        <button 
          onClick={onCancel}
          className="p-1 rounded-sm hover:bg-white/5 text-white/40 hover:text-white transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-xs font-sans">
        {/* Name input */}
        <div className="space-y-1.5">
          <label htmlFor="habit-input-name" className="block text-[9px] uppercase tracking-wider text-white/40">Habit Name</label>
          <input
            id="habit-input-name"
            type="text"
            required
            placeholder="e.g. Morning Breathwork, Hydration, Archival Read"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-[#040404] border border-white/10 focus:border-white rounded-sm px-3 py-2 text-white outline-none transition uppercase tracking-wide text-xs"
          />
        </div>

        {/* Description input */}
        <div className="space-y-1.5">
          <label htmlFor="habit-input-desc" className="block text-[9px] uppercase tracking-wider text-white/40">Description</label>
          <textarea
            id="habit-input-desc"
            placeholder="Focus targets, context cues and physical cues."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="w-full bg-[#040404] border border-white/10 focus:border-white rounded-sm px-3 py-2 text-white outline-none transition resize-none leading-relaxed font-serif italic text-xs text-white/70"
          />
        </div>

        {/* Category & Frequency row */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="habit-input-cat" className="block text-[9px] uppercase tracking-wider text-white/40">Category Tag</label>
            <select
              id="habit-input-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-[#040404] border border-white/10 focus:border-white rounded-sm px-2 py-2 text-white outline-none transition"
            >
              {CATEGORY_PRESETS.map(cat => (
                <option key={cat} value={cat} className="bg-black text-white">{cat}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="habit-input-frequency" className="block text-[9px] uppercase tracking-wider text-white/40">Frequency</label>
            <div className="grid grid-cols-2 bg-[#040404] border border-white/10 rounded-sm p-0.5">
              <button
                id="btn-freq-daily"
                type="button"
                onClick={() => setFrequency('daily')}
                className={`py-1.5 text-[9px] uppercase tracking-widest font-semibold rounded-sm transition cursor-pointer ${frequency === 'daily' ? 'bg-white text-black' : 'text-white/40 hover:text-white/80'}`}
              >
                Daily
              </button>
              <button
                id="btn-freq-weekly"
                type="button"
                onClick={() => setFrequency('weekly')}
                className={`py-1.5 text-[9px] uppercase tracking-widest font-semibold rounded-sm transition cursor-pointer ${frequency === 'weekly' ? 'bg-white text-black' : 'text-white/40 hover:text-white/80'}`}
              >
                Weekly
              </button>
            </div>
          </div>
        </div>

        {/* Color Palette Choices */}
        <div className="space-y-1.5">
          <span className="block text-[9px] uppercase tracking-wider text-white/40">Aesthetic Palette Marker</span>
          <div className="flex flex-wrap gap-2.5 pt-0.5">
            {COLOR_PRESETS.map((colorItem) => {
              const belongs = color === colorItem.hex;
              return (
                <button
                  key={colorItem.hex}
                  type="button"
                  onClick={() => setColor(colorItem.hex)}
                  className="w-5.5 h-5.5 rounded-sm cursor-pointer transition flex items-center justify-center hover:opacity-100 opacity-60 active:scale-95"
                  style={{ backgroundColor: colorItem.hex, border: belongs ? '1.5px solid white' : 'none' }}
                  title={colorItem.label}
                >
                  {belongs && <Check className="w-3 h-3 text-white stroke-[3.5px]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Character Icon Choice */}
        <div className="space-y-1.5">
          <span className="block text-[9px] uppercase tracking-wider text-white/40">Lucide Vector Emblem</span>
          <div className="grid grid-cols-6 gap-2">
            {ICON_PRESETS.map((iconItem) => {
              const IconComp = iconItem.component;
              const isSelected = icon === iconItem.name;
              return (
                <button
                  key={iconItem.name}
                  type="button"
                  onClick={() => setIcon(iconItem.name)}
                  className={`p-2 rounded-sm border flex items-center justify-center transition cursor-pointer hover:border-white/40 ${
                    isSelected ? 'bg-white/10 border-white text-white' : 'bg-[#040404] border-white/10 text-white/30'
                  }`}
                  title={iconItem.label}
                >
                  <IconComp className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Time Reminder scheduler */}
        <div className="border-t border-white/5 pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="block text-[9px] uppercase tracking-wider text-white/45">Set Push Notification Reminder</span>
            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                id="chk-reminder-enabled"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-8 h-4 bg-white/15 rounded-sm peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-sm after:h-3 after:w-4 after:transition-all peer-checked:bg-white/80"></div>
            </label>
          </div>

          {reminderEnabled && (
            <div className="flex items-center gap-3 bg-white/[0.01] p-2.5 rounded-sm border border-white/5">
              <label htmlFor="input-reminder-time" className="font-mono text-[9px] text-white/40 uppercase tracking-widest block shrink-0">Daily Timing</label>
              <input
                id="input-reminder-time"
                type="time"
                required
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="bg-[#040404] border border-white/10 rounded-sm px-2.5 py-1 text-white font-mono text-xs focus:border-white outline-none text-center"
              />
            </div>
          )}
        </div>

        {/* Action Panel items */}
        <div className="flex gap-2 justify-end pt-3 border-t border-white/5">
          <button
            id="btn-cancel-form"
            type="button"
            onClick={onCancel}
            className="px-3.5 py-1.5 text-[10px] uppercase tracking-wider bg-transparent hover:bg-white/5 text-white/60 rounded-sm border border-white/10 font-bold transition cursor-pointer"
          >
            Cancel
          </button>
          
          <button
            id="btn-submit-form"
            type="submit"
            className="px-4 py-1.5 text-[10px] uppercase tracking-wider bg-white text-black font-semibold rounded-sm transition cursor-pointer"
          >
            {editHabit ? 'Save Settings' : 'Initialize'}
          </button>
        </div>
      </form>
    </div>
  );
}
