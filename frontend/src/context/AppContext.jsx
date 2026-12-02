import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { translate } from '../lib/i18n';

const AppContext = createContext(null);

const CHILD_KEY = 'loro.childId';
const SETTINGS_KEY = 'loro.settings';
const DEFAULT_SETTINGS = { sound: true, music: true };

function readSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function AppProvider({ children }) {
  const [childId, setChildIdState] = useState(() => {
    // ?child=ID deep link (e.g. a bookmark per child) wins over the stored profile
    const fromUrl = Number(new URLSearchParams(window.location.search).get('child'));
    if (fromUrl > 0) {
      localStorage.setItem(CHILD_KEY, String(fromUrl));
      return fromUrl;
    }
    const raw = localStorage.getItem(CHILD_KEY);
    return raw ? Number(raw) : null;
  });
  const [child, setChild] = useState(null);
  const [childLoading, setChildLoading] = useState(Boolean(childId));
  const [settings, setSettings] = useState(readSettings);

  const setChildId = useCallback((id) => {
    if (id) localStorage.setItem(CHILD_KEY, String(id));
    else localStorage.removeItem(CHILD_KEY);
    setChildIdState(id);
    if (!id) setChild(null);
  }, []);

  const refreshChild = useCallback(async () => {
    if (!childId) return null;
    try {
      const c = await api.children.get(childId);
      setChild(c);
      return c;
    } catch (err) {
      if (err.status === 404) setChildId(null); // profile was removed
      return null;
    } finally {
      setChildLoading(false);
    }
  }, [childId, setChildId]);

  useEffect(() => {
    if (!childId) {
      setChildLoading(false);
      return;
    }
    setChildLoading(true);
    refreshChild();
  }, [childId, refreshChild]);

  const updateSettings = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const lang = child?.language ?? 'EN';
  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]);

  const value = useMemo(
    () => ({ childId, child, setChild, childLoading, setChildId, refreshChild, settings, updateSettings, lang, t }),
    [childId, child, childLoading, setChildId, refreshChild, settings, updateSettings, lang, t],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}
