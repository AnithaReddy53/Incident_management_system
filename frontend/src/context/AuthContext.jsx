import { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import AuthContext from './AuthContextValue';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('fixo-token')));

  useEffect(() => {
    const token = localStorage.getItem('fixo-token');
    if (!token) return;

    api.get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch((error) => {
        if (error.response?.status === 401) localStorage.removeItem('fixo-token');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    function handleUnauthorized() {
      setUser(null);
      setLoading(false);
    }

    window.addEventListener('fixo:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('fixo:unauthorized', handleUnauthorized);
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    async signIn(credentials, role = 'user') {
      const loginPath = {
        user: '/auth/login',
        admin: '/auth/admin-login',
        it_employee: '/auth/it-login',
      }[role];
      if (!loginPath) throw new Error('Unsupported account role.');
      const { data } = await api.post(loginPath, credentials);
      localStorage.setItem('fixo-token', data.token);
      setUser(data.user);
    },
    async signUp(details) {
      const { data } = await api.post('/auth/register', details);
      localStorage.setItem('fixo-token', data.token);
      setUser(data.user);
    },
    signOut() {
      localStorage.removeItem('fixo-token');
      setUser(null);
    },
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
