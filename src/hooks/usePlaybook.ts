import { createContext, createElement, useCallback, useContext, useEffect, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { PlaybookSetup } from '../types/playbook';
import { deleteSetup, getAllSetups, saveSetup } from '../db/playbookRepository';

function usePlaybookStore() {
  const [setups, setSetups] = useState<PlaybookSetup[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshSetups = useCallback(async () => {
    try {
      setLoading(true);
      const list = await getAllSetups();
      setSetups(list);
    } catch (err) {
      console.error('Failed to load playbook setups:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSetups();
  }, [refreshSetups]);

  const upsertSetup = useCallback(async (input: {
    id?: string;
    name: string;
    description: string;
    timeframes: string;
    checklist: string[];
  }) => {
    const existing = input.id ? setups.find((s) => s.id === input.id) : undefined;
    const now = new Date().toISOString();
    const record: PlaybookSetup = {
      id: existing?.id || `setup-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: input.name.trim(),
      description: input.description.trim(),
      timeframes: input.timeframes.trim(),
      checklist: input.checklist.map((item) => item.trim()).filter(Boolean),
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    await saveSetup(record);
    await refreshSetups();
    return record;
  }, [setups, refreshSetups]);

  const removeSetup = useCallback(async (id: string) => {
    await deleteSetup(id);
    await refreshSetups();
  }, [refreshSetups]);

  return { setups, loading, upsertSetup, removeSetup, refreshSetups };
}

type PlaybookContextValue = ReturnType<typeof usePlaybookStore>;
const PlaybookContext = createContext<PlaybookContextValue | null>(null);

export function PlaybookProvider({ children }: PropsWithChildren) {
  return createElement(PlaybookContext.Provider, { value: usePlaybookStore() }, children);
}

export function usePlaybook(): PlaybookContextValue {
  const context = useContext(PlaybookContext);
  if (!context) throw new Error('usePlaybook must be used within PlaybookProvider');
  return context;
}
