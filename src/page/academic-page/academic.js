import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Target, ChevronRight, Lock } from 'lucide-react';
import {
  academicsClassPath,
  boardTracksDesc,
  competitiveTracksDesc,
} from '../../utils/practiceRoutes';
import { useClassLocks } from '../../hooks/useClassLocks';
import { ClassLockedBanner } from '../../components/ClassLockGuard';
import '../practice/PracticeHub.css';
import './academic.css';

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
    <p className="ph-card-blurb">{track.learnBlurb || track.blurb}</p>
    <span className="ph-card-cta">{locked ? 'Locked' : 'View chapters'}</span>
  </button>
);

const AcademicsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLocked, ready } = useClassLocks();

  const openTrack = (track) => {
    navigate(academicsClassPath(track));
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
    <div className="academics-page">
      <section className="hero-banner hero-banner--compact">
        <div className="hero-content">
          <p className="hero-eyebrow">Learn mode</p>
          <h1 className="hero-title">Explore Class-wise Chemistry Topics</h1>
          <p className="hero-subtitle">Build your Chemistry foundation step by step.</p>
          <div className="hero-icons" aria-hidden="true">
            <span className="hero-icon">🧪</span>
            <span className="hero-icon">⚛️</span>
            <span className="hero-icon">🔬</span>
          </div>
        </div>
      </section>

      <div className="practice-hub academics-hub">
        <div className="practice-hub-inner">
          {location.state?.classLocked ? (
            <ClassLockedBanner />
          ) : null}
          <p className="academics-hub-lead">
            Pick a board or competitive track, open a chapter, then study each topic with video and notes.
            Practice questions and quizzes live under Practice.
          </p>

          <section className="ph-section">
            <div className="ph-section-head">
              <div className="ph-section-icon ph-section-icon--comp">
                <Target size={22} />
              </div>
              <div>
                <h2>Competitive exams</h2>
                <p>JEE &amp; NEET chapter lessons and notes</p>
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
                <p>Class 12–9 standard syllabus lessons</p>
              </div>
            </div>
            {renderTrackGrid(boardTracksDesc(), 'board')}
          </section>
        </div>
      </div>

      <section className="featured-section">
        <div className="container">
          <div className="featured-content">
            <div className="featured-icon">✨</div>
            <h2 className="featured-title">What Makes Our Content Special?</h2>
            <div className="features-grid">
              <div className="feature-item">
                <div className="feature-icon">📝</div>
                <h3>Interactive Notes</h3>
                <p>Comprehensive and easy-to-understand study materials</p>
              </div>
              <div className="feature-item">
                <div className="feature-icon">🎯</div>
                <h3>Topic-wise Quizzes</h3>
                <p>Test your knowledge after each chapter</p>
              </div>
              <div className="feature-item">
                <div className="feature-icon">📊</div>
                <h3>Chapter Summaries</h3>
                <p>Quick revision notes for exam preparation</p>
              </div>
              <div className="feature-item">
                <div className="feature-icon">🎓</div>
                <h3>Expert Guidance</h3>
                <p>Learn from experienced Chemistry educators</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AcademicsPage;
