import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { defaultProgress, recordAttempt } from '../lib/progress.js';
import { clearProgress, loadProgress, saveProgress } from '../lib/storage.js';

const ProgressContext = createContext(null);

export function ProgressProvider({ children }) {
  const [progress, setProgress] = useState(() => loadProgress());

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  /** Record a finished quiz; returns the result summary synchronously. */
  const record = useCallback(
    (attempt) => {
      const result = recordAttempt(progress, attempt);
      setProgress(result.progress);
      return result;
    },
    [progress],
  );

  const reset = useCallback(() => {
    clearProgress();
    setProgress(defaultProgress());
  }, []);

  const value = useMemo(() => ({ progress, record, reset }), [progress, record, reset]);
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside <ProgressProvider>');
  return ctx;
}
