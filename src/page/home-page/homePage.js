import React, { useState, useEffect, useCallback } from 'react';
import './homePage.css';
import { Link, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import InitialPopup from '../../components/initial-popup/InitialPopup';
import { useAuth } from '../../context/AuthContext';
import { useClassLocks } from '../../hooks/useClassLocks';
import {
  academicsClassPath,
  boardTracksDesc,
  competitiveTracksDesc,
  practiceChapterListPath,
} from '../../utils/practiceRoutes';

const HOME_POPUP_SEEN_KEY = 'sharpchem_home_popup_seen';

const TrackCard = ({ track, navigate, locked }) => (
  <div className={`academic-card ${locked ? 'is-locked' : ''}`}>
    <div className="card-icon">{track.id}</div>
    <h3>
      {track.label}
      {locked ? <Lock size={16} className="card-lock-icon" aria-label="Locked" /> : null}
    </h3>
    <p>{locked ? 'This class is locked. It will be available soon' : (track.learnBlurb || track.blurb)}</p>
    <div className="card-actions">
      <button
        type="button"
        className="card-button card-button--primary"
        disabled={locked}
        onClick={() => !locked && navigate(academicsClassPath(track))}
      >
        {locked ? 'Locked' : 'Explore Chapters'}
      </button>
      <button
        type="button"
        className="card-button card-button--secondary"
        disabled={locked}
        onClick={() => !locked && navigate(practiceChapterListPath(track.id, track.examType))}
      >
        Practice
      </button>
    </div>
  </div>
);

const HomePage = () => {
  const [showWelcomePopup, setShowWelcomePopup] = useState(false);
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { isLocked, ready: locksReady } = useClassLocks();

  useEffect(() => {
    const uid = currentUser?.uid;
    if (!uid) {
      setShowWelcomePopup(false);
      return;
    }
    try {
      const seenFor = sessionStorage.getItem(HOME_POPUP_SEEN_KEY);
      setShowWelcomePopup(seenFor !== uid);
    } catch {
      setShowWelcomePopup(true);
    }
  }, [currentUser?.uid]);

  const dismissWelcomePopup = useCallback(() => {
    setShowWelcomePopup(false);
    const uid = currentUser?.uid;
    if (!uid) return;
    try {
      sessionStorage.setItem(HOME_POPUP_SEEN_KEY, uid);
    } catch {
      /* ignore quota / private mode */
    }
  }, [currentUser?.uid]);

  return (
    <div className="homepage">
      <InitialPopup
        isOpen={showWelcomePopup}
        onClose={dismissWelcomePopup}
      />

      <section className="hero-section">
        <div className="hero-bg" aria-hidden="true">
          <svg className="hero-bg-svg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
            <defs>
              <radialGradient id="heroOrbA" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#64b5f6" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#e3f2fd" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="heroOrbB" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#1e88e5" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="heroOrbC" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#90caf9" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#e3f2fd" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="heroLiquidBlue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#90caf9" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#1e88e5" stopOpacity="0.7" />
              </linearGradient>
              <linearGradient id="heroLiquidTeal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#80cbc4" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#26a69a" stopOpacity="0.65" />
              </linearGradient>
              <linearGradient id="heroLiquidAmber" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffe082" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#ffb300" stopOpacity="0.6" />
              </linearGradient>
            </defs>

            <circle className="hero-orb hero-orb--a" cx="160" cy="280" r="200" fill="url(#heroOrbA)" />
            <circle className="hero-orb hero-orb--b" cx="1040" cy="260" r="220" fill="url(#heroOrbB)" />
            <circle className="hero-orb hero-orb--c" cx="980" cy="620" r="200" fill="url(#heroOrbC)" />
            <circle className="hero-orb hero-orb--d" cx="220" cy="620" r="170" fill="url(#heroOrbB)" />

            {/* Left cluster — compact glassware, clear of headline */}
            <g transform="translate(40 360) scale(0.92)">
              <g className="hero-equip hero-equip--flask">
                <path
                  d="M38 8 H62 V48 L92 128 C96 138 90 150 78 150 H22 C10 150 4 138 8 128 L38 48 Z"
                  fill="rgba(255,255,255,0.35)"
                  stroke="#1e88e5"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                  strokeOpacity="0.65"
                />
                <path d="M42 95 L78 128 C82 136 78 145 70 145 H30 C22 145 18 136 22 128 L42 95 Z" fill="url(#heroLiquidBlue)" />
                <rect x="36" y="2" width="28" height="10" rx="2" fill="none" stroke="#1e88e5" strokeWidth="2" strokeOpacity="0.55" />
                <circle className="hero-bubble hero-bubble--1" cx="48" cy="120" r="3.5" fill="#fff" fillOpacity="0.55" />
                <circle className="hero-bubble hero-bubble--2" cx="62" cy="128" r="2.5" fill="#fff" fillOpacity="0.45" />
                <circle className="hero-bubble hero-bubble--3" cx="54" cy="110" r="2" fill="#fff" fillOpacity="0.5" />
              </g>
            </g>

            <g transform="translate(145 395) scale(0.88)">
              <g className="hero-equip hero-equip--tubes">
                <g transform="rotate(-12 18 70)">
                  <rect x="8" y="0" width="20" height="110" rx="4" fill="rgba(255,255,255,0.3)" stroke="#1565c0" strokeWidth="2" strokeOpacity="0.6" />
                  <rect x="8" y="55" width="20" height="55" rx="4" fill="url(#heroLiquidTeal)" />
                  <line x1="8" y1="18" x2="28" y2="18" stroke="#1565c0" strokeWidth="2" strokeOpacity="0.45" />
                </g>
                <g transform="rotate(8 48 70)">
                  <rect x="38" y="8" width="20" height="110" rx="4" fill="rgba(255,255,255,0.3)" stroke="#1e88e5" strokeWidth="2" strokeOpacity="0.6" />
                  <rect x="38" y="48" width="20" height="70" rx="4" fill="url(#heroLiquidAmber)" />
                  <line x1="38" y1="26" x2="58" y2="26" stroke="#1e88e5" strokeWidth="2" strokeOpacity="0.45" />
                </g>
                <g transform="rotate(-4 78 70)">
                  <rect x="68" y="0" width="20" height="110" rx="4" fill="rgba(255,255,255,0.3)" stroke="#42a5f5" strokeWidth="2" strokeOpacity="0.55" />
                  <rect x="68" y="70" width="20" height="40" rx="4" fill="url(#heroLiquidBlue)" />
                  <line x1="68" y1="18" x2="88" y2="18" stroke="#42a5f5" strokeWidth="2" strokeOpacity="0.4" />
                </g>
              </g>
            </g>

            {/* Right cluster — atom + beaker aligned mid-height */}
            <g transform="translate(1060 340) scale(0.95)">
              <g className="hero-atom">
                <circle className="hero-atom-nucleus" cx="0" cy="0" r="14" fill="#1e88e5" fillOpacity="0.75" />
                <circle cx="0" cy="0" r="7" fill="#64b5f6" fillOpacity="0.95" />

                <g transform="rotate(-18)">
                  <ellipse cx="0" cy="0" rx="58" ry="22" fill="none" stroke="#1e88e5" strokeWidth="1.7" strokeOpacity="0.5" />
                  <circle className="hero-atom-electron" r="5.5" fill="#1565c0" fillOpacity="0.95">
                    <animateMotion dur="7s" repeatCount="indefinite" path="M 58 0 A 58 22 0 1 1 -58 0 A 58 22 0 1 1 58 0" />
                  </circle>
                </g>

                <g transform="rotate(42)">
                  <ellipse cx="0" cy="0" rx="78" ry="30" fill="none" stroke="#1e88e5" strokeWidth="1.6" strokeOpacity="0.45" />
                  <circle className="hero-atom-electron" r="5" fill="#42a5f5" fillOpacity="0.95">
                    <animateMotion dur="11s" repeatCount="indefinite" path="M 78 0 A 78 30 0 1 0 -78 0 A 78 30 0 1 0 78 0" />
                  </circle>
                </g>

                <g transform="rotate(102)">
                  <ellipse cx="0" cy="0" rx="98" ry="38" fill="none" stroke="#1565c0" strokeWidth="1.5" strokeOpacity="0.4" />
                  <circle className="hero-atom-electron" r="5.5" fill="#1e88e5" fillOpacity="0.9">
                    <animateMotion dur="15s" repeatCount="indefinite" path="M 98 0 A 98 38 0 1 1 -98 0 A 98 38 0 1 1 98 0" />
                  </circle>
                  <circle className="hero-atom-electron" r="4" fill="#90caf9" fillOpacity="0.85">
                    <animateMotion dur="15s" repeatCount="indefinite" path="M -98 0 A 98 38 0 1 1 98 0 A 98 38 0 1 1 -98 0" />
                  </circle>
                </g>
              </g>
            </g>

            <g transform="translate(1025 445) scale(0.78)">
              <g className="hero-equip hero-equip--beaker">
                <path
                  d="M28 20 H92 L100 130 C101 140 94 148 84 148 H36 C26 148 19 140 20 130 Z"
                  fill="rgba(255,255,255,0.3)"
                  stroke="#1e88e5"
                  strokeWidth="2.2"
                  strokeOpacity="0.6"
                  strokeLinejoin="round"
                />
                <path d="M34 78 H96 L100 128 C100 138 94 144 86 144 H34 C26 144 22 138 22 128 Z" fill="url(#heroLiquidTeal)" />
                <line x1="24" y1="20" x2="96" y2="20" stroke="#1e88e5" strokeWidth="2.2" strokeOpacity="0.55" />
                <line x1="40" y1="48" x2="52" y2="48" stroke="#90caf9" strokeWidth="1.5" strokeOpacity="0.5" />
                <line x1="40" y1="60" x2="52" y2="60" stroke="#90caf9" strokeWidth="1.5" strokeOpacity="0.45" />
                <circle className="hero-bubble hero-bubble--4" cx="55" cy="110" r="3" fill="#fff" fillOpacity="0.5" />
                <circle className="hero-bubble hero-bubble--5" cx="70" cy="120" r="2.2" fill="#fff" fillOpacity="0.4" />
              </g>
            </g>

            {/* Molecules — side accents, clear of center text */}
            <g className="hero-molecule hero-molecule--1" fill="none" stroke="#1e88e5" strokeWidth="2.4" strokeLinecap="round">
              <line x1="170" y1="150" x2="230" y2="190" opacity="0.45" />
              <line x1="230" y1="190" x2="290" y2="145" opacity="0.45" />
              <line x1="230" y1="190" x2="250" y2="255" opacity="0.45" />
              <circle cx="170" cy="150" r="10" fill="#64b5f6" fillOpacity="0.75" stroke="none" />
              <circle cx="230" cy="190" r="13" fill="#1e88e5" fillOpacity="0.6" stroke="none" />
              <circle cx="290" cy="145" r="9" fill="#90caf9" fillOpacity="0.8" stroke="none" />
              <circle cx="250" cy="255" r="8" fill="#42a5f5" fillOpacity="0.7" stroke="none" />
            </g>

            <g className="hero-molecule hero-molecule--2" fill="none" stroke="#1565c0" strokeWidth="2.2" strokeLinecap="round">
              <line x1="820" y1="175" x2="870" y2="210" opacity="0.4" />
              <line x1="870" y1="210" x2="925" y2="170" opacity="0.4" />
              <circle cx="820" cy="175" r="9" fill="#64b5f6" fillOpacity="0.7" stroke="none" />
              <circle cx="870" cy="210" r="12" fill="#1e88e5" fillOpacity="0.55" stroke="none" />
              <circle cx="925" cy="170" r="8" fill="#90caf9" fillOpacity="0.75" stroke="none" />
            </g>

            <g className="hero-molecule hero-molecule--3" fill="none" stroke="#1e88e5" strokeWidth="2.1" strokeLinecap="round">
              <line x1="200" y1="660" x2="250" y2="700" opacity="0.4" />
              <line x1="250" y1="700" x2="300" y2="660" opacity="0.4" />
              <line x1="250" y1="700" x2="265" y2="760" opacity="0.35" />
              <circle cx="200" cy="660" r="9" fill="#42a5f5" fillOpacity="0.65" stroke="none" />
              <circle cx="250" cy="700" r="12" fill="#1565c0" fillOpacity="0.5" stroke="none" />
              <circle cx="300" cy="660" r="8" fill="#90caf9" fillOpacity="0.7" stroke="none" />
              <circle cx="265" cy="760" r="7" fill="#64b5f6" fillOpacity="0.6" stroke="none" />
            </g>

            <circle className="hero-dot hero-dot--1" cx="360" cy="360" r="4" fill="#1e88e5" fillOpacity="0.3" />
            <circle className="hero-dot hero-dot--2" cx="820" cy="420" r="3.5" fill="#42a5f5" fillOpacity="0.35" />
            <circle className="hero-dot hero-dot--3" cx="480" cy="560" r="3" fill="#1565c0" fillOpacity="0.28" />
            <circle className="hero-dot hero-dot--4" cx="740" cy="200" r="3.5" fill="#64b5f6" fillOpacity="0.35" />
            <circle className="hero-dot hero-dot--5" cx="560" cy="700" r="4" fill="#1e88e5" fillOpacity="0.28" />
            <circle className="hero-dot hero-dot--6" cx="880" cy="560" r="3" fill="#90caf9" fillOpacity="0.4" />
          </svg>
          <div className="hero-scrim" />
        </div>
        <div className="hero-content">
          <h1 className="hero-title">Master Chemistry the Smart Way&nbsp;🚀</h1>
          <p className="hero-subtitle">Concepts, Practice & Revision — All in one place.</p>
          <div className="hero-buttons">
            <Link to="/academic" className="btn btn-primary">Start Learning</Link>
            <Link to="/practice" className="btn btn-secondary">Take a Free Test</Link>
          </div>
        </div>
      </section>

      <section className="academics-section" id="academics">
        <div className="container">
          <h2 className="section-title">Learn Class-Wise Chemistry</h2>
          <p className="section-lead">
            Explore chapters for lessons (video &amp; notes), or jump straight into practice for that track.
          </p>

          <h3 className="subsection-title">Competitive exams</h3>
          {!locksReady ? (
            <p className="section-lead">Loading class access…</p>
          ) : (
            <div className="academics-grid">
              {competitiveTracksDesc().map((track) => (
                <TrackCard
                  key={track.firestoreId}
                  track={track}
                  navigate={navigate}
                  locked={isLocked(track.firestoreId)}
                />
              ))}
            </div>
          )}

          <h3 className="subsection-title">Board classes</h3>
          {!locksReady ? (
            <p className="section-lead">Loading class access…</p>
          ) : (
            <div className="academics-grid">
              {boardTracksDesc().map((track) => (
                <TrackCard
                  key={track.firestoreId}
                  track={track}
                  navigate={navigate}
                  locked={isLocked(track.firestoreId)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="practice-section" id="practice">
        <div className="container">
          <h2 className="section-title">Prepare for JEE | NEET with Real Practice</h2>
          <div className="practice-grid">
            <div className="practice-card">
              <div className="practice-icon">📝</div>
              <h3>Practice Papers</h3>
              <p>Curated problem sets designed to strengthen your concepts and improve problem-solving speed for competitive exams.</p>
              <button type="button" className="card-button" onClick={() => navigate('/practice')}>View Papers</button>
            </div>
            <div className="practice-card">
              <div className="practice-icon">🎯</div>
              <h3>PYQs & Online Tests</h3>
              <p>Previous year questions from JEE and NEET with timed tests to simulate real exam conditions and track progress.</p>
              <button type="button" className="card-button" onClick={() => navigate('/practice')}>Start Testing</button>
            </div>
          </div>
        </div>
      </section>

      <section className="mechanisms-section" id="mechanisms">
        <div className="container">
          <h2 className="section-title">Understand Reaction Mechanisms Easily</h2>
          <div className="mechanisms-grid">
            <div className="mechanism-card">
              <h3>SN1 & SN2 Reactions</h3>
              <p>Learn nucleophilic substitution mechanisms with step-by-step visualizations.</p>
            </div>
            <div className="mechanism-card">
              <h3>Redox Reactions</h3>
              <p>Master oxidation-reduction with electron transfer diagrams and examples.</p>
            </div>
            <div className="mechanism-card">
              <h3>Electrophilic Substitution</h3>
              <p>Understand aromatic chemistry and reaction pathways clearly.</p>
            </div>
            <div className="mechanism-card">
              <h3>Elimination Reactions</h3>
              <p>Explore E1 and E2 mechanisms with detailed explanations and practice.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="blog-section" id="blog">
        <div className="container">
          <h2 className="section-title">From the Desk of SharpChem</h2>
          <div className="vision-text">
            <p>My vision is to make Chemistry intuitive and exam-ready for every student. Through clear explanations, strategic practice, and visual learning, SharpChem.in aims to transform how students approach and master Chemistry for boards and competitive exams.</p>
          </div>
          <div className="blog-grid">
            <div className="blog-card">
              <div className="blog-date">Oct 5, 2025</div>
              <h3>5 Tips to Master Organic Chemistry</h3>
              <p>Discover proven strategies to understand and remember organic reactions effectively for JEE and NEET.</p>
              <Link to="/blog" className="blog-link">Read More →</Link>
            </div>
            <div className="blog-card">
              <div className="blog-date">Oct 1, 2025</div>
              <h3>How to Approach Physical Chemistry Numericals</h3>
              <p>Learn systematic methods to solve thermodynamics, equilibrium, and kinetics problems quickly.</p>
              <Link to="/blog" className="blog-link">Read More →</Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="footer" id="contact">
        <div className="container">
          <div className="footer-content">
            <div className="footer-links">
              <Link to="/about">About</Link>
              <Link to="/contact">Help</Link>
              <Link to="/about">FAQs</Link>
              <Link to="/contact">Contact</Link>
            </div>
            <div className="footer-social">
              <Link to="/contact" className="social-link">Twitter</Link>
              <Link to="/contact" className="social-link">Instagram</Link>
              <Link to="/contact" className="social-link">YouTube</Link>
            </div>
          </div>
          <div className="footer-copyright">
            <p>Copyright © {new Date().getFullYear()} SharpChem.in. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
