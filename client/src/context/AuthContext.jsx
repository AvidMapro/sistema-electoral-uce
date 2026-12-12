import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [procesoInfo, setProcesoInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshProceso = useCallback(async () => {
    try {
      const data = await apiRequest('/proceso/activo');
      setProcesoInfo(data);
    } catch {
      setProcesoInfo(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      return;
    }
    try {
      const data = await apiRequest('/auth/me');
      setUser(data.user);
    } catch {
      setStoredToken(null);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    Promise.all([refreshProceso(), refreshUser()]).finally(() => setLoading(false));
  }, [refreshProceso, refreshUser]);

  const loginVotante = async (cedula, clave) => {
    const data = await apiRequest('/auth/login-votante', {
      method: 'POST',
      body: { cedula, clave },
    });
    setStoredToken(data.token);
    setUser(data.user);
    await refreshProceso();
    return data.user;
  };

  const loginAdmin = async (username, password) => {
    const data = await apiRequest('/auth/login-admin', {
      method: 'POST',
      body: { username, password },
    });
    setStoredToken(data.token);
    setUser(data.user);
    await refreshProceso();
    return data.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        procesoInfo,
        loading,
        loginVotante,
        loginAdmin,
        logout,
        refreshUser,
        refreshProceso,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
