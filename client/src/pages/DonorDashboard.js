import React, { useState, useEffect } from 'react';
import api from '../services/api';
import Modal from '../components/Modal';
import CreateDonationForm from '../components/CreateDonationForm';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import LiveTrackingMap from '../components/LiveTrackingMap';
import useRealtimeUpdates from '../hooks/useRealtimeUpdates';

const DonorDashboard = () => {
  const [myDonations, setMyDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [showTracking, setShowTracking] = useState(false);
  const [stats, setStats] = useState({
    totalDonations: 0,
    deliveredDonations: 0,
    totalFoodSaved: 0,
    totalPeopleFed: 0,
    totalCarbonSaved: 0
  });
  const [trackingData, setTrackingData] = useState(null);
  
  // Real-time updates for tracking
  const {
    isConnected,
    locationUpdate,
    error: realtimeError
  } = useRealtimeUpdates(selectedDonation?.donation?.id, showTracking);

  // Debug: Log when component mounts
  console.log('DonorDashboard component mounted');

  // This function adds the new donation to our state for an instant UI update
  const handleDonationCreated = (newDonation) => {
    setMyDonations([newDonation, ...myDonations]);
  };

  useEffect(() => {
    const fetchDonations = async () => {
      try {
        setLoading(true);
        console.log('Fetching donations...');
        const response = await api.get('/donations/mydonations');
        console.log('Donations response:', response.data);
        console.log('Filtered donations:', response.data.filter(donation => donation && donation._id));
        setMyDonations(response.data.filter(donation => donation && donation._id));
        
        // Calculate stats
        const totalDonations = response.data.length;
        const deliveredDonations = response.data.filter(d => d && d.status === 'Delivered').length;
        const totalFoodSaved = response.data.reduce((sum, d) => sum + (d && d.weight ? d.weight : 0), 0);
        const totalPeopleFed = response.data.reduce((sum, d) => sum + (d && d.peopleFed ? d.peopleFed : 0), 0);
        const totalCarbonSaved = response.data.reduce((sum, d) => sum + (d && d.carbonFootprintSaved ? d.carbonFootprintSaved : 0), 0);
        
        setStats({
          totalDonations,
          deliveredDonations,
          totalFoodSaved,
          totalPeopleFed,
          totalCarbonSaved
        });
        
        setError('');
      } catch (err) {
        console.error('Error fetching donations:', err);
        setError(`Failed to fetch donations: ${err.message || 'Please try again later.'}`);
      } finally {
        setLoading(false);
      }
    };
    fetchDonations();
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'Uploaded': return 'bg-blue-200 text-blue-800';
      case 'Claimed': return 'bg-yellow-200 text-yellow-800';
      case 'Accepted': return 'bg-indigo-200 text-indigo-800';
      case 'On The Way': return 'bg-purple-200 text-purple-800';
      case 'Delivered': return 'bg-green-200 text-green-800';
      default: return 'bg-gray-200 text-gray-800';
    }
  };

  const getProgressPercentage = (status) => {
    switch (status) {
      case 'Uploaded': return 0;
      case 'Claimed': return 25;
      case 'Accepted': return 50;
      case 'On The Way': return 75;
      case 'Delivered': return 100;
      default: return 0;
    }
  };

  const handleViewTracking = async (donationId) => {
    try {
      const response = await api.get(`/donations/${donationId}/tracking`);
      setSelectedDonation(response.data);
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
        feedbackType: 'donor'
      });
      alert('Feedback submitted successfully!');
    } catch (err) {
      console.error('Error submitting feedback:', err);
      alert('Failed to submit feedback');
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center mt-8 text-lg">Loading your donations...</div>
        <div className="text-center mt-4 text-gray-500">Please wait while we fetch your data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="text-center mt-8 text-red-500 text-lg">{error}</div>
        <div className="text-center mt-4 text-gray-500">Make sure the server is running and you're logged in.</div>
      </div>
    );
  }

  return (
    <>
      {/* Create Donation Modal */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Create a New Donation"
      >
        <CreateDonationForm 
          onClose={() => setIsModalOpen(false)}
          onSuccess={handleDonationCreated}
        />
      </Modal>

      {/* Tracking Modal */}
      {showTracking && selectedDonation && (
        <Modal 
          isOpen={showTracking} 
          onClose={() => setShowTracking(false)} 
          title="Delivery Tracking"
        >
          <div className="p-4">
            <h3 className="text-lg font-semibold mb-4">{selectedDonation.donation.itemName}</h3>
            <div className="mb-4">
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>Progress: {typeof selectedDonation.donation === 'object' && selectedDonation.donation ? selectedDonation.donation.progress : 0}%</span>
                <span>Status: {typeof selectedDonation.donation === 'object' && selectedDonation.donation ? selectedDonation.donation.status : 'Unknown'}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-green-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${typeof selectedDonation.donation === 'object' && selectedDonation.donation ? selectedDonation.donation.progress : 0}%` }}
                ></div>
              </div>
            </div>
            
            {typeof selectedDonation.tracking === 'object' && selectedDonation.tracking && (
              <div className="mb-4">
                <h4 className="font-semibold mb-2">Route Information</h4>
                <p className="text-sm text-gray-600">
                  From: {typeof selectedDonation.participants === 'object' && selectedDonation.participants ? selectedDonation.participants.donor : 'Unknown'}
                </p>
                <p className="text-sm text-gray-600">
                  To: {typeof selectedDonation.participants === 'object' && selectedDonation.participants ? selectedDonation.participants.ngo : 'Unknown'}
                </p>
                <p className="text-sm text-gray-600">
                  Delivered by: {typeof selectedDonation.participants === 'object' && selectedDonation.participants ? selectedDonation.participants.volunteer : 'Unknown'}
                </p>
              </div>
            )}
            
            {/* Real-time Tracking Map */}
            <div className="mb-4">
              <h4 className="font-semibold mb-2">Live Tracking</h4>
              {isConnected ? (
                <div className="mb-2">
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    <span className="w-2 h-2 bg-green-400 rounded-full mr-1 animate-pulse"></span>
                    Live Updates Active
                  </span>
                </div>
              ) : (
                <div className="mb-2">
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                    <span className="w-2 h-2 bg-gray-400 rounded-full mr-1"></span>
                    Connection Lost
                  </span>
                </div>
              )}
              
              {/* Debug info */}
              <div className="mb-2 p-2 bg-gray-100 rounded text-xs">
                <p>Debug: selectedDonation = {JSON.stringify(selectedDonation, null, 2)}</p>
              </div>
              
              <LiveTrackingMap
                donationId={selectedDonation.donation?.id}
                pickupLocation={selectedDonation.tracking?.pickupLocation}
                deliveryLocation={selectedDonation.tracking?.deliveryLocation}
                volunteerLocation={locationUpdate?.location || selectedDonation.tracking?.currentLocation}
                route={selectedDonation.tracking?.route || []}
                isLive={isConnected && locationUpdate}
                className="h-64 w-full"
              />
              
              {realtimeError && (
                <p className="text-red-600 text-sm mt-2">{realtimeError}</p>
              )}
            </div>
          </div>
        </Modal>
      )}

      <div className="p-6 bg-gray-50 min-h-screen">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Donations</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.totalDonations}</p>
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
                <p className="text-2xl font-semibold text-gray-900">{stats.deliveredDonations}</p>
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
                <p className="text-sm font-medium text-gray-600">Food Saved (kg)</p>
                <p className="text-2xl font-semibold text-gray-900">{typeof stats.totalFoodSaved === 'object' ? JSON.stringify(stats.totalFoodSaved) : stats.totalFoodSaved.toFixed(1)}</p>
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
                <p className="text-sm font-medium text-gray-600">People Fed</p>
                <p className="text-2xl font-semibold text-gray-900">{typeof stats.totalPeopleFed === 'object' ? JSON.stringify(stats.totalPeopleFed) : stats.totalPeopleFed}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">CO2 Saved (kg)</p>
                <p className="text-2xl font-semibold text-gray-900">{typeof stats.totalCarbonSaved === 'object' ? JSON.stringify(stats.totalCarbonSaved) : stats.totalCarbonSaved.toFixed(1)}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800">My Donations</h1>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition duration-300 flex items-center space-x-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            <span>Create New Donation</span>
          </button>
        </div>


        {myDonations.length === 0 ? (
          <div className="text-center mt-10">
            <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <p className="text-gray-500 text-lg">You haven't made any donations yet.</p>
            <p className="text-gray-400 text-sm mt-2">Click the "Create New Donation" button to get started!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {myDonations.filter(donation => donation && donation._id).map((donation) => (
              <div key={donation._id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
                {/* Card Header */}
                <div className="p-6 border-b border-gray-200">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">{donation.itemName || 'Unknown Item'}</h3>
                    <span className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(donation.status || 'Unknown')}`}>
                        {donation.status || 'Unknown'}
                      </span>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className="mb-4">
                    <div className="flex justify-between text-sm text-gray-600 mb-2">
                      <span>Progress</span>
                      <span>{getProgressPercentage(donation.status || 'Unknown')}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-green-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${getProgressPercentage(donation.status || 'Unknown')}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Donation Details */}
                  <div className="space-y-2 text-sm text-gray-600">
                    <div className="flex justify-between">
                      <span>Quantity:</span>
                      <span className="font-medium">{typeof donation.quantity === 'object' ? JSON.stringify(donation.quantity) : (donation.quantity || 'N/A')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Category:</span>
                      <span className="font-medium">{donation.category || 'Other'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Food Type:</span>
                      <span className="font-medium">{donation.foodType || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Expiry:</span>
                      <span className="font-medium">{donation.expiryDate ? new Date(donation.expiryDate).toLocaleDateString() : 'N/A'}</span>
                    </div>
                    {donation.weight && (
                      <div className="flex justify-between">
                        <span>Weight:</span>
                        <span className="font-medium">{typeof donation.weight === 'object' ? JSON.stringify(donation.weight) : (donation.weight || 'N/A')} kg</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer */}
                <div className="p-6 bg-gray-50">
                  <div className="flex justify-between items-center mb-4">
                    <div className="text-sm text-gray-600">
                      <p>Created: {donation.createdAt ? new Date(donation.createdAt).toLocaleDateString() : 'N/A'}</p>
                      {donation.claimedByNGO && (
                        <p>Claimed by: {typeof donation.claimedByNGO === 'object' && donation.claimedByNGO ? donation.claimedByNGO.name : 'Unknown'}</p>
                      )}
                      {donation.deliveryBy && (
                        <p>Delivered by: {typeof donation.deliveryBy === 'object' && donation.deliveryBy ? donation.deliveryBy.name : 'Unknown'}</p>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-2">
                    {(donation.status || 'Unknown') !== 'Uploaded' && (
                      <button
                        onClick={() => handleViewTracking(donation._id)}
                        className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition duration-300 text-sm font-medium"
                      >
                        Track Delivery
                      </button>
                    )}
                    
                    {(donation.status || 'Unknown') === 'Delivered' && !donation.donorFeedback && (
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

                  {/* Impact Metrics */}
                  {(donation.peopleFed || donation.carbonFootprintSaved) && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <div className="grid grid-cols-2 gap-4 text-center">
                        {donation.peopleFed && (
                          <div>
                            <p className="text-xs text-gray-500">People Fed</p>
                            <p className="text-lg font-semibold text-green-600">{donation.peopleFed}</p>
                          </div>
                        )}
                        {donation.carbonFootprintSaved && (
                          <div>
                            <p className="text-xs text-gray-500">CO2 Saved (kg)</p>
                            <p className="text-lg font-semibold text-green-600">{donation.carbonFootprintSaved.toFixed(1)}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default DonorDashboard;