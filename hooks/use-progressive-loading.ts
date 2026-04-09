import { useState, useEffect, useCallback } from "react";

/**
 * Decelerated progress curve for long-running operations.
 * Climbs quickly to ~80% at the midpoint, then decelerates toward 95%.
 * Call `finish()` when the real response resolves to snap to 100%.
 */
export function useProgressiveLoading(stages: string[], estimatedDuration = 75000) {
  const [progress, setProgress] = useState(0);
  const [currentStage, setCurrentStage] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [isActive, setIsActive] = useState(false);

  const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

  useEffect(() => {
    if (!isActive || isComplete) return;

    const start = Date.now();
    const cap = 95;

    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const t = Math.min(elapsed / estimatedDuration, 1);
      const eased = easeOutExpo(t) * cap;
      setProgress(eased);

      const stageIndex = Math.min(
        Math.floor((eased / cap) * stages.length),
        stages.length - 1,
      );
      setCurrentStage(stageIndex);
    }, 80);

    return () => clearInterval(interval);
  }, [isActive, isComplete, estimatedDuration, stages.length]);

  const start = useCallback(() => {
    setProgress(0);
    setCurrentStage(0);
    setIsComplete(false);
    setIsActive(true);
  }, []);

  const finish = useCallback(() => {
    setProgress(100);
    setIsComplete(true);
    setIsActive(false);
  }, []);

  const reset = useCallback(() => {
    setProgress(0);
    setCurrentStage(0);
    setIsComplete(false);
    setIsActive(false);
  }, []);

  return {
    progress,
    currentStage,
    currentMessage: stages[currentStage] ?? "",
    isComplete,
    isActive,
    start,
    finish,
    reset,
  };
}
