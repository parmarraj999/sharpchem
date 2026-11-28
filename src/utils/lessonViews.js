import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from '../firebase/firebase.config';

export const LESSON_VIEWS_COLLECTION = 'lesson_views';

/**
 * Persist a lesson video play event.
 * @returns {Promise<string|null>} doc id
 */
export async function saveLessonView({
  uid,
  displayName,
  email,
  classId,
  chapterId,
  topicId,
  topicName,
  videoUrl,
  examType,
  event = 'play_started',
}) {
  if (!uid || !topicId) return null;

  try {
    const ref = await addDoc(collection(db, LESSON_VIEWS_COLLECTION), {
      uid,
      displayName: displayName || '',
      email: email || '',
      classId: classId || '',
      chapterId: chapterId || '',
      topicId,
      topicName: topicName || '',
      videoUrl: videoUrl || '',
      examType: examType || '',
      event,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    console.warn('Could not save lesson view:', error);
    return null;
  }
}

const toMillis = (createdAt) => {
  if (!createdAt) return 0;
  if (typeof createdAt.toMillis === 'function') return createdAt.toMillis();
  if (typeof createdAt.toDate === 'function') return createdAt.toDate().getTime();
  const t = new Date(createdAt).getTime();
  return Number.isNaN(t) ? 0 : t;
};

/** Recent lesson play events for one user (dashboard). Also matches email if UID changed. */
export async function fetchLessonViewsForUser(uid, { email, max = 100 } = {}) {
  if (!uid && !email) return [];

  const emailNorm = (email || '').trim().toLowerCase();
  const byId = new Map();

  const add = (rows) => {
    rows.forEach((row) => {
      if (!byId.has(row.id)) byId.set(row.id, row);
    });
  };

  if (uid) {
    try {
      const q = query(
        collection(db, LESSON_VIEWS_COLLECTION),
        where('uid', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(max)
      );
      const snap = await getDocs(q);
      add(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (error) {
      console.warn('Could not load lesson views by uid:', error);
    }
  }

  if (emailNorm) {
    try {
      const q = query(
        collection(db, LESSON_VIEWS_COLLECTION),
        where('email', '==', email.trim()),
        orderBy('createdAt', 'desc'),
        limit(max)
      );
      const snap = await getDocs(q);
      add(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (error) {
      console.warn('Could not load lesson views by email:', error);
      try {
        const q = query(
          collection(db, LESSON_VIEWS_COLLECTION),
          where('email', '==', emailNorm),
          limit(max)
        );
        const snap = await getDocs(q);
        add(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err2) {
        console.warn('lesson views email fallback failed:', err2);
      }
    }
  }

  return Array.from(byId.values())
    .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt))
    .slice(0, max);
}

/**
 * Latest play event per topic for display.
 * Key: classId|chapterId|topicId
 */
export function latestLessonViewsByTopic(views) {
  if (!views?.length) return [];
  const seen = new Map();
  views.forEach((v) => {
    const key = `${v.classId || ''}|${v.chapterId || ''}|${v.topicId || ''}`;
    if (!v.topicId || seen.has(key)) return;
    seen.set(key, v);
  });
  return Array.from(seen.values());
}
