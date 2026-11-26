import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, tokenStorage } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [department, setDepartment] = useState('citizenship'); // 'citizenship' | 'nid'
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = tokenStorage.get();
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => {
        if (res?.user) {
          setUser(res.user);
          setDepartment(res.user.department === 'nid' ? 'nid' : 'citizenship');
        }
      })
      .catch(() => {
        tokenStorage.clear();
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    tokenStorage.set(res.token);
    setUser(res.user);
    setDepartment(res.user.department === 'nid' ? 'nid' : 'citizenship');
    return res.user;
  };

  const logout = () => {
    tokenStorage.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        department,
        setDepartment,
        isAuthenticated: Boolean(user),
        loading,
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
