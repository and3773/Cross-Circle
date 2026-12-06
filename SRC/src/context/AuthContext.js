import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebase';
import { subscribeUser } from '../services/userService';

const AuthContext = createContext({ user: null, profile: null, initializing: true });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) setProfile(null);
      setInitializing(false);
    });
  }, []);

  // Perfil do Firestore em tempo real (nome, pontuação, estatísticas).
  useEffect(() => {
    if (!user) return undefined;
    return subscribeUser(user.uid, setProfile);
  }, [user?.uid]);

  return (
    <AuthContext.Provider value={{ user, profile, initializing }}>{children}</AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
