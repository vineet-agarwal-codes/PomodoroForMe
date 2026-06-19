import { useEffect, useState } from 'react';
import './BreakOverlay.css';

const BREAK_SCHEDULE = [
  { at: 0,   text: 'Left and right neck rotations — gently rotate your head to the left.' },
  { at: 15,  text: 'Switch — now rotate your head to the right.' },
  { at: 30,  text: 'Up and down neck movements — slowly tilt your head up.' },
  { at: 45,  text: 'Switch — now bring your chin down toward your chest.' },
  { at: 60,  text: 'Clockwise neck rotations — slowly roll your head in a clockwise circle.' },
  { at: 75,  text: 'Switch — now rotate anti-clockwise.' },
  { at: 90,  text: 'Shoulder rotations — roll both shoulders clockwise.' },
  { at: 105, text: 'Switch — now roll your shoulders anti-clockwise.' },
  { at: 120, text: 'Great work. Stand up and walk to get some water. You have 3 minutes.' },
  { at: 240, text: 'Start heading back to your desk.' },
  { at: 275, text: 'Break ending in 25 seconds — take your seat.' },
];

const BREAK_DURATION = 5 * 60;
const MIN_REASON_CHARS = 100;

function BreakOverlay({
  timeLeft: externalTimeLeft,
  standalone = false,
  initialTimeLeft = BREAK_DURATION,
  maxFocusDuration = BREAK_DURATION,
  onSkipBreak,
}) {
  const [internalTimeLeft, setInternalTimeLeft] = useState(initialTimeLeft);
  const [showSkipForm, setShowSkipForm] = useState(false);
  const [reason, setReason] = useState('');
  const [focusInput, setFocusInput] = useState('');

  const timeLeft = standalone ? internalTimeLeft : externalTimeLeft;

  // Standalone countdown for Electron overlay windows
  useEffect(() => {
    if (!standalone) return;
    const interval = setInterval(() => {
      setInternalTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [standalone]);

  // Browser fallback: request + re-request fullscreen
  useEffect(() => {
    if (standalone) return;
    document.documentElement.requestFullscreen().catch(() => {});
    return () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  }, [standalone]);

  useEffect(() => {
    if (standalone) return;
    const handle = () => {
      if (!document.fullscreenElement) {
        setTimeout(() => document.documentElement.requestFullscreen().catch(() => {}), 400);
      }
    };
    document.addEventListener('fullscreenchange', handle);
    return () => document.removeEventListener('fullscreenchange', handle);
  }, [standalone]);

  const elapsed = initialTimeLeft - (standalone ? internalTimeLeft : (externalTimeLeft ?? initialTimeLeft));
  let currentCue = BREAK_SCHEDULE[0];
  for (const cue of BREAK_SCHEDULE) {
    if (elapsed >= cue.at) currentCue = cue;
  }

  const progress = Math.min(elapsed / BREAK_DURATION, 1);

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const maxFocusMinutes = maxFocusDuration / 60;
  const focusMinutes = parseFloat(focusInput);
  const focusSeconds = Math.round(focusMinutes * 60);
  const focusValid = !isNaN(focusMinutes) && focusMinutes > 0 && focusMinutes <= maxFocusMinutes;
  const reasonValid = reason.trim().length >= MIN_REASON_CHARS;
  const canSubmit = reasonValid && focusValid;

  function handleSkipSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    const payload = { reason: reason.trim(), focusDuration: focusSeconds };
    if (window.electronAPI) {
      window.electronAPI.skipBreak(payload);
    } else {
      onSkipBreak?.(payload);
    }
  }

  function handleCancelSkip() {
    setShowSkipForm(false);
    setReason('');
    setFocusInput('');
  }

  return (
    <div className="break-overlay">
      <div className="break-overlay-inner">
        <span className="break-overlay-label">Break Time</span>
        <div className="break-overlay-timer">{formatTime(timeLeft)}</div>

        <div className="break-overlay-progress-track">
          <div
            className="break-overlay-progress-fill"
            style={{ width: `${progress * 100}%` }}
          />
        </div>

        <p className="break-overlay-cue">{currentCue.text}</p>

        {!showSkipForm && (
          <button className="skip-trigger" onClick={() => setShowSkipForm(true)}>
            Emergency Exit
          </button>
        )}

        {showSkipForm && (
          <form className="skip-form" onSubmit={handleSkipSubmit}>
            <label className="skip-form-label">
              Why do you need to skip? ({reason.trim().length}/{MIN_REASON_CHARS} min)
            </label>
            <textarea
              className="skip-form-textarea"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describe the reason..."
              rows={3}
              autoFocus
            />
            <label className="skip-form-label">
              Resume focus for how long? (max {maxFocusMinutes} min)
            </label>
            <input
              className="skip-form-input"
              type="number"
              min={0.5}
              max={maxFocusMinutes}
              step={0.5}
              value={focusInput}
              onChange={(e) => setFocusInput(e.target.value)}
              placeholder={`minutes, up to ${maxFocusMinutes}`}
            />
            <div className="skip-form-actions">
              <button type="button" className="skip-cancel" onClick={handleCancelSkip}>
                Cancel
              </button>
              <button type="submit" className="skip-submit" disabled={!canSubmit}>
                Skip Break
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default BreakOverlay;
