import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/firebase.config';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const isStudentProfileComplete = (profile) => {
    if (!profile) return false;
    const hasClass = Boolean(String(profile.currentClass || '').trim());
    const hasGoal = Boolean(String(profile.goal || profile.examType || '').trim());
    return hasClass && hasGoal;
};

export const AuthProvider = ({ children }) => {
    const [currentUser, setCurrentUser] = useState(null);
    const [profile, setProfile] = useState(null);
    /** First auth resolution only — gates mounting the app shell. */
    const [initializing, setInitializing] = useState(true);
    /** True while Firestore profile is being fetched for the current user. */
    const [profileLoading, setProfileLoading] = useState(true);

    const loadProfile = useCallback(async (user) => {
        if (!user?.uid) {
            setProfile(null);
            return null;
        }
        try {
            const snap = await getDoc(doc(db, 'users', user.uid));
            const data = snap.exists() ? { uid: user.uid, ...snap.data() } : { uid: user.uid };
            setProfile(data);
            return data;
        } catch (err) {
            console.warn('Could not load user profile:', err);
            setProfile({ uid: user.uid });
            return { uid: user.uid };
        }
    }, []);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                try {
                    sessionStorage.removeItem('sharpchem_home_popup_seen');
                } catch {
                    /* ignore */
                }
            }

            setCurrentUser(user);

            if (!user) {
                setProfile(null);
                setProfileLoading(false);
                setInitializing(false);
                return;
            }

            // Keep profileLoading true until fetch finishes so ProtectedRoute
            // does not treat an existing account as "incomplete" mid-login.
            setProfileLoading(true);
            await loadProfile(user);
            setProfileLoading(false);
            setInitializing(false);
        });

        return unsubscribe;
    }, [loadProfile]);

    const value = {
        currentUser,
        profile,
        loading: initializing || (Boolean(currentUser) && profileLoading),
        profileLoading,
        refreshProfile: async () => {
            if (!currentUser) return null;
            setProfileLoading(true);
            const data = await loadProfile(currentUser);
            setProfileLoading(false);
            return data;
        },
        profileComplete: isStudentProfileComplete(profile),
    };

    return (
        <AuthContext.Provider value={value}>
            {!initializing && children}
        </AuthContext.Provider>
    );
};
