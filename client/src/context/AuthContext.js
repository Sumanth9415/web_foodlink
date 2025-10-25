import React, { createContext, useState, useEffect } from 'react';
// REMOVE: import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { jwtDecode } from 'jwt-decode'; 
export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // REMOVE: const navigate = useNavigate();

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const userData = JSON.parse(storedUser);
          if (userData.token) {
            const decodedToken = jwtDecode(userData.token);
            if (decodedToken.exp * 1000 < Date.now()) {
              localStorage.removeItem('user'); // Just remove item, no navigate
              setUser(null);
            } else {
              setUser(userData);
            }
          } else {
            // Invalid token format, remove from storage
            localStorage.removeItem('user');
            setUser(null);
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        localStorage.removeItem('user');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const userData = response.data;
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
      return userData; // Return user data on success
    } catch (error) {
      console.error('Login failed:', error);
      return false; // Return false on failure
    }
  };

  const register = async (registrationData) => {
    try {
      const response = await api.post('/auth/register', registrationData);
      const userData = response.data;
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
      return userData; // Return user data on success
    } catch (error) {
      console.error('Registration failed:', error);
      return false; // Return false on failure
    }
  };

  const logout = () => {
    localStorage.removeItem('user');
    setUser(null);
    // The component that calls logout will handle navigation
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};