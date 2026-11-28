import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useClassLocks } from '../../hooks/useClassLocks';
import { resolvePracticeClassId } from '../../utils/practiceRoutes';
import './initialPopup.css';

const InitialPopup = ({ isOpen, onClose }) => {
    const navigate = useNavigate();
    const { isLocked, ready } = useClassLocks();

    if (!isOpen) return null;

    const handleNavigation = (classId, examType) => {
        const firestoreId = resolvePracticeClassId(classId, examType);
        if (!ready || (firestoreId && isLocked(firestoreId))) return;
        onClose();
        navigate(`/class/${classId}/${examType}/chapterList`);
    };

    const categories = [
        { classId: '12', examType: 'jee', title: 'Class 12 (JEE)' },
        { classId: '12', examType: 'neet', title: 'Class 12 (NEET)' },
        { classId: '11', examType: 'jee', title: 'Class 11 (JEE)' },
        { classId: '11', examType: 'neet', title: 'Class 11 (NEET)' },
    ];

    return (
        <div className="initial-popup-overlay" onClick={onClose}>
            <div className="initial-popup-content" onClick={(e) => e.stopPropagation()}>
                <button className="initial-popup-close" onClick={onClose}>&times;</button>
                <h2 className="initial-popup-title">Where would you like to start?</h2>
                <p className="initial-popup-subtitle">Select your class and goal to begin practicing.</p>

                {!ready ? (
                    <p className="initial-popup-subtitle">Loading class access…</p>
                ) : (
                <div className="initial-popup-grid">
                    {categories.map((cat) => {
                        const firestoreId = resolvePracticeClassId(cat.classId, cat.examType);
                        const locked = isLocked(firestoreId);
                        return (
                            <div
                                key={`${cat.classId}-${cat.examType}`}
                                className={`initial-popup-card ${locked ? 'is-locked' : ''}`}
                            >
                                <h3 className="card-title">
                                    {cat.title}
                                    {locked ? <Lock size={14} aria-label="Locked" /> : null}
                                </h3>
                                <div className="card-actions">
                                    <button
                                        className="action-btn quiz-btn"
                                        disabled={locked}
                                        onClick={() => handleNavigation(cat.classId, cat.examType)}
                                    >
                                        {locked ? 'Locked' : 'Quizzes'}
                                    </button>
                                    <button
                                        className="action-btn practice-btn"
                                        disabled={locked}
                                        onClick={() => handleNavigation(cat.classId, cat.examType)}
                                    >
                                        {locked ? 'Locked' : 'Practice'}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
                )}
            </div>
        </div>
    );
};

export default InitialPopup;
