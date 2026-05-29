/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Bell, BellOff, Volume2, Sparkles, CheckCircle2 } from 'lucide-react';
import { requestNotificationPermission, triggerNativeNotification } from '../utils';
import { playNotificationSound } from '../audio';
import { NotificationLog } from '../types';

interface NotificationCenterProps {
  notifications: NotificationLog[];
  onClearLogs: () => void;
}

export function NotificationCenter({ notifications, onClearLogs }: NotificationCenterProps) {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [showIframeWarning, setShowIframeWarning] = useState(false);

  useEffect(() => {
    if ('Notification' in window) {
      setPermission(Notification.permission);
    }
  }, []);

  const handleRequestPermission = async () => {
    // Check if we are inside an iframe (AI Studio preview iframe is standard)
    const inIframe = window.self !== window.top;
    
    try {
      const result = await requestNotificationPermission();
      setPermission(result);
      if (result === 'denied' && inIframe) {
        setShowIframeWarning(true);
      }
    } catch (err) {
      console.warn('Notification permission request error:', err);
      if (inIframe) {
        setShowIframeWarning(true);
      }
    }
  };

  const handleTestChime = () => {
    playNotificationSound();
    
    // Attempt local native notification
    const success = triggerNativeNotification(
      '🔔 Habit Tracker Reminder',
      'You are doing great! This is a test push notification to remind you of your healthy rhythm.',
    );

    if (!success && permission === 'granted') {
      // Browsers state blocked or permission denied by framing
      setShowIframeWarning(true);
    }
  };

  return (
    <div id="notification-center-container" className="bg-transparent border border-white/5 rounded-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-white/50" />
          <h3 className="font-sans text-[10px] uppercase tracking-[0.2em] text-white/40">Dispatch Control</h3>
        </div>
        <div className="flex items-center gap-1.5 bg-white/[0.02] py-1 px-2.5 rounded-sm border border-white/5">
          <span className={`w-1.5 h-1.5 rounded-full ${permission === 'granted' ? 'bg-white' : 'bg-white/20 animate-pulse'}`}></span>
          <span className="font-mono text-[9px] uppercase tracking-wider text-white/30">
            {permission === 'granted' ? 'Enabled' : 'Default'}
          </span>
        </div>
      </div>

      <p className="font-serif text-xs italic text-white/40 mb-4 leading-relaxed">
        Receive browser push prompts when habits are scheduled. We maintain an in-app audio synthesizer and toast channel to alert you of daily metrics regardless of sandboxed frame constraints.
      </p>

      {permission !== 'granted' && (
        <button
          id="btn-request-notifications"
          onClick={handleRequestPermission}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 text-[10px] uppercase tracking-wider bg-white text-black hover:bg-white/90 rounded-sm font-semibold transition cursor-pointer mb-3"
        >
          <Bell className="w-3.5 h-3.5" />
          Authorize Alerts
        </button>
      )}

      {permission === 'granted' && (
        <div className="flex gap-2 mb-3">
          <button
            id="btn-test-chime"
            onClick={handleTestChime}
            className="flex-1 flex items-center justify-center gap-2 py-2 px-3 text-[10px] uppercase tracking-wider bg-white/[0.02] hover:bg-white/5 text-white/80 hover:text-white rounded-sm border border-white/10 font-semibold transition cursor-pointer"
          >
            <Bell className="w-3 h-3 text-white/60" />
            Dispatch Demo Alert
          </button>
          
          <button
            id="btn-sound-only"
            onClick={() => playNotificationSound()}
            className="flex items-center justify-center p-2 bg-white/[0.02] hover:bg-white/5 text-white/60 hover:text-white rounded-sm border border-white/10 transition cursor-pointer"
            title="Play sound synthesiser chime"
          >
            <Volume2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Helpful explanation when standard desktop notifications are restricted in iframes */}
      {showIframeWarning && (
        <div className="mb-4 p-3.5 bg-white/[0.02] border border-white/10 rounded-sm text-[11px] text-white/60 leading-relaxed font-serif italic">
          <div className="font-semibold font-sans uppercase tracking-wider text-[10px] text-white/80 flex items-center gap-1.5 mb-1 not-italic">
            <Sparkles className="w-3 h-3" />
            Sandbox Environment Note
          </div>
          Desktop notifications are frequently blocked by the browser inside sandbox iframes. We highly recommend clicking the **Open in New Tab** button in the upper right. We have enabled our high-precision **In-App Notification and Synth Alert Engine** in this iframe.
        </div>
      )}

      {/* Internal Notification Alerts log */}
      <div className="border-t border-white/5 pt-4 mt-2">
        <div className="flex items-center justify-between mb-3">
          <span className="font-sans text-[10px] uppercase tracking-[0.2em] text-white/30">Dispatch Ledger</span>
          {notifications.length > 0 && (
            <button
              onClick={onClearLogs}
              className="text-[9px] uppercase tracking-wider text-white/50 hover:text-white font-medium transition cursor-pointer"
            >
              Flush Logs
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="text-center py-4 text-white/20 text-[11px] font-serif italic">
            Ledger clear. Set reminders or log metrics to fire dispatches.
          </div>
        ) : (
          <div className="max-h-36 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
            {notifications.map((log) => (
              <div key={log.id} className="p-2.5 bg-white/[0.01] border border-white/5 rounded-sm text-[11px]">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-sans font-medium text-white/80 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-none bg-white"></span>
                    {log.title}
                  </div>
                  <span className="font-mono text-[9px] text-white/30">
                    {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-white/40 mt-0.5 leading-normal font-serif italic">{log.body}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
