import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';

/** Starts a practice session and opens it. Omit exerciseIds for "Practice for me". */
export default function useStartSession() {
  const navigate = useNavigate();
  const { childId } = useApp();
  const [starting, setStarting] = useState(null);
  const [error, setError] = useState(null);

  const start = useCallback(
    async ({ exerciseIds, count, key = 'smart', from } = {}) => {
      if (starting) return;
      setStarting(key);
      setError(null);
      try {
        const session = await api.sessions.start({ childId, exerciseIds, count });
        navigate(`/practice/${session.id}`, { state: { from: from ?? '/home' } });
      } catch (e) {
        setError(e);
        setStarting(null);
      }
    },
    [childId, navigate, starting],
  );

  return { start, starting, error };
}
