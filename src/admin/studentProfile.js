import React, { useState, useEffect, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import {
  User,
  BookOpen,
  Target,
  Clock,
  TrendingUp,
  FileText,
  Edit,
  Mail,
  Phone,
  ChevronRight,
  MapPin,
  School,
  LayoutDashboard,
  LogOut,
  Bell,
  History,
  PlayCircle,
} from 'lucide-react';
import './studentProfile.css';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from '../firebase/firebase.config';
import { useAuth } from '../context/AuthContext';
import {
  buildClassHistory,
  buildDashboardStats,
  buildWeeklyPerformance,
  fetchAttemptsForUser,
} from '../utils/quizAttempts';
import {
  fetchLessonViewsForUser,
  latestLessonViewsByTopic,
} from '../utils/lessonViews';
import {
  academicsLessonPath,
  allSyllabusTracks,
  parseFirestoreClassId,
  practiceQuizPathFromFirestore,
  practiceTrackLabel,
} from '../utils/practiceRoutes';

const formatAttemptWhen = (createdAt) => {
  if (!createdAt) return '';
  const date = typeof createdAt.toDate === 'function' ? createdAt.toDate() : new Date(createdAt);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const labelForClassId = (classId) => {
  if (!classId || classId === 'unknown') return 'Unknown track';
  const known = allSyllabusTracks().find((t) => t.firestoreId === classId);
  if (known) return known.label;
  const parsed = parseFirestoreClassId(classId);
  if (parsed) return practiceTrackLabel(parsed.id, parsed.examType);
  return classId;
};

const lessonHref = (view) => {
  const parsed = parseFirestoreClassId(view.classId);
  if (!parsed || !view.chapterId || !view.topicId) return '/academic';
  return academicsLessonPath(parsed.id, parsed.examType, view.chapterId, view.topicId);
};

const StudentProfile = () => {
  const { id: routeUid } = useParams();
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [lessonViews, setLessonViews] = useState([]);
  const [historyClassFilter, setHistoryClassFilter] = useState('all');
  const [greeting, setGreeting] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const hours = new Date().getHours();
    if (hours < 12) setGreeting('Good Morning');
    else if (hours < 18) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (!currentUser) {
        navigate('/login');
        return;
      }

      // Only allow viewing own dashboard for now
      if (routeUid && routeUid !== currentUser.uid) {
        navigate(`/profile/${currentUser.uid}`, { replace: true });
        return;
      }

      setLoading(true);
      try {
        let profile = null;
        try {
          const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
          if (userDoc.exists()) profile = userDoc.data();
        } catch (error) {
          console.error('Error fetching user data:', error);
        }

        const merged = {
          name: profile?.name || currentUser.displayName || 'Student',
          email: profile?.email || currentUser.email || '',
          contactNumber: profile?.contactNumber || '',
          city: profile?.city || '',
          state: profile?.state || '',
          schoolName: profile?.schoolName || '',
          currentClass: profile?.currentClass || '',
          examType: profile?.examType || profile?.goal || '',
          profilePhoto: profile?.profilePhoto || currentUser.photoURL || '',
        };

        const [history, views] = await Promise.all([
          fetchAttemptsForUser(currentUser.uid, {
            email: merged.email,
            max: 200,
          }),
          fetchLessonViewsForUser(currentUser.uid, {
            email: merged.email,
            max: 100,
          }),
        ]);

        if (!cancelled) {
          setUserData(merged);
          setAttempts(history);
          setLessonViews(views);
          setHistoryClassFilter('all');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [currentUser, routeUid, navigate]);

  const stats = useMemo(() => buildDashboardStats(attempts), [attempts]);
  const performanceData = useMemo(() => buildWeeklyPerformance(attempts), [attempts]);
  const classHistory = useMemo(
    () => buildClassHistory(attempts, labelForClassId),
    [attempts]
  );
  const filteredHistory = useMemo(() => {
    if (historyClassFilter === 'all') return attempts;
    return attempts.filter((a) => (a.classId || 'unknown') === historyClassFilter);
  }, [attempts, historyClassFilter]);
  const lecturesWatched = useMemo(
    () => latestLessonViewsByTopic(lessonViews),
    [lessonViews]
  );

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="dashboard-loader">
        <div className="spinner"></div>
        <p>Initializing Dashboard...</p>
      </div>
    );
  }

  const avatarUrl =
    userData?.profilePhoto ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(userData?.name || 'Student')}&background=4f46e5&color=fff`;

  const firstName = (userData?.name || 'Student').split(' ')[0];

  return (
    <div className="dashboard-root">
      <aside className="dashboard-sidebar">
        <div className="sidebar-brand">
          <LayoutDashboard size={24} />
          <span>SharpChem</span>
        </div>
        <nav className="sidebar-nav">
          <Link to={`/profile/${currentUser?.uid}`} className="nav-item active">
            <LayoutDashboard size={20} /> Dashboard
          </Link>
          <Link to="/academic" className="nav-item">
            <BookOpen size={20} /> Academics
          </Link>
          <Link to="/practice" className="nav-item">
            <Target size={20} /> Practice
          </Link>
          <Link to="/" className="nav-item">
            <FileText size={20} /> Home
          </Link>
          <div className="nav-divider"></div>
          <button type="button" onClick={handleLogout} className="nav-item logout-btn">
            <LogOut size={20} /> Logout
          </button>
        </nav>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-top-bar">
          <div className="welcome-text">
            <h1>
              {greeting}, {firstName}!
            </h1>
            <p>Your quiz history and progress, updated from real attempts.</p>
          </div>
          <div className="top-bar-actions">
            <button type="button" className="icon-btn" aria-label="Notifications" disabled>
              <Bell size={20} />
            </button>
            <div className="user-mini-profile">
              <img src={avatarUrl} alt="" />
              <div className="user-info-text">
                <span className="user-name">{userData?.name}</span>
                <span className="user-role">{userData?.currentClass || 'Student'}</span>
              </div>
            </div>
          </div>
        </header>

        <div className="dashboard-content-grid">
          <section className="stats-row">
            <div className="stat-card glass-morph">
              <div className="stat-icon purple">
                <FileText size={24} />
              </div>
              <div className="stat-details">
                <span className="stat-value">{stats.quizzesAttempted}</span>
                <span className="stat-label">Attempts</span>
              </div>
            </div>
            <div className="stat-card glass-morph">
              <div className="stat-icon blue">
                <BookOpen size={24} />
              </div>
              <div className="stat-details">
                <span className="stat-value">{stats.questionsSolved}</span>
                <span className="stat-label">Correct answers</span>
              </div>
            </div>
            <div className="stat-card glass-morph">
              <div className="stat-icon green">
                <Target size={24} />
              </div>
              <div className="stat-details">
                <span className="stat-value">{stats.accuracy}%</span>
                <span className="stat-label">Accuracy</span>
              </div>
            </div>
            <div className="stat-card glass-morph">
              <div className="stat-icon orange">
                <Clock size={24} />
              </div>
              <div className="stat-details">
                <span className="stat-value">{stats.studyTimeLabel}</span>
                <span className="stat-label">Quiz time</span>
              </div>
            </div>
          </section>

          <section className="chart-section glass-morph">
            <div className="section-title">
              <TrendingUp size={20} />
              <h3>Last 7 days</h3>
            </div>
            <div className="chart-container">
              {performanceData.every((d) => d.attempts === 0) ? (
                <p className="dash-empty">No quiz attempts in the last week yet. Take a practice quiz to see your trend.</p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <AreaChart data={performanceData}>
                    <defs>
                      <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748b', fontSize: 12 }}
                    />
                    <YAxis domain={[0, 100]} hide />
                    <Tooltip
                      formatter={(value, _name, props) => [
                        `${value}% avg`,
                        props?.payload?.attempts
                          ? `${props.payload.attempts} attempt(s)`
                          : 'Score',
                      ]}
                      contentStyle={{
                        borderRadius: '12px',
                        border: 'none',
                        boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="#4f46e5"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#colorScore)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </section>

          <section id="lectures" className="lectures-section glass-morph">
            <div className="section-title">
              <PlayCircle size={20} />
              <h3>Lectures watched</h3>
            </div>
            <p className="section-hint">Topics where you pressed play on the video lesson.</p>
            {lecturesWatched.length === 0 ? (
              <p className="dash-empty">
                No lectures watched yet — open Academics and press play on a video.
              </p>
            ) : (
              <div className="lectures-list">
                {lecturesWatched.map((v) => (
                  <Link key={v.id} to={lessonHref(v)} className="lecture-row">
                    <div className="lecture-row-icon">
                      <PlayCircle size={18} />
                    </div>
                    <div className="lecture-row-info">
                      <h4>{v.topicName || 'Lesson'}</h4>
                      <p>
                        {labelForClassId(v.classId || 'unknown')}
                        {formatAttemptWhen(v.createdAt)
                          ? ` · ${formatAttemptWhen(v.createdAt)}`
                          : ''}
                      </p>
                    </div>
                    <ChevronRight size={18} className="lecture-row-chevron" />
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section id="history" className="full-history-section glass-morph">
            <div className="section-title">
              <History size={20} />
              <h3>Quiz history</h3>
            </div>

            {attempts.length === 0 ? (
              <p className="dash-empty">No attempts yet. Head to Practice and finish a quiz.</p>
            ) : (
              <>
                <div className="history-filter-chips" role="tablist" aria-label="Filter by class">
                  <button
                    type="button"
                    className={`history-chip ${historyClassFilter === 'all' ? 'is-active' : ''}`}
                    onClick={() => setHistoryClassFilter('all')}
                  >
                    All ({attempts.length})
                  </button>
                  {classHistory.map((row) => (
                    <button
                      key={row.classId}
                      type="button"
                      className={`history-chip ${historyClassFilter === row.classId ? 'is-active' : ''}`}
                      onClick={() => setHistoryClassFilter(row.classId)}
                    >
                      {row.label} ({row.attemptCount})
                    </button>
                  ))}
                </div>

                <div className="history-table-wrap">
                  <table className="history-table">
                    <thead>
                      <tr>
                        <th>Quiz</th>
                        <th>Class</th>
                        <th>Score</th>
                        <th>When</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {filteredHistory.length === 0 ? (
                        <tr>
                          <td colSpan={5}>
                            <p className="dash-empty">No attempts for this class.</p>
                          </td>
                        </tr>
                      ) : (
                        filteredHistory.map((a) => {
                          const href = practiceQuizPathFromFirestore(
                            a.classId,
                            a.chapterId,
                            a.quizId
                          );
                          return (
                            <tr key={a.id}>
                              <td>
                                <div className="history-quiz-cell">
                                  <span className="history-quiz-title">
                                    {a.quizTitle || 'Quiz'}
                                  </span>
                                  {a.status === 'timed_out' ? (
                                    <span className="history-badge">Timed out</span>
                                  ) : null}
                                </div>
                              </td>
                              <td>{labelForClassId(a.classId || 'unknown')}</td>
                              <td>
                                <span className="history-score">
                                  {a.percent ?? 0}%
                                  <span className="history-score-sub">
                                    {a.score}/{a.total}
                                  </span>
                                </span>
                              </td>
                              <td>{formatAttemptWhen(a.createdAt) || '—'}</td>
                              <td>
                                <Link to={href} className="history-retake">
                                  Retake
                                </Link>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>

          <section className="profile-summary-section glass-morph">
            <div className="user-profile-identity">
              <img src={avatarUrl} alt="" />
              <div className="identity-text">
                <h3>{userData?.name}</h3>
                <p>
                  {[userData?.currentClass, userData?.examType].filter(Boolean).join(' · ') ||
                    'Student'}
                </p>
              </div>
              <button
                type="button"
                className="edit-btn"
                onClick={() => navigate('/student-detail')}
              >
                <Edit size={16} /> Edit
              </button>
            </div>
            <div className="profile-details-grid">
              <div className="pd-item">
                <Mail size={16} />
                <span>{userData?.email || '—'}</span>
              </div>
              <div className="pd-item">
                <Phone size={16} />
                <span>{userData?.contactNumber || 'Add phone'}</span>
              </div>
              <div className="pd-item">
                <MapPin size={16} />
                <span>
                  {[userData?.city, userData?.state].filter(Boolean).join(', ') || 'Add location'}
                </span>
              </div>
              <div className="pd-item">
                <School size={16} />
                <span>{userData?.schoolName || 'Not specified'}</span>
              </div>
            </div>
          </section>
        </div>
      </main>

      <nav className="mobile-nav-bar">
        <Link to={`/profile/${currentUser?.uid}`} className="active">
          <LayoutDashboard size={20} />
        </Link>
        <Link to="/academic">
          <BookOpen size={20} />
        </Link>
        <Link to="/practice">
          <Target size={20} />
        </Link>
        <Link to="/">
          <User size={20} />
        </Link>
      </nav>
    </div>
  );
};

export default StudentProfile;
