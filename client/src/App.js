import React from 'react';
import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProtectedRoute from './components/ProtectedRoute'; // Import the guard
import DonorDashboard from './pages/DonorDashboard'; // Import the real dashboard
import NgoDashboard from './pages/NgoDashboard'; 
import VolunteerDashboard from './pages/VolunteerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import CommunityPage from './pages/CommunityPage';
import ErrorBoundary from './components/ErrorBoundary';
function App() {
  return (
    <ErrorBoundary>
      <div className="flex flex-col min-h-screen bg-gray-50">
        <Navbar />
        <main className="flex-grow container mx-auto p-4">
          <Routes>
              <Route path="/" element={<div>Home Page - Welcome to ReFoodLink!</div>} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              
              {/* Placeholder for dashboard routes - we will make these protected later */}
              <Route path="/donor/dashboard" element={
                <ProtectedRoute allowedRoles={['Donor']}>
                  <DonorDashboard />
                </ProtectedRoute>
              } />
              <Route path="/ngo/dashboard" element={
                <ProtectedRoute allowedRoles={['NGO']}>
                  <NgoDashboard />
                </ProtectedRoute>
              } />
              <Route path="/volunteer/dashboard" element={<ProtectedRoute allowedRoles={['Volunteer']}><VolunteerDashboard /></ProtectedRoute>} />
              <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['Admin']}><AdminDashboard /></ProtectedRoute>} />
              <Route path="/community" element={<CommunityPage />} />
          </Routes>
        </main>
      </div>
    </ErrorBoundary>
  );
}

export default App;