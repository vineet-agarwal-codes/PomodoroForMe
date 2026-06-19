import { useState, useEffect, useRef } from 'react';
import './App.css';
import PomodoroTimer from './components/PomodoroTimer';
import BreakOverlay from './components/BreakOverlay';
import useTing from './hooks/useTing';
import useBreakAudio from './hooks/useBreakAudio';

const FOCUS_DURATION = 25 * 60;
const BREAK_DURATION = 5 * 60;

function App() {
  const [timeLeft, setTimeLeft] = useState(FOCUS_DURATION);
  const [isRunning, setIsRunning] = useState(false);
  const [phase, setPhase] = useState('focus');
  const [sessions, setSessions] = useState(0);

  const { playTing } = useTing();
  useBreakAudio(phase, timeLeft, isRunning);

  const startTimeRef = useRef(null);
  const remainingRef = useRef(FOCUS_DURATION);
  const phaseRef = useRef('focus');

  const handleSkipBreak = ({ focusDuration }) => {
    setIsRunning(false);
    setPhase('focus');
    setTimeLeft(focusDuration);
    remainingRef.current = focusDuration;
    startTimeRef.current = null;
    setTimeout(() => {
      remainingRef.current = focusDuration;
      setIsRunning(true);
    }, 50);
  };

  useEffect(() => {
    window.electronAPI?.notifyPhase(phase, timeLeft, FOCUS_DURATION);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => {
    if (!window.electronAPI) return;
    window.electronAPI.onSkipBreak(handleSkipBreak);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Keep phaseRef in sync with phase state
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    if (!isRunning) return;

    // Record the real-world time when we start/resume
    startTimeRef.current = Date.now();

    const timer = setInterval(() => {
      // Guard against a stray tick that lands after handleReset cleared startTimeRef
      // but before the effect cleanup ran.
      if (startTimeRef.current === null) return;

      // How many seconds have passed in the real world?
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);

      // Remaining = whatever was left when we started - real elapsed time
      const newTimeLeft = remainingRef.current - elapsed;

      if (newTimeLeft <= 0) {
        // Phase finished — roll over into the next phase. The interval keeps
        // ticking; we just reset the "start" reference and remaining budget so
        // the next tick computes elapsed from this moment.
        playTing();

        if (phaseRef.current === 'focus') {
          setSessions(prev => prev + 1);
          setPhase('break');
          setTimeLeft(BREAK_DURATION);
          remainingRef.current = BREAK_DURATION;
        } else {
          setPhase('focus');
          setTimeLeft(FOCUS_DURATION);
          remainingRef.current = FOCUS_DURATION;
        }

        // Restart the clock for the new phase
        startTimeRef.current = Date.now();
      } else {
        setTimeLeft(newTimeLeft);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, playTing]);

  const handleStart = () => {
    // Save how much time is left right now before starting
    remainingRef.current = timeLeft;
    setIsRunning(true);
  };

  const handlePause = () => {
    // Save exactly how much time is left at the moment of pause
    remainingRef.current = timeLeft;
    setIsRunning(false);
  };

  const handleReset = () => {
    setIsRunning(false);
    setPhase('focus');
    setTimeLeft(FOCUS_DURATION);
    remainingRef.current = FOCUS_DURATION;
    startTimeRef.current = null;
  };

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return (
      String(h).padStart(2, '0') + ':' +
      String(m).padStart(2, '0') + ':' +
      String(s).padStart(2, '0')
    );
  };

  return (
    <>
      {phase === 'break' && (
        <BreakOverlay
          timeLeft={timeLeft}
          maxFocusDuration={FOCUS_DURATION}
          onSkipBreak={handleSkipBreak}
        />
      )}
      <PomodoroTimer
      timeDisplay={formatTime(timeLeft)}
      timeLeft={timeLeft}
      totalDuration={phase === 'focus' ? FOCUS_DURATION : BREAK_DURATION}
      phase={phase}
      isRunning={isRunning}
      sessions={sessions}
      onStart={handleStart}
      onPause={handlePause}
      onReset={handleReset}
    />
    </>
  );
}

export default App;