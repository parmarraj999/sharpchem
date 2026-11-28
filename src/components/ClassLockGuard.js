import React from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { firestoreIdFromRoute } from '../utils/classLocks';
import { useClassLocks } from '../context/ClassLocksContext';

/**
 * Blocks student access to a locked class track (lectures, practice, quizzes).
 */
const ClassLockGuard = ({ children, fallbackPath = '/practice' }) => {
  const { id, examType } = useParams();
  const firestoreId = firestoreIdFromRoute(id, examType);
  const { ready, isLocked } = useClassLocks();

  if (!ready) {
    return (
      <div
        style={{
          minHeight: '40vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#64748b',
          fontWeight: 600,
        }}
      >
        Checking access…
      </div>
    );
  }

  if (firestoreId && isLocked(firestoreId)) {
    return (
      <Navigate
        to={fallbackPath}
        replace
        state={{ classLocked: true, classId: firestoreId }}
      />
    );
  }

  return children;
};

export const ClassLockedBanner = ({ message }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      margin: '0 0 1.25rem',
      padding: '12px 14px',
      borderRadius: 12,
      background: '#fef2f2',
      border: '1px solid #fecaca',
      color: '#b91c1c',
      fontSize: 14,
      fontWeight: 600,
    }}
  >
    <Lock size={18} />
    {message || 'This class is locked. It will be available soon'}
  </div>
);

export default ClassLockGuard;
