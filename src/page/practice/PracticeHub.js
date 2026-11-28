import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Target, ChevronRight, Lock } from 'lucide-react';
import {
  boardTracksDesc,
  competitiveTracksDesc,
  practiceChapterListPath,
} from '../../utils/practiceRoutes';
import { useClassLocks } from '../../hooks/useClassLocks';
import { ClassLockedBanner } from '../../components/ClassLockGuard';
import './PracticeHub.css';

const TrackCard = ({ track, accent, onOpen, locked }) => (
  <button
    type="button"
    className={`ph-card ph-card--${accent} ${locked ? 'is-locked' : ''}`}
    onClick={locked ? undefined : onOpen}
    disabled={locked}
    aria-disabled={locked}
  >
    <div className="ph-card-top">
      <span className="ph-card-badge">{track.label}</span>
      {locked ? (
        <Lock size={18} className="ph-card-chevron" />
      ) : (
        <ChevronRight size={20} className="ph-card-chevron" />
      )}
    </div>
    <p className="ph-card-blurb">{track.blurb}</p>
    <span className="ph-card-cta">{locked ? 'Locked' : 'Open chapters'}</span>
  </button>
);

const PracticeHub = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLocked, ready } = useClassLocks();

  const openTrack = (track) => {
    navigate(practiceChapterListPath(track.id, track.examType));
  };

  const renderTrackGrid = (tracks, accent) => {
    if (!ready) {
      return <p className="ph-locks-loading">Loading class access…</p>;
    }
    return (
      <div className="ph-grid">
        {tracks.map((track) => (
          <TrackCard
            key={track.firestoreId}
            track={track}
            accent={accent}
            locked={isLocked(track.firestoreId)}
            onOpen={() => openTrack(track)}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="practice-page">
      <section className="hub-banner hub-banner--compact">
        <div className="hub-banner-content">
          <p className="hub-banner-eyebrow">Drill mode</p>
          <h1 className="hub-banner-title">Practice Chemistry, Chapter by Chapter</h1>
          <p className="hub-banner-subtitle">Questions and quizzes to sharpen board and competitive exam skills.</p>
          <div className="hub-banner-icons" aria-hidden="true">
            <span className="hub-banner-icon">📝</span>
            <span className="hub-banner-icon">🎯</span>
            <span className="hub-banner-icon">⏱️</span>
          </div>
        </div>
      </section>

      <div className="practice-hub">
        <div className="practice-hub-inner">
          {location.state?.classLocked ? (
            <ClassLockedBanner />
          ) : null}
          <p className="practice-hub-lead">
            Pick a track, choose a chapter, then work through practice questions or timed quizzes.
            Lessons (video &amp; notes) live under Academics → chapter → topic.
          </p>

          <section className="ph-section">
            <div className="ph-section-head">
              <div className="ph-section-icon ph-section-icon--comp">
                <Target size={22} />
              </div>
              <div>
                <h2>Competitive exams</h2>
                <p>JEE &amp; NEET chapter drills and quizzes</p>
              </div>
            </div>
            {renderTrackGrid(competitiveTracksDesc(), 'comp')}
          </section>

          <section className="ph-section">
            <div className="ph-section-head">
              <div className="ph-section-icon ph-section-icon--board">
                <BookOpen size={22} />
              </div>
              <div>
                <h2>Board classes</h2>
                <p>Class 12–9 standard syllabus practice</p>
              </div>
            </div>
            {renderTrackGrid(boardTracksDesc(), 'board')}
          </section>
        </div>
      </div>
    </div>
  );
};

export default PracticeHub;
