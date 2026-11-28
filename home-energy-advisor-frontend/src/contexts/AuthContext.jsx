import React, { createContext, useContext, useEffect, useState } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../services/firebase';

const AuthContext = createContext(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        const idToken = await fbUser.getIdToken();
        const previous = JSON.parse(localStorage.getItem('user') || '{}');
        const resolvedUser = {
          email: fbUser.email,
          uid: fbUser.uid,
          household_id: previous.household_id || 1,
        };
        localStorage.setItem('token', idToken);
        localStorage.setItem('user', JSON.stringify(resolvedUser));
        setUser(resolvedUser);
        setToken(idToken);
      } else {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
        setToken(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const login = async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const idToken = await cred.user.getIdToken();
    const nextUser = { email: cred.user.email, uid: cred.user.uid, household_id: 1 };
    localStorage.setItem('token', idToken);
    localStorage.setItem('user', JSON.stringify(nextUser));
    setToken(idToken);
    setUser(nextUser);
    return { token: idToken, user: nextUser };
  };

  const signup = async (email, password, firstName, lastName) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const idToken = await cred.user.getIdToken();
    const nextUser = { email: cred.user.email, uid: cred.user.uid, household_id: 1 };
    localStorage.setItem('token', idToken);
    localStorage.setItem('user', JSON.stringify(nextUser));
    setToken(idToken);
    setUser(nextUser);
    return { token: idToken, user: nextUser };
  };

  const logout = async () => {
    await signOut(auth);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  // Demo login that bypasses Firebase for quick previews
  const hardcodedLogin = async () => {
    const demoUser = {
      email: 'demo@energyadvisor.test',
      uid: 'demo-user-uid',
      household_id: 1,
    };
    const demoToken = 'demo-token';
    localStorage.setItem('token', demoToken);
    localStorage.setItem('user', JSON.stringify(demoUser));
    setToken(demoToken);
    setUser(demoUser);
    return { token: demoToken, user: demoUser };
  };

  const value = { user, token, loading, login, signup, logout, hardcodedLogin };
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};