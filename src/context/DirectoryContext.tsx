import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { directoryService } from '../services/directoryService';

export interface ToastMessage {
  id: string;
  title: string;
  tone?: 'success' | 'info' | 'error';
}

export interface QuickBookTarget {
  mode: 'direct' | 'auto';
  entityKind?: 'technician' | 'shop';
  entityId?: string;
  entityName?: string;
  serviceId?: string;
  areaId?: string;
}

interface DirectoryContextValue {
  directoryVersion: number;
  refreshDirectory: () => Promise<void>;
  savedIds: string[];
  isSaved: (id: string) => boolean;
  toggleSave: (id: string, label: string) => void;
  compareIds: string[];
  isCompared: (id: string) => boolean;
  toggleCompare: (id: string, label: string) => void;
  clearCompare: () => void;
  compareModalOpen: boolean;
  setCompareModalOpen: (open: boolean) => void;
  quickBookTarget: QuickBookTarget | null;
  openQuickBook: (target: QuickBookTarget) => void;
  closeQuickBook: () => void;
  toasts: ToastMessage[];
  pushToast: (title: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const DirectoryContext = createContext<DirectoryContextValue | null>(null);

export function DirectoryProvider({ children }: { children: React.ReactNode }) {
  const [directoryVersion, setDirectoryVersion] = useState(0);
  const [savedIds, setSavedIds] = useState<string[]>(() => directoryService.getSavedIds());
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [quickBookTarget, setQuickBookTarget] = useState<QuickBookTarget | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const unsub = directoryService.subscribe(() => {
      setDirectoryVersion((v) => v + 1);
    });
    directoryService.refreshFromApi();
    return unsub;
  }, []);

  const refreshDirectory = useCallback(async () => {
    await directoryService.refreshFromApi();
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((title: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const toggleSave = useCallback(
    (id: string, label: string) => {
      setSavedIds((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
        directoryService.saveSavedIds(next);
        pushToast(exists ? `Removed ${label} from saved` : `Saved ${label} to your list`, 'success');
        return next;
      });
    },
    [pushToast],
  );

  const toggleCompare = useCallback(
    (id: string, label: string) => {
      setCompareIds((prev) => {
        if (prev.includes(id)) {
          return prev.filter((x) => x !== id);
        }
        if (prev.length >= 3) {
          pushToast('You can compare up to 3 experts at once.', 'error');
          return prev;
        }
        pushToast(`Added ${label} to compare (${prev.length + 1}/3)`, 'info');
        return [...prev, id];
      });
    },
    [pushToast],
  );

  const clearCompare = useCallback(() => {
    setCompareIds([]);
    setCompareModalOpen(false);
  }, []);

  const openQuickBook = useCallback((target: QuickBookTarget) => {
    setQuickBookTarget(target);
  }, []);

  const closeQuickBook = useCallback(() => {
    setQuickBookTarget(null);
  }, []);

  const value = useMemo<DirectoryContextValue>(
    () => ({
      directoryVersion,
      refreshDirectory,
      savedIds,
      isSaved: (id) => savedIds.includes(id),
      toggleSave,
      compareIds,
      isCompared: (id) => compareIds.includes(id),
      toggleCompare,
      clearCompare,
      compareModalOpen,
      setCompareModalOpen,
      quickBookTarget,
      openQuickBook,
      closeQuickBook,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      directoryVersion,
      refreshDirectory,
      savedIds,
      toggleSave,
      compareIds,
      toggleCompare,
      clearCompare,
      compareModalOpen,
      quickBookTarget,
      openQuickBook,
      closeQuickBook,
      toasts,
      pushToast,
      dismissToast,
    ],
  );

  return <DirectoryContext.Provider value={value}>{children}</DirectoryContext.Provider>;
}

export function useDirectory(): DirectoryContextValue {
  const ctx = useContext(DirectoryContext);
  if (!ctx) throw new Error('useDirectory must be used inside DirectoryProvider');
  return ctx;
}
