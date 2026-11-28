import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  fetchClassLockMap,
  readCachedClassLockMap,
} from '../utils/classLocks';

const ClassLocksContext = createContext(null);

export const ClassLocksProvider = ({ children }) => {
  const cached = readCachedClassLockMap();
  const [lockMap, setLockMap] = useState(cached || {});
  // Ready immediately if we have a cache; otherwise wait for first fetch
  const [ready, setReady] = useState(Boolean(cached));
  const [loading, setLoading] = useState(!cached);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const map = await fetchClassLockMap();
      setLockMap(map);
      setReady(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Background refresh even when cache made us ready
      if (!cached) setLoading(true);
      try {
        const map = await fetchClassLockMap();
        if (!cancelled) {
          setLockMap(map);
          setReady(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hydrate once on mount
  }, []);

  const isLocked = useCallback(
    (firestoreId) => Boolean(firestoreId && lockMap[firestoreId]),
    [lockMap]
  );

  const value = useMemo(
    () => ({ lockMap, loading, ready, isLocked, reload }),
    [lockMap, loading, ready, isLocked, reload]
  );

  return (
    <ClassLocksContext.Provider value={value}>
      {children}
    </ClassLocksContext.Provider>
  );
};

export function useClassLocks() {
  const ctx = useContext(ClassLocksContext);
  if (!ctx) {
    throw new Error('useClassLocks must be used within ClassLocksProvider');
  }
  return ctx;
}
