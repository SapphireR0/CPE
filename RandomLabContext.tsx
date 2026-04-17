import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ThemeMode } from './theme';

export type ToolId = 'Dice' | 'Slot' | 'Wheel' | 'Pair' | 'Group';

export interface HistoryItem {
  id: string;
  tool: ToolId;
  summary: string;
  createdAt: string;
}

export interface SavedSet {
  id: string;
  tool: ToolId;
  name: string;
  createdAt: string;
  payload: any;
}

interface RandomLabContextValue {
  history: HistoryItem[];
  savedSets: SavedSet[];
  themeMode: ThemeMode;
  addHistory: (tool: ToolId, summary: string) => void;
  addSavedSet: (tool: ToolId, name: string, payload: any) => void;
  deleteSavedSet: (id: string) => void;
  clearHistory: () => void;
  clearAll: () => void;
  setThemeMode: (mode: ThemeMode) => void;
}

const HISTORY_KEY = 'randomlab_history_v1';
const SAVED_KEY = 'randomlab_saved_sets_v1';
const THEME_KEY = 'randomlab_theme_v1';

const RandomLabContext = createContext<RandomLabContextValue | undefined>(undefined);

function generateId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const RandomLabProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [savedSets, setSavedSets] = useState<SavedSet[]>([]);
  const [themeMode, setThemeModeState] = useState<ThemeMode>('light');

  useEffect(() => {
    (async () => {
      try {
        const [historyRaw, savedRaw, themeRaw] = await Promise.all([
          AsyncStorage.getItem(HISTORY_KEY),
          AsyncStorage.getItem(SAVED_KEY),
          AsyncStorage.getItem(THEME_KEY),
        ]);
        if (historyRaw) {
          setHistory(JSON.parse(historyRaw));
        }
        if (savedRaw) {
          setSavedSets(JSON.parse(savedRaw));
        }
        if (themeRaw === 'dark' || themeRaw === 'light') {
          setThemeModeState(themeRaw);
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history)).catch(() => {});
  }, [history]);

  useEffect(() => {
    AsyncStorage.setItem(SAVED_KEY, JSON.stringify(savedSets)).catch(() => {});
  }, [savedSets]);

  useEffect(() => {
    AsyncStorage.setItem(THEME_KEY, themeMode).catch(() => {});
  }, [themeMode]);

  const addHistory = (tool: ToolId, summary: string) => {
    const item: HistoryItem = {
      id: generateId(),
      tool,
      summary,
      createdAt: new Date().toISOString(),
    };
    setHistory((prev) => [item, ...prev]);
  };

  const addSavedSet = (tool: ToolId, name: string, payload: any) => {
    const item: SavedSet = {
      id: generateId(),
      tool,
      name,
      createdAt: new Date().toISOString(),
      payload,
    };
    setSavedSets((prev) => [item, ...prev]);
  };

  const deleteSavedSet = (id: string) => {
    setSavedSets((prev) => prev.filter((s) => s.id !== id));
  };

  const clearHistory = () => {
    setHistory([]);
  };

  const clearAll = () => {
    setHistory([]);
    setSavedSets([]);
  };

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
  };

  const value: RandomLabContextValue = {
    history,
    savedSets,
    themeMode,
    addHistory,
    addSavedSet,
    deleteSavedSet,
    clearHistory,
    clearAll,
    setThemeMode,
  };

  return <RandomLabContext.Provider value={value}>{children}</RandomLabContext.Provider>;
};

export function useRandomLab() {
  const ctx = useContext(RandomLabContext);
  if (!ctx) {
    throw new Error('useRandomLab must be used within RandomLabProvider');
  }
  return ctx;
}
