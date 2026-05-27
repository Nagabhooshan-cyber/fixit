import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import api from '../services/api';
import { auth } from '../services/firebase';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = async () => {
    try {
      const { data } = await api.get('/users/me');
      setUser(data.user);
    } catch {
      localStorage.removeItem('fixit_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const failedTokenSync = useRef(false);

  useEffect(() => {
    const token = localStorage.getItem('fixit_token');

    const restoreSession = async () => {
      if (token) await fetchMe();
      else setLoading(false);
    };

    restoreSession();

    if (!auth) return undefined;

    const unsubscribe = onAuthStateChanged(auth, async firebaseUser => {
      if (!firebaseUser) {
        failedTokenSync.current = false;
        setLoading(false);
        return;
      }

      if (localStorage.getItem('fixit_token') || failedTokenSync.current) {
        setLoading(false);
        return;
      }

      try {
        const idToken = await firebaseUser.getIdToken(true);
        const { data } = await api.post('/auth/google', { idToken });
        localStorage.setItem('fixit_token', data.token);
        setUser(data.user);
      } catch (err) {
        failedTokenSync.current = true;
        localStorage.removeItem('fixit_token');
        setUser(null);
        try { await signOut(auth); } catch (_) {}
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const login = (token, userData) => {
    localStorage.setItem('fixit_token', token);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('fixit_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, fetchMe }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
