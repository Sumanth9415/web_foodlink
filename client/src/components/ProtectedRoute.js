import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const ProtectedRoute = ({ allowedRoles, children }) => {
  const { user } = useContext(AuthContext);

  // 1. Check if user is logged in
  if (!user) {
    // If not, redirect to the login page
    return <Navigate to="/login" replace />;
  }

  // 2. Check if the user's role is in the list of allowed roles
  const isAuthorized = allowedRoles.includes(user.role);

  if (!isAuthorized) {
    // If not authorized, you could redirect to a generic "Unauthorized" page
    // or back to the home page. For now, we'll redirect home.
    return <Navigate to="/" replace />;
  }

  // 3. If logged in and authorized, render the child component
  return children;
};

export default ProtectedRoute;