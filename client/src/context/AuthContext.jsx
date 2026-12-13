import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../api/client.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('ag_token'));

  useEffect(() => {
    if (!localStorage.getItem('ag_token')) return;
    api.get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem('ag_token'))
      .finally(() => setLoading(false));
  }, []);

  const signIn = useCallback(({ token, user: u }) => {
    localStorage.setItem('ag_token', token);
    setUser(u);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem('ag_token');
    setUser(null);
  }, []);

  return <AuthContext.Provider value={{ user, loading, signIn, signOut }}>{children}</AuthContext.Provider>;
}
