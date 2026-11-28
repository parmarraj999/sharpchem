import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/firebase.config';
import { allSyllabusTracks, resolvePracticeClassId } from './practiceRoutes';

export const CLASS_LOCKS_CACHE_KEY = 'sharpchem_class_locks_v1';

/** Missing / unset docs count as unlocked so existing content stays available. */
export function isClassLocked(data) {
  return Boolean(data?.locked);
}

export function readCachedClassLockMap() {
  try {
    const raw = sessionStorage.getItem(CLASS_LOCKS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeCachedClassLockMap(map) {
  try {
    sessionStorage.setItem(CLASS_LOCKS_CACHE_KEY, JSON.stringify(map || {}));
  } catch {
    /* ignore quota / private mode */
  }
}

export async function fetchClassLockMap() {
  const tracks = allSyllabusTracks();
  const entries = await Promise.all(
    tracks.map(async (track) => {
      try {
        const snap = await getDoc(doc(db, 'class_data', track.firestoreId));
        return [track.firestoreId, snap.exists() ? isClassLocked(snap.data()) : false];
      } catch (err) {
        console.warn('Could not load lock for', track.firestoreId, err);
        return [track.firestoreId, false];
      }
    })
  );
  const map = Object.fromEntries(entries);
  writeCachedClassLockMap(map);
  return map;
}

export async function fetchIsClassLocked(firestoreId) {
  if (!firestoreId) return false;
  const cached = readCachedClassLockMap();
  if (cached && Object.prototype.hasOwnProperty.call(cached, firestoreId)) {
    return Boolean(cached[firestoreId]);
  }
  try {
    const snap = await getDoc(doc(db, 'class_data', firestoreId));
    return snap.exists() ? isClassLocked(snap.data()) : false;
  } catch (err) {
    console.warn('Could not check class lock:', err);
    return false;
  }
}

export function firestoreIdFromRoute(id, examType) {
  return resolvePracticeClassId(id, examType);
}
