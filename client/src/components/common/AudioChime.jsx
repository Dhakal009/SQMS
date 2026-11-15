import React from 'react';
import { BellRing } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';

let audioCtx = null;

// Synthesizes a dual-tone Web Audio API chime (587.33 Hz D5 -> 880 Hz A5)
export function playCallingChime() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;

    // First tone: 587.33 Hz (D5)
    const osc1 = audioCtx.createOscillator();
    const gain1 = audioCtx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0.3, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc1.connect(gain1);
    gain1.connect(audioCtx.destination);
    osc1.start(now);
    osc1.stop(now + 0.4);

    // Second tone: 880.00 Hz (A5)
    const osc2 = audioCtx.createOscillator();
    const gain2 = audioCtx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880.0, now + 0.18);
    gain2.gain.setValueAtTime(0.35, now + 0.18);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc2.connect(gain2);
    gain2.connect(audioCtx.destination);
    osc2.start(now + 0.18);
    osc2.stop(now + 0.7);
  } catch {
    // Ignore if browser blocks audio
  }
}

export default function AudioChime() {
  const { t, L } = useLanguage();

  return (
    <div className="tooltip tooltip-bottom" data-tip={L('Ring counter calling chime', 'काउन्टर घण्टी परीक्षण')}>
      <button
        type="button"
        onClick={playCallingChime}
        className="btn btn-sm btn-outline border-base-300 bg-base-100 hover:bg-base-200 text-base-content gap-1.5 rounded-lg font-semibold"
      >
        <BellRing className="size-4 text-primary" />
        <span>{t('Test Bell')}</span>
      </button>
    </div>
  );
}
