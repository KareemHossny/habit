/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sparkles, Library, Calendar, TrendingUp, HelpCircle } from 'lucide-react';
import { Habit, DailyStats, CategorySummary } from '../types';
import { formatDateString, formatFullDateString, getLastNDays, getLocalDateString } from '../utils';

interface AnalyticsDashboardProps {
  habits: Habit[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export function AnalyticsDashboard({ habits, selectedDate, onSelectDate }: AnalyticsDashboardProps) {
  const activeHabits = habits.filter(h => !h.archived);
  
  // 1. Calculations for selected day
  const habitsForSelectedDay = activeHabits;
  const completedForSelectedDay = habitsForSelectedDay.filter(h => h.history[selectedDate] === true);
  const totalForSelectedDay = habitsForSelectedDay.length;
  const completionRateSelectedDay = totalForSelectedDay > 0 
    ? Math.round((completedForSelectedDay.length / totalForSelectedDay) * 100) 
    : 0;

  // 2. Streaks calculation
  const maxActiveStreak = activeHabits.reduce((max, h) => Math.max(max, h.streak), 0);
  const maxHistoricStreak = activeHabits.reduce((max, h) => Math.max(max, h.maxStreak), 0);

  // 3. Category Summaries for selected day
  const categoriesMap: Record<string, { completed: number; total: number; color: string }> = {};
  
  activeHabits.forEach(h => {
    if (!categoriesMap[h.category]) {
      categoriesMap[h.category] = { completed: 0, total: 0, color: h.color };
    }
    categoriesMap[h.category].total++;
    if (h.history[selectedDate]) {
      categoriesMap[h.category].completed++;
    }
  });

  const categorySummaries: CategorySummary[] = Object.entries(categoriesMap).map(([category, info]) => ({
    category,
    ...info
  }));

  // 4. Last 7 Days Trend (for the trend line)
  const last7Days = getLastNDays(7, getLocalDateString());
  const trendData = last7Days.map(dateStr => {
    const historicalTotal = activeHabits.filter(h => h.createdAt <= new Date(dateStr).getTime()).length;
    const historicalCompleted = activeHabits.filter(h => h.history[dateStr] === true).length;
    const rate = historicalTotal > 0 ? (historicalCompleted / historicalTotal) * 100 : 0;
    return {
      date: dateStr,
      rate,
      completed: historicalCompleted,
      total: historicalTotal
    };
  });

  // Calculate coordinates for a 7-day trend SVG sparkline
  // Width: 280, Height: 80, padding: 10
  const chartWidth = 280;
  const chartHeight = 85;
  const paddingX = 15;
  const paddingY = 15;

  const points = trendData.map((d, index) => {
    const x = paddingX + (index * (chartWidth - 2 * paddingX)) / (trendData.length - 1);
    // Remember SVG y=0 is at top, so higher rate = lower y
    const y = chartHeight - paddingY - (d.rate * (chartHeight - 2 * paddingY)) / 100;
    return { x, y, data: d };
  });

  let polylinePoints = points.map(p => `${p.x},${p.y}`).join(' ');
  
  // Calculate Area coordinates (for background gradient fill)
  let areaPoints = '';
  if (points.length > 0) {
    areaPoints = `${points[0].x},${chartHeight - paddingY} ` + 
                 polylinePoints + 
                 ` ${points[points.length - 1].x},${chartHeight - paddingY}`;
  }

  // 5. 30-Day Grid (Calendar Heatmap)
  const last30Days = getLastNDays(30, getLocalDateString());
  
  const getGridColor = (dateStr: string) => {
    const dayTotal = activeHabits.filter(h => h.createdAt <= new Date(dateStr).getTime()).length;
    if (dayTotal === 0) return 'bg-white/5 border-white/5 text-white/20';
    
    const dayCompleted = activeHabits.filter(h => h.history[dateStr] === true).length;
    const pct = dayCompleted / dayTotal;
    
    if (pct === 0) return 'bg-white/5 border-white/5 text-white/30 hover:bg-white/10';
    if (pct <= 0.3) return 'bg-white/15 border-white/10 text-white/50 hover:bg-white/20';
    if (pct <= 0.6) return 'bg-white/35 border-white/20 text-white/80 hover:bg-white/40';
    if (pct <= 0.9) return 'bg-white/65 border-white/30 text-white hover:bg-white/70';
    return 'bg-white border-white text-black font-semibold hover:bg-white/95';
  };

  const getGridDetails = (dateStr: string) => {
    const dayCompleted = activeHabits.filter(h => h.history[dateStr] === true).length;
    const dayTotal = activeHabits.length;
    return `${dayCompleted}/${dayTotal} habits completed`;
  };

  return (
    <div id="analytics-dashboard-panel" className="space-y-6 select-none">
      
      {/* 1. Daily Summary Rings & Key Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        
        {/* Selected Day Circular Progress */}
        <div className="bg-transparent border border-white/5 rounded-sm p-6 flex flex-col items-center justify-center">
          <span className="font-sans text-[10px] uppercase tracking-[0.2em] text-white/40 mb-6 block self-start">
            Daily Intensity
          </span>
          
          <div className="relative w-44 h-44 flex items-center justify-center mb-4">
            <svg className="w-full h-full transform -rotate-90">
              {/* Back track */}
              <circle
                cx="88"
                cy="88"
                r="72"
                className="stroke-white/5 fill-transparent"
                strokeWidth="1.5"
              />
              {/* Foreground progress */}
              <circle
                cx="88"
                cy="88"
                r="72"
                className="stroke-white fill-transparent transition-all duration-700 ease-out"
                strokeWidth="2.5"
                strokeDasharray={`${2 * Math.PI * 72}`}
                strokeDashoffset={`${2 * Math.PI * 72 * (1 - completionRateSelectedDay / 100)}`}
                strokeLinecap="square"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-4xl font-extralight tracking-tighter text-white">{completionRateSelectedDay}%</span>
              <span className="block font-mono text-[9px] uppercase tracking-wider text-white/30 mt-0.5">
                {completedForSelectedDay.length}/{totalForSelectedDay} Completed
              </span>
            </div>
          </div>
          
          <span className="font-sans text-xs font-light text-white/50 text-center whitespace-nowrap">
            {selectedDate === getLocalDateString() ? "Consistency index for today" : formatDateString(selectedDate)}
          </span>
        </div>

        {/* Biometrics Block matching Design HTML */}
        <div className="bg-transparent border border-white/5 rounded-sm p-6 flex flex-col justify-between">
          <span className="font-sans text-[10px] uppercase tracking-[0.2em] text-white/40 mb-4 block">
            Persistence Index
          </span>
          
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="p-3.5 border border-white/5 rounded-sm">
              <p className="text-[8px] uppercase tracking-widest text-white/30">Active Streak</p>
              <p className="text-xl font-light mt-0.5 text-white/80">{maxActiveStreak} Days</p>
            </div>
            <div className="p-3.5 border border-white/5 rounded-sm">
              <p className="text-[8px] uppercase tracking-widest text-white/30">Peak Streak</p>
              <p className="text-xl font-light mt-0.5 text-white/85">{maxHistoricStreak} Days</p>
            </div>
            <div className="p-3.5 border border-white/5 rounded-sm">
              <p className="text-[8px] uppercase tracking-widest text-white/30">Completion</p>
              <p className="text-xl font-light mt-0.5 text-white/80">
                {Math.round((activeHabits.filter(h => h.history[getLocalDateString()]).length / Math.max(1, activeHabits.length)) * 100)}%
              </p>
            </div>
            <div className="p-3.5 border border-white/5 rounded-sm">
              <p className="text-[8px] uppercase tracking-widest text-white/30">Protocol state</p>
              <p className="text-[11px] font-mono uppercase tracking-wider mt-1 text-emerald-400">ACTIVE</p>
            </div>
          </div>

          <p className="font-serif text-[11px] italic text-white/40 leading-relaxed pt-2 border-t border-white/5">
            {maxActiveStreak >= 3 
              ? `Your consecutive ${maxActiveStreak}-day habit execution maintains neural baseline alignment.`
              : "Consecutive check-ins build automatic cognitive behaviors."}
          </p>
        </div>
      </div>

      {/* 2. 7-Day Trend Custom SVG Sparkline Chart */}
      <div className="bg-transparent border border-white/5 rounded-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-3.5 h-3.5 text-white/60" />
            <h4 className="font-sans text-[10px] uppercase tracking-[0.2em] text-white/40">Persistence Velocity</h4>
          </div>
          <span className="font-mono text-[9px] uppercase tracking-wider text-white/20">7d horizon</span>
        </div>

        <div className="relative w-full overflow-hidden flex flex-col justify-end bg-white/[0.01] border border-white/5 p-3 rounded-sm">
          <svg className="w-full" viewBox={`0 0 ${chartWidth} ${chartHeight}`} preserveAspectRatio="xMidYMid meet">
            <defs>
              <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="white" stopOpacity="0.08" />
                <stop offset="100%" stopColor="white" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Grid Helper horizontal lines */}
            <line x1="0" y1={paddingY} x2={chartWidth} y2={paddingY} stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
            <line x1="0" y1={chartHeight / 2} x2={chartWidth} y2={chartHeight / 2} stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
            <line x1="0" y1={chartHeight - paddingY} x2={chartWidth} y2={chartHeight - paddingY} stroke="rgba(255,255,255,0.03)" strokeWidth="1" />

            {/* Area under curve */}
            {points.length > 0 && (
              <polygon points={areaPoints} fill="url(#trendGradient)" />
            )}

            {/* Sparkline curve */}
            {points.length > 0 && (
              <polyline
                fill="none"
                stroke="white"
                strokeWidth="1.5"
                strokeLinecap="square"
                strokeLinejoin="miter"
                points={polylinePoints}
              />
            )}

            {/* Scatter dots */}
            {points.map((p, i) => (
              <g key={i} className="group cursor-pointer">
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="3.5"
                  className={`${p.data.date === selectedDate ? 'fill-white stroke-black' : 'fill-white/20 stroke-transparent'} stroke-1 transition-all`}
                  onClick={() => onSelectDate(p.data.date)}
                />
              </g>
            ))}
          </svg>

          {/* Spark labels */}
          <div className="flex justify-between px-1 mt-2.5 font-mono text-[9px] text-white/30 tracking-wide">
            {trendData.map((d, index) => (
              <button 
                key={index} 
                onClick={() => onSelectDate(d.date)}
                className={`hover:text-white uppercase transition ${d.date === selectedDate ? 'text-white font-medium' : ''}`}
              >
                {formatDateString(d.date)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. 30-Day Contribution Heatmap Grid (Beautiful Craft Indicator) */}
      <div className="bg-transparent border border-white/5 rounded-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-white/60" />
            <h4 className="font-sans text-[10px] uppercase tracking-[0.2em] text-white/40">Protocol Heatmap (30d)</h4>
          </div>
          <p className="font-mono text-[9px] uppercase tracking-wider text-white/30">Blocks</p>
        </div>

        <div className="bg-white/[0.01] p-4 rounded-sm border border-white/5">
          <div className="grid grid-cols-10 gap-2 justify-center">
            {last30Days.map((dateStr) => {
              const isSelected = dateStr === selectedDate;
              return (
                <button
                  key={dateStr}
                  onClick={() => onSelectDate(dateStr)}
                  className={`aspect-square w-full max-w-[28px] rounded-0 border text-[9px] flex items-center justify-center transition-all cursor-pointer ${getGridColor(dateStr)} ${isSelected ? 'ring-1 ring-white/60 scale-105 shadow-md' : 'border-white/5'}`}
                  title={`${formatDateString(dateStr)}: ${getGridDetails(dateStr)}`}
                >
                  {dateStr.split('-')[2]}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-3 mt-4 text-[8px] font-mono uppercase tracking-wider text-white/30">
            <span>Inactive</span>
            <div className="flex gap-1">
              <span className="w-2.5 h-2.5 bg-white/5 border border-white/5"></span>
              <span className="w-2.5 h-2.5 bg-white/15 border border-white/10"></span>
              <span className="w-2.5 h-2.5 bg-white/35 border border-white/20"></span>
              <span className="w-2.5 h-2.5 bg-white/65 border border-white/30"></span>
              <span className="w-2.5 h-2.5 bg-white border border-white"></span>
            </div>
            <span>Perfect</span>
          </div>
        </div>
      </div>

      {/* 4. Category Breakdown */}
      <div className="bg-transparent border border-white/5 rounded-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <Library className="w-3.5 h-3.5 text-white/60" />
          <h4 className="font-sans text-[10px] uppercase tracking-[0.2em] text-white/40">Domain Performance</h4>
        </div>

        {categorySummaries.length === 0 ? (
          <div className="text-center py-6 text-white/20 text-xs italic font-serif">
            No habits cataloged. Setup habits to formulate domain metrics.
          </div>
        ) : (
          <div className="space-y-4">
            {categorySummaries.map((catSpec) => {
              const rat = catSpec.total > 0 ? (catSpec.completed / catSpec.total) * 100 : 0;
              return (
                <div key={catSpec.category} className="space-y-1.5">
                  <div className="flex justify-between items-baseline text-xs">
                    <span className="font-sans font-light text-white/80">{catSpec.category}</span>
                    <span className="font-mono text-[10px] text-white/30 tracking-tight">
                      {catSpec.completed}/{catSpec.total} • {Math.round(rat)}%
                    </span>
                  </div>
                  <div className="w-full bg-white/5 h-1 rounded-none overflow-hidden">
                    <div 
                      className="h-full rounded-none bg-white transition-all duration-500"
                      style={{ 
                        width: `${rat}%`
                      }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
