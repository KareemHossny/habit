/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Simple, elegant sound synthesizer using Web Audio API
// This represents zero dependencies and does not require active loading of media assets.
export function playNotificationSound() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    
    // First note (soft pure chime)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
    gain1.gain.setValueAtTime(0, ctx.currentTime);
    gain1.gain.linearRampToValueAtTime(0.15, ctx.currentTime + 0.05);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    
    osc1.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.5);
    
    // Second note (harmonic companion, slightly delayed)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(783.99, ctx.currentTime + 0.15); // G5
    gain2.gain.setValueAtTime(0, ctx.currentTime + 0.15);
    gain2.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.20);
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.60);
    
    osc2.start(ctx.currentTime + 0.15);
    osc2.stop(ctx.currentTime + 0.65);
  } catch (error) {
    console.warn('Web Audio playback blocked or not supported on this browser/interaction', error);
  }
}

// Success Chime - Played when a habit is completed!
export function playSuccessSound() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.type = 'triangle'; // Warmer, game-like tone
    osc.frequency.setValueAtTime(392.00, ctx.currentTime); // G4
    osc.frequency.exponentialRampToValueAtTime(523.25, ctx.currentTime + 0.12); // To C5
    osc.frequency.exponentialRampToValueAtTime(880.00, ctx.currentTime + 0.25); // To A5
    
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.45);
  } catch (error) {
    console.warn('Success sound blocked', error);
  }
}
