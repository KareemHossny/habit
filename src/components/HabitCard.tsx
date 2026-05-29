/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  Droplet, 
  Heart, 
  Activity, 
  BookOpen, 
  DollarSign, 
  Flame, 
  Check, 
  Trash2, 
  Clock, 
  Edit3, 
  Smile, 
  Bookmark 
} from 'lucide-react';
import { Habit } from '../types';
import { playSuccessSound } from '../audio';

interface HabitCardProps {
  key?: React.Key;
  habit: Habit;
  selectedDate: string;
  onToggle: (habitId: string, date: string) => void;
  onEdit: (habit: Habit) => void;
  onDelete: (habitId: string) => void;
}

// Statically resolves Lucide Icon Components for complete compilation reliability
export function getHabitIcon(iconName: string, classNameString: string = "w-4 h-4") {
  switch (iconName) {
    case 'Droplet':
      return <Droplet className={classNameString} />;
    case 'Heart':
      return <Heart className={classNameString} />;
    case 'Activity':
      return <Activity className={classNameString} />;
    case 'BookOpen':
      return <BookOpen className={classNameString} />;
    case 'DollarSign':
      return <DollarSign className={classNameString} />;
    case 'Smile':
      return <Smile className={classNameString} />;
    default:
      return <Bookmark className={classNameString} />;
  }
}

export function HabitCard({ habit, selectedDate, onToggle, onEdit, onDelete }: HabitCardProps) {
  const isCompleted = habit.history[selectedDate] === true;

  const handleToggleClick = () => {
    // If we're newly completing it, play the success chime!
    if (!isCompleted) {
      playSuccessSound();
    }
    onToggle(habit.id, selectedDate);
  };

  return (
    <div 
      id={`habit-card-${habit.id}`}
      className={`group relative overflow-hidden transition-all duration-300 rounded-sm p-4 border ${
        isCompleted 
          ? 'border-white/10 bg-white/[0.02]' 
          : 'border-white/5 bg-transparent hover:bg-white/[0.01]'
      }`}
      style={{ borderLeftWidth: '3px', borderLeftColor: habit.color || 'rgba(255, 255, 255, 0.4)' }}
    >
      <div className="flex items-start justify-between gap-3">
        {/* Checkbox circle & Content info */}
        <div className="flex items-start gap-3.5 flex-1">
          <button
            id={`btn-toggle-habit-${habit.id}`}
            onClick={handleToggleClick}
            className={`w-5.5 h-5.5 mt-0.5 rounded-sm border flex items-center justify-center cursor-pointer transition-all ${
              isCompleted 
                ? 'bg-white border-white text-black scale-100' 
                : 'border-white/25 hover:border-white text-transparent'
            }`}
          >
            <Check className="w-3 h-3 stroke-[3px]" />
          </button>

          <div className="space-y-1 select-none flex-1">
            <div className="flex flex-wrap items-baseline gap-2">
              <h4 className={`font-sans font-light text-base leading-tight transition-all duration-300 ${
                isCompleted ? 'text-white/30 line-through' : 'text-white/90'
              }`}>
                {habit.name}
              </h4>
              
              {/* Category tag */}
              <span 
                className="font-sans font-light text-[9px] uppercase tracking-[0.1em] px-2 py-0.2 rounded-sm border text-white/40"
                style={{ 
                  borderColor: 'rgba(255, 255, 255, 0.1)', 
                  backgroundColor: 'rgba(255, 255, 255, 0.02)'
                }}
              >
                {habit.category}
              </span>

              {/* Streak tag with fire logo inside */}
              {habit.streak > 0 && (
                <div className="flex items-center gap-0.5 bg-white/5 border border-white/10 text-white/80 px-1.5 py-0.2 rounded-sm text-[9px] font-mono uppercase tracking-[0.05em]">
                  <Flame className="w-2.5 h-2.5 fill-white stroke-none" />
                  <span>{habit.streak}d streak</span>
                </div>
              )}
            </div>

            <p className={`font-serif text-xs italic leading-relaxed transition-colors ${
              isCompleted ? 'text-white/20' : 'text-white/50'
            }`}>
              {habit.description}
            </p>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1.5">
              {/* Icon map */}
              <div 
                className="flex items-center gap-1.5 text-[9px] uppercase tracking-wider font-mono text-white/40"
              >
                {getHabitIcon(habit.icon, "w-3 h-3 opacity-60")}
                <span>{habit.frequency}</span>
              </div>

              {/* Reminder label if active */}
              {habit.reminderTime && (
                <div className={`flex items-center gap-1 text-[9px] font-mono uppercase tracking-wider ${
                  habit.reminderEnabled ? 'text-white/60' : 'text-white/20'
                }`}>
                  <Clock className="w-3 h-3 opacity-60" />
                  <span>{habit.reminderTime}</span>
                  {!habit.reminderEnabled && <span className="text-[8px] italic tracking-normal">(Muted)</span>}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick action tools */}
        <div className="flex items-center gap-1 opacity-10 group-hover:opacity-85 transition duration-200 shrink-0">
          <button
            id={`btn-edit-habit-${habit.id}`}
            onClick={() => onEdit(habit)}
            className="p-1.5 text-white/40 hover:text-white rounded-sm hover:bg-white/5 transition cursor-pointer"
            title="Edit habit constraints"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
          
          <button
            id={`btn-delete-habit-${habit.id}`}
            onClick={() => onDelete(habit.id)}
            className="p-1.5 text-white/40 hover:text-white rounded-sm hover:bg-white/5 transition cursor-pointer"
            title="Purge Habit"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
