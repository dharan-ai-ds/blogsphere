import React, { createContext, useState, useEffect, useContext } from 'react';
import api, { setAccessToken, getAccessToken } from '../api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Perform silent token refresh on application load
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // Attempt to call the refresh endpoint to obtain a new access token
        const res = await api.post('/auth/refresh');
        const { accessToken, user } = res.data;
        setAccessToken(accessToken);
        setUser(user);
      } catch (error) {
        // Refresh token might be missing or expired, meaning user is unauthenticated
        setAccessToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  // Login handler
  const login = async (email, password) => {
    try {
      const res = await api.post('/auth/login', { email, password });
      const { accessToken, user: loggedInUser } = res.data;
      setAccessToken(accessToken);
      setUser(loggedInUser);
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.error || 'Invalid email or password';
      return { success: false, error: message };
    }
  };

  // Register handler
  const register = async (email, username, password, name) => {
    try {
      const res = await api.post('/auth/register', { email, username, password, name });
      return { success: true, message: res.data.message };
    } catch (error) {
      const errors = error.response?.data?.errors || { error: [error.response?.data?.error || 'Registration failed'] };
      return { success: false, errors };
    }
  };

  // Logout handler
  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Logout request failed', error);
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  // Update profile in local auth context state
  const updateUserState = (updatedUser) => {
    setUser(updatedUser);
  };

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    updateUserState,
    isAdmin: user?.role === 'ADMIN',
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
