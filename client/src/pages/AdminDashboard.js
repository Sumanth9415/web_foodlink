import React, { useState, useEffect, useContext } from 'react';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import DonationsStatusPieChart from '../components/charts/DonationsStatusPieChart';
import UserRolesDoughnutChart from '../components/charts/UserRolesDoughnutChart';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import LiveTrackingMap from '../components/LiveTrackingMap';
import useRealtimeUpdates from '../hooks/useRealtimeUpdates';
const AdminDashboard = () => {
  const { user: adminUser } = useContext(AuthContext);
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserDetails, setShowUserDetails] = useState(false);
  const [reports, setReports] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [activeDeliveries, setActiveDeliveries] = useState([]);
  const [selectedDelivery, setSelectedDelivery] = useState(null);
  const [showDeliveryTracking, setShowDeliveryTracking] = useState(false);
  const [creatingSampleNGOs, setCreatingSampleNGOs] = useState(false);
  
  // Real-time updates for all active deliveries
  const {
    isConnected,
    locationUpdate,
    error: realtimeError
  } = useRealtimeUpdates(null, activeTab === 'monitoring');

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch stats, users, and reports in parallel
      const [statsResponse, usersResponse, reportsResponse] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
        api.get('/admin/reports?reportType=performance')
      ]);
      setStats(statsResponse.data);
      setUsers(usersResponse.data);
      setReports(reportsResponse.data);
      setError('');
    } catch (err) {
      setError('Failed to fetch admin data.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDeleteUser = async (userId) => {
    if (userId === adminUser._id) {
      alert("You cannot delete your own admin account.");
      return;
    }

    if (window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      try {
        await api.delete(`/admin/users/${userId}`);
        setUsers(prevUsers => prevUsers.filter(user => user._id !== userId));
      } catch (err) {
        alert('Failed to delete user.');
        console.error(err);
      }
    }
  };

  const handleViewUserDetails = async (userId) => {
    try {
      const response = await api.get(`/admin/users/${userId}`);
      setSelectedUser(response.data);
      setShowUserDetails(true);
    } catch (err) {
      console.error('Error fetching user details:', err);
      alert('Failed to fetch user details');
    }
  };

  const handleUpdateUserStatus = async (userId, isActive) => {
    try {
      await api.patch(`/admin/users/${userId}/status`, { isActive });
      setUsers(prevUsers => 
        prevUsers.map(user => 
          user._id === userId ? { ...user, isActive } : user
        )
      );
      alert('User status updated successfully');
    } catch (err) {
      console.error('Error updating user status:', err);
      alert('Failed to update user status');
    }
  };

  const handleCreateSampleNGOs = async () => {
    try {
      setCreatingSampleNGOs(true);
      const response = await api.post('/admin/create-sample-ngos');
      
      if (response.data.totalCreated > 0) {
        setError('');
        // Refresh users list
        await fetchData();
        alert(`Successfully created ${response.data.totalCreated} sample NGOs!\n\nCreated NGOs:\n${response.data.created.map(ngo => `- ${ngo.name} (${ngo.city}) - ${ngo.capacity}kg/day`).join('\n')}`);
      } else {
        alert('Sample NGOs already exist or no new ones were created.');
      }
    } catch (err) {
      setError('Failed to create sample NGOs');
      console.error(err);
      alert('Failed to create sample NGOs. Please try again.');
    } finally {
      setCreatingSampleNGOs(false);
    }
  };

  const handleGenerateReport = async (reportType, startDate, endDate) => {
    try {
      const response = await api.get(`/admin/reports?reportType=${reportType}&startDate=${startDate}&endDate=${endDate}`);
      setReports(response.data);
    } catch (err) {
      console.error('Error generating report:', err);
      alert('Failed to generate report');
    }
  };

  if (loading) {
    return <div className="text-center mt-8">Loading Admin Dashboard...</div>;
  }
  if (error) {
    return <div className="text-center mt-8 text-red-500">{error}</div>;
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Admin Dashboard</h1>

      {/* Tab Navigation */}
      <div className="mb-8">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'overview', name: 'Overview' },
              { id: 'users', name: 'User Management' },
              { id: 'analytics', name: 'Analytics' },
              { id: 'monitoring', name: 'Live Monitoring' },
              { id: 'reports', name: 'Reports' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.name}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* User Details Modal */}
      {showUserDetails && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold">User Details - {typeof selectedUser.user === 'object' && selectedUser.user ? selectedUser.user.name : 'Unknown'}</h3>
              <button
                onClick={() => setShowUserDetails(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold mb-4">User Information</h4>
                <div className="space-y-2">
                  <p><span className="font-medium">Name:</span> {typeof selectedUser.user === 'object' && selectedUser.user ? selectedUser.user.name : 'Unknown'}</p>
                  <p><span className="font-medium">Email:</span> {typeof selectedUser.user === 'object' && selectedUser.user ? selectedUser.user.email : 'Unknown'}</p>
                  <p><span className="font-medium">Role:</span> {selectedUser.user.role}</p>
                  <p><span className="font-medium">Status:</span> {selectedUser.user.isActive ? 'Active' : 'Inactive'}</p>
                  <p><span className="font-medium">Joined:</span> {new Date(selectedUser.user.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
              
              <div>
                <h4 className="font-semibold mb-4">Statistics</h4>
                <div className="space-y-2">
                  <p><span className="font-medium">Total Donations:</span> {selectedUser.stats.totalDonations}</p>
                  <p><span className="font-medium">Delivered:</span> {selectedUser.stats.deliveredDonations}</p>
                  <p><span className="font-medium">Success Rate:</span> {selectedUser.stats.successRate.toFixed(1)}%</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <>

          {/* Enhanced Stats Section */}
          {stats && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex items-center">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Users</p>
                    <p className="text-2xl font-semibold text-gray-900">{stats.users.total}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex items-center">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Donations</p>
                    <p className="text-2xl font-semibold text-gray-900">{stats.donations.total}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex items-center">
                  <div className="p-2 bg-orange-100 rounded-lg">
                    <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Delivered</p>
                    <p className="text-2xl font-semibold text-gray-900">{stats.donations.delivered}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex items-center">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">NGOs Supported</p>
                    <p className="text-2xl font-semibold text-gray-900">{stats.ngosSupported}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Additional Stats */}
          {stats && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex items-center">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2.5 5M7 13l2.5 5m6-5v6a2 2 0 01-2 2H9a2 2 0 01-2-2v-6m8 0V9a2 2 0 00-2-2H9a2 2 0 00-2 2v4.01" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Food Saved (kg)</p>
                    <p className="text-2xl font-semibold text-gray-900">{stats.totalFoodSaved.toFixed(1)}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex items-center">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">People Fed</p>
                    <p className="text-2xl font-semibold text-gray-900">{stats.totalPeopleFed}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex items-center">
                  <div className="p-2 bg-yellow-100 rounded-lg">
                    <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">CO2 Saved (kg)</p>
                    <p className="text-2xl font-semibold text-gray-900">{stats.totalCarbonSaved.toFixed(1)}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex items-center">
                  <div className="p-2 bg-red-100 rounded-lg">
                    <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Success Rate</p>
                    <p className="text-2xl font-semibold text-gray-900">{stats.successRate.toFixed(1)}%</p>
                  </div>
                </div>
              </div>
            </div>
          )}
          {/* Charts Section */}
          {stats && stats.charts && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              <div className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-xl font-semibold mb-4 text-center text-gray-700">Donations by Status</h3>
                <div className="relative h-80">
                  <DonationsStatusPieChart chartData={stats.charts.donationsByStatus} />
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-xl font-semibold mb-4 text-center text-gray-700">Users by Role</h3>
                <div className="relative h-80">
                  <UserRolesDoughnutChart chartData={stats.charts.usersByRole} />
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* User Management Tab */}
      {activeTab === 'users' && (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-semibold text-gray-700">User Management</h2>
            <button
              onClick={handleCreateSampleNGOs}
              disabled={creatingSampleNGOs}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:bg-green-400 transition-colors flex items-center space-x-2"
            >
              {creatingSampleNGOs ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  <span>Create Sample NGOs</span>
                </>
              )}
            </button>
          </div>
          <div className="bg-white shadow-md rounded-lg overflow-x-auto">
            <table className="min-w-full leading-normal">
              <thead>
                <tr>
                  <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase">Name</th>
                  <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase">Email</th>
                  <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase">Role</th>
                  <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                  <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(user => (
                  <tr key={user._id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 border-b border-gray-200 text-sm">{typeof user === 'object' && user ? user.name : 'Unknown'}</td>
                    <td className="px-5 py-4 border-b border-gray-200 text-sm">{typeof user === 'object' && user ? user.email : 'Unknown'}</td>
                    <td className="px-5 py-4 border-b border-gray-200 text-sm">
                      <span className="font-semibold">{user.role}</span>
                    </td>
                    <td className="px-5 py-4 border-b border-gray-200 text-sm">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        user.isActive ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'
                      }`}>
                        {user.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-4 border-b border-gray-200 text-sm">
                      <div className="flex space-x-2">
                        <button 
                          onClick={() => handleViewUserDetails(user._id)}
                          className="text-blue-600 hover:text-blue-900 text-sm"
                        >
                          View
                        </button>
                        <button 
                          onClick={() => handleUpdateUserStatus(user._id, !user.isActive)}
                          className="text-yellow-600 hover:text-yellow-900 text-sm"
                          disabled={user._id === adminUser._id}
                        >
                          {user.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button 
                          onClick={() => handleDeleteUser(user._id)}
                          className="text-red-600 hover:text-red-900 text-sm"
                          disabled={user._id === adminUser._id}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Analytics Tab */}
      {activeTab === 'analytics' && (
        <div>
          <h2 className="text-2xl font-semibold text-gray-700 mb-6">Analytics & Insights</h2>
          {stats && stats.aiInsights && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-lg font-semibold mb-4">AI Insights</h3>
                <div className="space-y-4">
                  {stats.aiInsights.insights && stats.aiInsights.insights.map((insight, index) => (
                    <div key={index} className="p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm text-blue-800">{insight}</p>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-lg font-semibold mb-4">Recommendations</h3>
                <div className="space-y-4">
                  {stats.aiInsights.recommendations && stats.aiInsights.recommendations.map((rec, index) => (
                    <div key={index} className="p-3 bg-green-50 rounded-lg">
                      <p className="text-sm text-green-800">{rec}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Live Monitoring Tab */}
      {activeTab === 'monitoring' && (
        <div>
          <h2 className="text-2xl font-semibold text-gray-700 mb-6">Live Delivery Monitoring</h2>
          
          {/* Connection Status */}
          <div className="mb-6">
            <div className="bg-white p-4 rounded-lg shadow-md">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Real-time Connection</h3>
                {isConnected ? (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                    <span className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"></span>
                    Connected
                  </span>
                ) : (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
                    <span className="w-2 h-2 bg-red-400 rounded-full mr-2"></span>
                    Disconnected
                  </span>
                )}
              </div>
              {realtimeError && (
                <p className="text-red-600 text-sm mt-2">{realtimeError}</p>
              )}
            </div>
          </div>

          {/* Active Deliveries List */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h3 className="text-lg font-semibold mb-4">Active Deliveries</h3>
              {activeDeliveries.length === 0 ? (
                <div className="text-center py-8">
                  <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                  </div>
                  <p className="text-gray-500">No active deliveries at the moment</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {activeDeliveries.map((delivery) => (
                    <div key={delivery._id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer"
                         onClick={() => {
                           setSelectedDelivery(delivery);
                           setShowDeliveryTracking(true);
                         }}>
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-semibold text-gray-900">{delivery.itemName}</h4>
                          <p className="text-sm text-gray-600">From: {delivery.donorId?.name || 'Unknown'}</p>
                          <p className="text-sm text-gray-600">To: {delivery.claimedByNGO?.name || 'Unknown'}</p>
                          <p className="text-sm text-gray-600">Volunteer: {delivery.deliveryBy?.name || 'Not assigned'}</p>
                        </div>
                        <div className="text-right">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            delivery.status === 'On The Way' ? 'bg-purple-100 text-purple-800' :
                            delivery.status === 'Accepted' ? 'bg-indigo-100 text-indigo-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {delivery.status}
                          </span>
                          <p className="text-sm text-gray-500 mt-1">{delivery.progress || 0}% Complete</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Map View */}
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h3 className="text-lg font-semibold mb-4">Delivery Map</h3>
              <div className="h-96 bg-gray-100 rounded-lg flex items-center justify-center">
                <p className="text-gray-500">Map view would be displayed here</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delivery Tracking Modal */}
      {showDeliveryTracking && selectedDelivery && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold">Delivery Tracking - {selectedDelivery.itemName}</h3>
              <button
                onClick={() => setShowDeliveryTracking(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold mb-4">Delivery Information</h4>
                <div className="space-y-2">
                  <p><span className="font-medium">From:</span> {selectedDelivery.donorId?.name || 'Unknown'}</p>
                  <p><span className="font-medium">To:</span> {selectedDelivery.claimedByNGO?.name || 'Unknown'}</p>
                  <p><span className="font-medium">Volunteer:</span> {selectedDelivery.deliveryBy?.name || 'Not assigned'}</p>
                  <p><span className="font-medium">Status:</span> {selectedDelivery.status}</p>
                  <p><span className="font-medium">Progress:</span> {selectedDelivery.progress || 0}%</p>
                </div>
              </div>
              
              <div>
                <h4 className="font-semibold mb-4">Route Map</h4>
                <LiveTrackingMap
                  donationId={selectedDelivery._id}
                  pickupLocation={selectedDelivery.pickupLocation}
                  deliveryLocation={selectedDelivery.deliveryLocation}
                  volunteerLocation={selectedDelivery.tracking?.currentLocation}
                  route={selectedDelivery.tracking?.route || []}
                  isLive={isConnected}
                  className="h-64 w-full"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reports Tab */}
      {activeTab === 'reports' && (
        <div>
          <h2 className="text-2xl font-semibold text-gray-700 mb-6">Reports</h2>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-4">Generate Report</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <select className="border border-gray-300 rounded-lg px-3 py-2">
                  <option value="donations">Donations Report</option>
                  <option value="users">Users Report</option>
                  <option value="performance">Performance Report</option>
                </select>
                <input type="date" className="border border-gray-300 rounded-lg px-3 py-2" />
                <input type="date" className="border border-gray-300 rounded-lg px-3 py-2" />
              </div>
              <button className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
                Generate Report
              </button>
            </div>
            
            {reports && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Report Results</h3>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <pre className="text-sm text-gray-700">{JSON.stringify(reports, null, 2)}</pre>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;