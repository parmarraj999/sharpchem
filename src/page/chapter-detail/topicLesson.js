import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  if (!url) return '';
  if (url.includes('youtu.be/')) {
    return url.split('youtu.be/')[1]?.split(/[?&]/)[0] || '';
  }
  if (url.includes('v=')) {
    return url.split('v=')[1]?.split('&')[0] || '';
  }
  if (url.includes('embed/')) {
    return url.split('embed/')[1]?.split(/[?&]/)[0] || '';
  }
  return '';
};

/** Non-YouTube URLs: keep as plain iframe src. */
const getPlainEmbedUrl = (url) => {
  if (!url || extractYoutubeId(url)) return '';
  return url;
};

let youtubeApiPromise = null;

const loadYoutubeApi = () => {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (youtubeApiPromise) return youtubeApiPromise;

  youtubeApiPromise = new Promise((resolve) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previous === 'function') previous();
      resolve(window.YT);
    };
    if (!document.getElementById('youtube-iframe-api')) {
      const tag = document.createElement('script');
      tag.id = 'youtube-iframe-api';
      tag.src = 'https://www.youtube.com/iframe_api';
      document.body.appendChild(tag);
    }
  });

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
  const playerRef = useRef(null);
  const playLoggedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const fetchTopic = async () => {
      if (!firestoreClassId || !chapterId || !topicId) {
        setLoading(false);
        setTopic(null);
        return;
      }

      setLoading(true);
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
  }, [firestoreClassId, chapterId, topicId]);

  // YouTube IFrame API — log first play per page visit
  useEffect(() => {
    playLoggedRef.current = false;
    const videoId = extractYoutubeId(topic?.videoUrl);
    const host = playerHostRef.current;
    if (!videoId || !host) return undefined;

    let destroyed = false;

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
        // Fresh mount node — YT.Player replaces the target element with an iframe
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
            onStateChange: (event) => {
              // 1 = PLAYING
              if (event.data === 1) {
                logPlay();
              }
            },
          },
        });
      })
      .catch((err) => {
        console.warn('YouTube API failed to load:', err);
      });

    return () => {
      destroyed = true;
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
              <div
                key={youtubeId}
                ref={playerHostRef}
                className="topic-lesson-yt-host"
                title={topic.name}
              />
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
