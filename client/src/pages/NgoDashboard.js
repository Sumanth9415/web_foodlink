import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import LiveTrackingMap from '../components/LiveTrackingMap';
import useRealtimeUpdates from '../hooks/useRealtimeUpdates';

const NgoDashboard = () => {
  const [availableDonations, setAvailableDonations] = useState([]);
  const [myClaimedDonations, setMyClaimedDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({
    totalClaimed: 0,
    totalDelivered: 0,
    totalFoodReceived: 0,
    totalPeopleServed: 0
  });
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [showTracking, setShowTracking] = useState(false);
  const [trackingData, setTrackingData] = useState(null);
  
  // Real-time updates for tracking
  const {
    isConnected,
    locationUpdate,
    error: realtimeError
  } = useRealtimeUpdates(selectedDonation?._id, showTracking);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [availableResponse, claimedResponse] = await Promise.all([
          api.get('/donations/available'),
          api.get('/donations/myclaimed')
        ]);
        
        setAvailableDonations(availableResponse.data);
        setMyClaimedDonations(claimedResponse.data);
        
        // Calculate stats
        const totalClaimed = claimedResponse.data.length;
        const totalDelivered = claimedResponse.data.filter(d => d.status === 'Delivered').length;
        const totalFoodReceived = claimedResponse.data.reduce((sum, d) => sum + (d.weight || 0), 0);
        const totalPeopleServed = claimedResponse.data.reduce((sum, d) => sum + (d.peopleFed || 0), 0);
        
        setStats({
          totalClaimed,
          totalDelivered,
          totalFoodReceived,
          totalPeopleServed
        });
        
        setError('');
      } catch (err) {
        setError('Failed to fetch donations data.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleClaimDonation = async (donationId) => {
    try {
      console.log('Claiming donation:', donationId);
      
      // Make the API call to claim the donation
      const response = await api.put(`/donations/${donationId}/claim`);
      console.log('Claim response:', response.data);
      
      // Remove the donation from available list and add to claimed list
      setAvailableDonations(prevDonations => 
        prevDonations.filter(donation => donation._id !== donationId)
      );
      setMyClaimedDonations(prevClaimed => [response.data, ...prevClaimed]);
      
      setError(''); // Clear any previous errors

    } catch (err) {
      console.error('Error claiming donation:', err);
      setError(`Failed to claim donation: ${err.response?.data?.message || err.message || 'It may have already been taken.'}`);
      
      // Refetch donations to get the latest list
      const fetchData = async () => {
        try {
          const [availableResponse, claimedResponse] = await Promise.all([
            api.get('/donations/available'),
            api.get('/donations/myclaimed')
          ]);
          setAvailableDonations(availableResponse.data);
          setMyClaimedDonations(claimedResponse.data);
        } catch (fetchErr) {
          console.error('Error refetching donations:', fetchErr);
        }
      };
      fetchData();
    }
  };

  const handleViewDetails = (donation) => {
    setSelectedDonation(donation);
    setShowDetails(true);
  };

  const handleViewTracking = async (donation) => {
    try {
      const response = await api.get(`/donations/${donation._id}/tracking`);
      setTrackingData(response.data);
      setSelectedDonation(donation);
      setShowTracking(true);
    } catch (err) {
      console.error('Error fetching tracking data:', err);
      setError('Failed to fetch tracking data');
    }
  };

  const handleSubmitFeedback = async (donationId, rating, comment) => {
    try {
      await api.post(`/donations/${donationId}/feedback`, {
        rating,
        comment,
        feedbackType: 'ngo'
      });
      alert('Feedback submitted successfully!');
    } catch (err) {
      console.error('Error submitting feedback:', err);
      alert('Failed to submit feedback');
    }
  };

  if (loading) {
    return <div className="text-center mt-8">Loading available donations...</div>;
  }

  if (error) {
    return <div className="text-center mt-8 text-red-500">{error}</div>;
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Claimed</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.totalClaimed}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Delivered</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.totalDelivered}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <div className="p-2 bg-orange-100 rounded-lg">
              <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2.5 5M7 13l2.5 5m6-5v6a2 2 0 01-2 2H9a2 2 0 01-2-2v-6m8 0V9a2 2 0 00-2-2H9a2 2 0 00-2 2v4.01" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Food Received (kg)</p>
              <p className="text-2xl font-semibold text-gray-900">{typeof stats.totalFoodReceived === 'object' ? JSON.stringify(stats.totalFoodReceived) : stats.totalFoodReceived.toFixed(1)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">People Served</p>
              <p className="text-2xl font-semibold text-gray-900">{typeof stats.totalPeopleServed === 'object' ? JSON.stringify(stats.totalPeopleServed) : stats.totalPeopleServed}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Details Modal */}
      {showDetails && selectedDonation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold">{selectedDonation.itemName}</h3>
              <button
                onClick={() => setShowDetails(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Quantity</p>
                  <p className="font-semibold">{typeof selectedDonation.quantity === 'object' ? JSON.stringify(selectedDonation.quantity) : selectedDonation.quantity}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Category</p>
                  <p className="font-semibold">{selectedDonation.category || 'Other'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Food Type</p>
                  <p className="font-semibold">{selectedDonation.foodType}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Expiry</p>
                  <p className="font-semibold">{new Date(selectedDonation.expiryDate).toLocaleDateString()}</p>
                </div>
              </div>
              
              {selectedDonation.description && (
                <div>
                  <p className="text-sm text-gray-600">Description</p>
                  <p className="font-semibold">{selectedDonation.description}</p>
                </div>
              )}
              
              {selectedDonation.aiRecommendations && selectedDonation.aiRecommendations.length > 0 && (
                <div>
                  <p className="text-sm text-gray-600">AI Recommendations</p>
                  <div className="space-y-2">
                    {selectedDonation.aiRecommendations.map((rec, index) => (
                      <div key={index} className="bg-blue-50 p-3 rounded-lg">
                        <p className="font-semibold">Score: {rec.score}%</p>
                        <p className="text-sm text-gray-600">Reasons: {rec.reasons.join(', ')}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tracking Modal */}
      {showTracking && selectedDonation && trackingData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold">Delivery Tracking - {selectedDonation.itemName}</h3>
              <button
                onClick={() => setShowTracking(false)}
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
                  <p><span className="font-medium">From:</span> {trackingData.participants?.donor || 'Unknown'}</p>
                  <p><span className="font-medium">To:</span> {trackingData.participants?.ngo || 'Unknown'}</p>
                  <p><span className="font-medium">Volunteer:</span> {trackingData.participants?.volunteer || 'Not assigned'}</p>
                  <p><span className="font-medium">Status:</span> {trackingData.donation?.status || 'Unknown'}</p>
                  <p><span className="font-medium">Progress:</span> {trackingData.donation?.progress || 0}%</p>
                </div>
                
                {/* Real-time Connection Status */}
                <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                  <h5 className="font-semibold text-blue-800 mb-2">Live Tracking</h5>
                  {isConnected ? (
                    <div className="flex items-center">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        <span className="w-2 h-2 bg-green-400 rounded-full mr-1 animate-pulse"></span>
                        Live Updates Active
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        <span className="w-2 h-2 bg-gray-400 rounded-full mr-1"></span>
                        Connection Lost
                      </span>
                    </div>
                  )}
                  {realtimeError && (
                    <p className="text-red-600 text-sm mt-2">{realtimeError}</p>
                  )}
                </div>
              </div>
              
              <div>
                <h4 className="font-semibold mb-4">Route Map</h4>
                <LiveTrackingMap
                  donationId={trackingData.donation?.id}
                  pickupLocation={trackingData.tracking?.pickupLocation}
                  deliveryLocation={trackingData.tracking?.deliveryLocation}
                  volunteerLocation={locationUpdate?.location || trackingData.tracking?.currentLocation}
                  route={trackingData.tracking?.route || []}
                  isLive={isConnected && locationUpdate}
                  className="h-64 w-full"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Available Donations */}
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Available Donations</h2>

          {availableDonations.length === 0 ? (
            <div className="text-center mt-10">
              <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
              <p className="text-gray-500 text-lg">No donations are currently available.</p>
              <p className="text-gray-400 text-sm mt-2">Please check back later for new donations.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {availableDonations.map((donation) => (
                <div key={donation._id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow duration-300">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{donation.itemName}</h3>
                      <p className="text-sm text-gray-600">From: {typeof donation.donorId === 'object' && donation.donorId ? donation.donorId.name : 'Unknown'}</p>
                    </div>
                    <div className="flex space-x-2">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        donation.foodType === 'Perishable' ? 'bg-red-200 text-red-800' : 'bg-green-200 text-green-800'
                      }`}>
                        {donation.foodType}
                      </span>
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        donation.urgency === 'Critical' ? 'bg-red-200 text-red-800' :
                        donation.urgency === 'High' ? 'bg-orange-200 text-orange-800' :
                        donation.urgency === 'Medium' ? 'bg-yellow-200 text-yellow-800' :
                        'bg-gray-200 text-gray-800'
                      }`}>
                        {donation.urgency}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-sm text-gray-600">Quantity</p>
                      <p className="font-semibold">{typeof donation.quantity === 'object' ? JSON.stringify(donation.quantity) : donation.quantity}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Category</p>
                      <p className="font-semibold">{donation.category || 'Other'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Expiry</p>
                      <p className="font-semibold">{new Date(donation.expiryDate).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Location</p>
                      <p className="font-semibold text-sm">{typeof donation.pickupLocation === 'object' && donation.pickupLocation ? donation.pickupLocation.address : 'Unknown Location'}</p>
                    </div>
                  </div>

                  {donation.description && (
                    <div className="mb-4">
                      <p className="text-sm text-gray-600">Description</p>
                      <p className="text-sm text-gray-800">{donation.description}</p>
                    </div>
                  )}

                  {donation.aiRecommendations && donation.aiRecommendations.length > 0 && (
                    <div className="mb-4">
                      <p className="text-sm text-gray-600">AI Match Score</p>
                      <div className="flex space-x-2">
                        {donation.aiRecommendations.slice(0, 3).map((rec, index) => (
                          <span key={index} className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">
                            {rec.score}%
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleViewDetails(donation)}
                      className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition duration-300 text-sm font-medium"
                    >
                      View Details
                    </button>
                    <button
                      onClick={() => handleClaimDonation(donation._id)}
                      className="flex-1 bg-orange-600 text-white py-2 px-4 rounded-lg hover:bg-orange-700 transition duration-300 text-sm font-medium"
                    >
                      Claim Donation
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* My Claimed Donations */}
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-6">My Claimed Donations</h2>
          {myClaimedDonations.length === 0 ? (
            <div className="text-center mt-10">
              <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-gray-500 text-lg">You haven't claimed any donations yet.</p>
              <p className="text-gray-400 text-sm mt-2">Browse available donations to get started.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {myClaimedDonations.map((donation) => (
                <div key={donation._id} className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{donation.itemName}</h3>
                      <p className="text-sm text-gray-600">From: {typeof donation.donorId === 'object' && donation.donorId ? donation.donorId.name : 'Unknown'}</p>
                    </div>
                    <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                      donation.status === 'Claimed' ? 'bg-yellow-200 text-yellow-800' :
                      donation.status === 'Accepted' ? 'bg-indigo-200 text-indigo-800' :
                      donation.status === 'On The Way' ? 'bg-purple-200 text-purple-800' :
                      donation.status === 'Delivered' ? 'bg-green-200 text-green-800' :
                      'bg-gray-200 text-gray-800'
                    }`}>
                      {donation.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-sm text-gray-600">Quantity</p>
                      <p className="font-semibold">{typeof donation.quantity === 'object' ? JSON.stringify(donation.quantity) : donation.quantity}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Status</p>
                      <p className="font-semibold">{donation.status}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Claimed</p>
                      <p className="font-semibold">{new Date(donation.claimedAt || donation.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Volunteer</p>
                      <p className="font-semibold">{typeof donation.deliveryBy === 'object' && donation.deliveryBy ? donation.deliveryBy.name : 'Not assigned'}</p>
                    </div>
                  </div>

                  <div className="flex space-x-2">
                    {donation.status !== 'Uploaded' && (
                      <button
                        onClick={() => handleViewTracking(donation)}
                        className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition duration-300 text-sm font-medium"
                      >
                        Track Delivery
                      </button>
                    )}
                    
                    {donation.status === 'Delivered' && !donation.ngoFeedback && (
                      <button
                        onClick={() => {
                          const rating = prompt('Rate this delivery (1-5):');
                          const comment = prompt('Add a comment (optional):');
                          if (rating && rating >= 1 && rating <= 5) {
                            handleSubmitFeedback(donation._id, parseInt(rating), comment || '');
                          }
                        }}
                        className="flex-1 bg-yellow-600 text-white py-2 px-4 rounded-lg hover:bg-yellow-700 transition duration-300 text-sm font-medium"
                      >
                        Rate & Review
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NgoDashboard;