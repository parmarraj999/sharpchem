import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Download, Target, FileText } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase/firebase.config';
import { useAuth } from '../../context/AuthContext';
import { saveLessonView } from '../../utils/lessonViews';
import {
  resolvePracticeClassId,
  practiceQuestionsPath,
  academicsChapterPath,
  parseFirestoreClassId,
} from '../../utils/practiceRoutes';
import './topicLesson.css';

const isProbablyPdf = (url) => /\.pdf(\?|#|$)/i.test(url) || /application%2Fpdf/i.test(url);
const isProbablyImage = (url) => /\.(png|jpe?g|gif|webp|svg)(\?|#|$)/i.test(url);

const extractYoutubeId = (url) => {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();

  const patterns = [
    /(?:youtube\.com\/watch\?(?:[^#]*&)?v=|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/shorts\/|youtube\.com\/live\/|youtu\.be\/)([A-Za-z0-9_-]{6,})/i,
  ];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match?.[1]) return match[1];
  }

  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
  return '';
};

const youtubeEmbedSrc = (videoId) =>
  `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&enablejsapi=1`;

/** Non-YouTube URLs: keep as plain iframe src. */
const getPlainEmbedUrl = (url) => {
  if (!url || extractYoutubeId(url)) return '';
  return url;
};

let youtubeApiPromise = null;

const loadYoutubeApi = () => {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.YT?.Player) return Promise.resolve(window.YT);

  if (!youtubeApiPromise) {
    youtubeApiPromise = new Promise((resolve) => {
      const finish = () => {
        if (window.YT?.Player) resolve(window.YT);
      };

      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof previous === 'function') previous();
        finish();
      };

      if (!document.getElementById('youtube-iframe-api')) {
        const tag = document.createElement('script');
        tag.id = 'youtube-iframe-api';
        tag.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(tag);
      } else if (window.YT?.loaded || window.YT?.Player) {
        finish();
      } else if (typeof window.YT?.ready === 'function') {
        window.YT.ready(finish);
      } else {
        // Script already in DOM; poll briefly in case ready already fired
        let tries = 0;
        const timer = window.setInterval(() => {
          tries += 1;
          if (window.YT?.Player) {
            window.clearInterval(timer);
            finish();
          } else if (tries > 50) {
            window.clearInterval(timer);
          }
        }, 100);
      }
    });
  }

  return youtubeApiPromise;
};

const TopicLessonPage = () => {
  const { id, examType, chapterId, topicId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const firestoreClassId = useMemo(
    () => resolvePracticeClassId(id, examType) || location.state?.classId || null,
    [id, examType, location.state?.classId]
  );

  const [topic, setTopic] = useState(
    location.state?.topic && location.state.topic.id === topicId
      ? location.state.topic
      : null
  );
  const [loading, setLoading] = useState(!topic);

  const playerHostRef = useRef(null);
  const [playerHostEl, setPlayerHostEl] = useState(null);
  const playerRef = useRef(null);
  const playLoggedRef = useRef(false);
  const [ytApiFailed, setYtApiFailed] = useState(false);

  const setPlayerHost = useCallback((node) => {
    playerHostRef.current = node;
    setPlayerHostEl(node);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchTopic = async () => {
      if (!firestoreClassId || !chapterId || !topicId) {
        if (!cancelled) {
          setLoading(false);
          setTopic(null);
        }
        return;
      }

      // Keep existing topic mounted while refreshing — avoids killing the YT player
      if (!topic) setLoading(true);

      try {
        const topicRef = doc(
          db,
          'class_data',
          firestoreClassId,
          'chapters',
          chapterId,
          'topics',
          topicId
        );
        const snap = await getDoc(topicRef);
        if (!cancelled) {
          setTopic(snap.exists() ? { id: snap.id, ...snap.data() } : null);
        }
      } catch (error) {
        console.error('Error fetching topic lesson:', error);
        if (!cancelled) setTopic(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchTopic();
    return () => {
      cancelled = true;
    };
    // Intentionally omit `topic` — only refetch when route identity changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firestoreClassId, chapterId, topicId]);

  // YouTube IFrame API — mount player + log first play per page visit
  useEffect(() => {
    playLoggedRef.current = false;
    setYtApiFailed(false);

    const videoId = extractYoutubeId(topic?.videoUrl);
    const host = playerHostEl;
    if (!videoId || !host) return undefined;

    let destroyed = false;
    let failTimer;

    const logPlay = async () => {
      if (playLoggedRef.current || !currentUser?.uid || !topicId) return;
      playLoggedRef.current = true;
      await saveLessonView({
        uid: currentUser.uid,
        displayName: currentUser.displayName || '',
        email: currentUser.email || '',
        classId: firestoreClassId || '',
        chapterId: chapterId || '',
        topicId,
        topicName: topic?.name || '',
        videoUrl: topic?.videoUrl || '',
        examType: examType || '',
        event: 'play_started',
      });
    };

    failTimer = window.setTimeout(() => {
      if (!destroyed && !playerRef.current) {
        setYtApiFailed(true);
      }
    }, 4000);

    loadYoutubeApi()
      .then((YT) => {
        if (destroyed || !playerHostRef.current) return;
        if (playerRef.current?.destroy) {
          try {
            playerRef.current.destroy();
          } catch {
            /* ignore */
          }
          playerRef.current = null;
        }

        playerHostRef.current.innerHTML = '';
        const mount = document.createElement('div');
        mount.className = 'topic-lesson-yt-mount';
        playerHostRef.current.appendChild(mount);

        playerRef.current = new YT.Player(mount, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            rel: 0,
            modestbranding: 1,
            origin: typeof window !== 'undefined' ? window.location.origin : undefined,
          },
          events: {
            onReady: () => {
              if (failTimer) window.clearTimeout(failTimer);
            },
            onStateChange: (event) => {
              if (event.data === 1) {
                logPlay();
              }
            },
            onError: () => {
              if (!destroyed) setYtApiFailed(true);
            },
          },
        });
      })
      .catch((err) => {
        console.warn('YouTube API failed to load:', err);
        if (!destroyed) setYtApiFailed(true);
      });

    return () => {
      destroyed = true;
      if (failTimer) window.clearTimeout(failTimer);
      if (playerRef.current?.destroy) {
        try {
          playerRef.current.destroy();
        } catch {
          /* ignore */
        }
        playerRef.current = null;
      }
    };
  }, [
    playerHostEl,
    topic?.videoUrl,
    topic?.name,
    topicId,
    chapterId,
    firestoreClassId,
    examType,
    currentUser,
  ]);

  const handleBack = () => {
    const track =
      id && examType
        ? { id, examType }
        : parseFirestoreClassId(firestoreClassId);
    if (track) {
      navigate(academicsChapterPath(track.id, track.examType, chapterId));
      return;
    }
    navigate('/academic');
  };

  const handlePractice = () => {
    if (!id || !examType || !chapterId) return;
    navigate(practiceQuestionsPath(id, examType, chapterId));
  };

  if (loading) {
    return (
      <div className="topic-lesson-page">
        <div className="topic-lesson-inner">
          <p className="topic-lesson-loading">Loading topic...</p>
        </div>
      </div>
    );
  }

  if (!topic) {
    return (
      <div className="topic-lesson-page">
        <div className="topic-lesson-inner">
          <p className="topic-lesson-loading">Topic not found.</p>
          <button type="button" className="topic-lesson-back-inline" onClick={handleBack}>
            Back to chapter
          </button>
        </div>
      </div>
    );
  }

  const youtubeId = extractYoutubeId(topic.videoUrl);
  const plainEmbedUrl = getPlainEmbedUrl(topic.videoUrl);
  const noteUrl = topic.noteUrl || '';

  return (
    <div className="topic-lesson-page">
      <div className="topic-lesson-inner">
        <header className="topic-lesson-header">
          <button type="button" className="topic-lesson-back" onClick={handleBack} aria-label="Back to chapter">
            <ArrowLeft size={22} />
          </button>
          <div>
            <h1 className="topic-lesson-title">{topic.name}</h1>
            {topic.description && (
              <p className="topic-lesson-desc">{topic.description}</p>
            )}
          </div>
        </header>

        <section className="topic-lesson-section">
          <h2 className="topic-lesson-section-title">Video Lesson</h2>
          {youtubeId ? (
            <div className="topic-lesson-video">
              {ytApiFailed ? (
                <iframe
                  src={youtubeEmbedSrc(youtubeId)}
                  title={topic.name}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : (
                <div
                  key={youtubeId}
                  ref={setPlayerHost}
                  className="topic-lesson-yt-host"
                  title={topic.name}
                />
              )}
            </div>
          ) : plainEmbedUrl ? (
            <div className="topic-lesson-video">
              <iframe
                src={plainEmbedUrl}
                title={topic.name}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="topic-lesson-empty">
              <p>No video uploaded for this topic yet.</p>
            </div>
          )}
        </section>

        <section className="topic-lesson-section">
          <h2 className="topic-lesson-section-title">Notes</h2>
          {noteUrl ? (
            <div className="topic-lesson-notes">
              <div className="topic-lesson-notes-copy">
                <p className="topic-lesson-notes-title">
                  <FileText size={18} /> Topic notes available
                </p>
                <p className="topic-lesson-notes-sub">Open or download the PDF / image for this topic.</p>
              </div>
              <a
                className="topic-lesson-notes-btn"
                href={noteUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Download size={18} />
                Open Notes
              </a>
              {isProbablyPdf(noteUrl) && (
                <iframe className="topic-lesson-notes-frame" title={`${topic.name} notes`} src={noteUrl} />
              )}
              {isProbablyImage(noteUrl) && (
                <img className="topic-lesson-notes-image" src={noteUrl} alt={`${topic.name} notes`} />
              )}
            </div>
          ) : (
            <div className="topic-lesson-empty">
              <p>No notes uploaded for this topic yet.</p>
            </div>
          )}
        </section>

        <section className="topic-lesson-practice">
          <div>
            <h2 className="topic-lesson-section-title">Practice</h2>
            <p className="topic-lesson-notes-sub">
              Try practice questions for this topic when you are ready.
            </p>
          </div>
          <button type="button" className="topic-lesson-practice-btn" onClick={handlePractice}>
            <Target size={18} />
            Practice questions
          </button>
        </section>
      </div>
    </div>
  );
};

export default TopicLessonPage;
