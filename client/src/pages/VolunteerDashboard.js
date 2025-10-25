import React, { useState, useEffect, useMemo } from 'react';
import api from '../services/api';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import LiveTrackingMap from '../components/LiveTrackingMap';
import useLocationTracking from '../hooks/useLocationTracking';

const VolunteerDashboard = () => {
  const [openDeliveries, setOpenDeliveries] = useState([]);
  const [myDeliveries, setMyDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({
    totalDeliveries: 0,
    completedDeliveries: 0,
    totalDistance: 0,
    rating: 5.0
  });
  const [selectedDelivery, setSelectedDelivery] = useState(null);
  const [showTracking, setShowTracking] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [activeDeliveryId, setActiveDeliveryId] = useState(null);
  
  // Location tracking for active delivery
  const {
    currentLocation: trackedLocation,
    isTracking,
    permissionGranted,
    error: trackingError,
    startTracking,
    stopTracking,
    updateLocationManually,
    requestPermission
  } = useLocationTracking(activeDeliveryId, myDeliveries.some(d => d.status === 'On The Way'));

  const fetchDeliveries = async () => {
    try {
      setLoading(true);
      // Make two parallel API calls to get both open and accepted deliveries
      const [openResponse, myResponse] = await Promise.all([
        api.get('/donations/deliveries/open'),
        api.get('/donations/deliveries/my')
      ]);
      
      setOpenDeliveries(openResponse.data);
      setMyDeliveries(myResponse.data);
      
      // Calculate stats
      const totalDeliveries = myResponse.data.length;
      const completedDeliveries = myResponse.data.filter(d => d.status === 'Delivered').length;
      const totalDistance = myResponse.data.reduce((sum, d) => sum + (d.distance || 0), 0);
      const rating = 5.0; // This would come from user profile
      
      setStats({
        totalDeliveries,
        completedDeliveries,
        totalDistance,
        rating
      });
      
      setError('');
    } catch (err) {
      setError('Failed to fetch deliveries.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeliveries();
  }, []);

  const handleAcceptDelivery = async (deliveryId) => {
    try {
      const deliveryToMove = openDeliveries.find(d => d._id === deliveryId);

      // Optimistic UI Update
      setOpenDeliveries(prev => prev.filter(d => d._id !== deliveryId));
      setMyDeliveries(prev => [...prev, { ...deliveryToMove, status: 'Accepted' }]);
      
      await api.put(`/donations/${deliveryId}/accept`);
      // Refetch everything to be sure we have the latest state
      fetchDeliveries();
    } catch (err) {
      console.error('Failed to accept delivery:', err);
      // Revert UI on failure if needed
    }
  };
  
  const handleStatusUpdate = async (deliveryId, newStatus) => {
    try {
        // Optimistic UI Update
        setMyDeliveries(prev => prev.map(d => 
            d._id === deliveryId ? { ...d, status: newStatus } : d
        ));

        await api.patch(`/donations/${deliveryId}/status`, { status: newStatus });
        
        // Start/stop location tracking based on status
        if (newStatus === 'On The Way') {
          setActiveDeliveryId(deliveryId);
          if (!permissionGranted) {
            await requestPermission();
          }
          startTracking();
        } else if (newStatus === 'Delivered') {
          setActiveDeliveryId(null);
          stopTracking();
        }
        
        // Refetch to get updated data
        fetchDeliveries();
    } catch (err) {
        console.error('Failed to update status:', err);
    }
  };

  const handleViewTracking = async (deliveryId) => {
    try {
      const response = await api.get(`/donations/${deliveryId}/tracking`);
      setSelectedDelivery(response.data);
      setShowTracking(true);
    } catch (err) {
      console.error('Error fetching tracking data:', err);
      setError('Failed to fetch tracking data');
    }
  };

  const handleUpdateLocation = async (deliveryId, lat, lng) => {
    try {
      await api.post(`/donations/${deliveryId}/location`, { lat, lng });
      setCurrentLocation({ lat, lng });
    } catch (err) {
      console.error('Error updating location:', err);
    }
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setCurrentLocation({ lat: latitude, lng: longitude });
        },
        (error) => {
          console.error('Error getting location:', error);
        }
      );
    }
  };

  useEffect(() => {
    getCurrentLocation();
  }, []);

  if (loading) {
    return <div className="text-center mt-8">Loading deliveries...</div>;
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
              <p className="text-sm font-medium text-gray-600">Total Deliveries</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.totalDeliveries}</p>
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
              <p className="text-sm font-medium text-gray-600">Completed</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.completedDeliveries}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <div className="p-2 bg-orange-100 rounded-lg">
              <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Distance (km)</p>
              <p className="text-2xl font-semibold text-gray-900">{typeof stats.totalDistance === 'object' ? JSON.stringify(stats.totalDistance) : stats.totalDistance.toFixed(1)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Rating</p>
              <p className="text-2xl font-semibold text-gray-900">{typeof stats.rating === 'object' ? JSON.stringify(stats.rating) : stats.rating.toFixed(1)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tracking Modal */}
      {showTracking && selectedDelivery && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold">Delivery Tracking - {typeof selectedDelivery.donation === 'object' && selectedDelivery.donation ? selectedDelivery.donation.itemName : 'Unknown Item'}</h3>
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
                  <p><span className="font-medium">From:</span> {typeof selectedDelivery.participants === 'object' && selectedDelivery.participants ? selectedDelivery.participants.donor : 'Unknown'}</p>
                  <p><span className="font-medium">To:</span> {typeof selectedDelivery.participants === 'object' && selectedDelivery.participants ? selectedDelivery.participants.ngo : 'Unknown'}</p>
                  <p><span className="font-medium">Status:</span> {typeof selectedDelivery.donation === 'object' && selectedDelivery.donation ? selectedDelivery.donation.status : 'Unknown'}</p>
                  <p><span className="font-medium">Progress:</span> {typeof selectedDelivery.donation === 'object' && selectedDelivery.donation ? selectedDelivery.donation.progress : 0}%</p>
                </div>
                
                {/* Location Tracking Controls */}
                {selectedDelivery.donation && selectedDelivery.donation.status === 'On The Way' && (
                  <div className="mt-4 p-4 bg-orange-50 rounded-lg">
                    <h5 className="font-semibold text-orange-800 mb-2">Location Tracking</h5>
                    <div className="flex items-center space-x-2">
                      {isTracking ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          <span className="w-2 h-2 bg-green-400 rounded-full mr-1 animate-pulse"></span>
                          Live Tracking Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          <span className="w-2 h-2 bg-gray-400 rounded-full mr-1"></span>
                          Tracking Inactive
                        </span>
                      )}
                    </div>
                    {trackingError && (
                      <p className="text-red-600 text-sm mt-2">{trackingError}</p>
                    )}
                    <div className="flex space-x-2 mt-2">
                      {!isTracking && (
                        <button
                          onClick={startTracking}
                          className="px-3 py-1 bg-orange-600 text-white text-xs rounded hover:bg-orange-700"
                        >
                          Start Tracking
                        </button>
                      )}
                      {isTracking && (
                        <button
                          onClick={stopTracking}
                          className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700"
                        >
                          Stop Tracking
                        </button>
                      )}
                      <button
                        onClick={updateLocationManually}
                        className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                      >
                        Update Location
                      </button>
                    </div>
                  </div>
                )}
              </div>
              
              <div>
                <h4 className="font-semibold mb-4">Route Map</h4>
                <LiveTrackingMap
                  donationId={selectedDelivery.donation?.id}
                  pickupLocation={selectedDelivery.tracking?.pickupLocation}
                  deliveryLocation={selectedDelivery.tracking?.deliveryLocation}
                  volunteerLocation={trackedLocation || selectedDelivery.tracking?.currentLocation}
                  route={selectedDelivery.tracking?.route || []}
                  isLive={isTracking}
                  className="h-64 w-full"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* My Active Deliveries */}
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-6">My Active Deliveries</h2>
      
          {myDeliveries.length === 0 ? (
            <div className="text-center mt-10">
              <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
              <p className="text-gray-500 text-lg">You have no active deliveries.</p>
              <p className="text-gray-400 text-sm mt-2">Accept deliveries from the open deliveries section.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {myDeliveries.map(delivery => (
                <div key={delivery._id} className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{delivery.itemName}</h3>
                      <p className="text-sm text-gray-600">From: {typeof delivery.donorId === 'object' && delivery.donorId ? delivery.donorId.name : 'Unknown'}</p>
                      <p className="text-sm text-gray-600">To: {typeof delivery.claimedByNGO === 'object' && delivery.claimedByNGO ? delivery.claimedByNGO.name : 'Unknown'}</p>
                    </div>
                    <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                      delivery.status === 'Accepted' ? 'bg-indigo-200 text-indigo-800' :
                      delivery.status === 'On The Way' ? 'bg-purple-200 text-purple-800' :
                      delivery.status === 'Delivered' ? 'bg-green-200 text-green-800' :
                      'bg-gray-200 text-gray-800'
                    }`}>
                      {delivery.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-sm text-gray-600">Quantity</p>
                      <p className="font-semibold">{typeof delivery.quantity === 'object' ? JSON.stringify(delivery.quantity) : delivery.quantity}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Category</p>
                      <p className="font-semibold">{delivery.category || 'Other'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Pickup Location</p>
                      <p className="font-semibold text-sm">{typeof delivery.pickupLocation === 'object' && delivery.pickupLocation ? delivery.pickupLocation.address : 'Unknown Location'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Delivery Location</p>
                      <p className="font-semibold text-sm">{typeof delivery.deliveryLocation === 'object' && delivery.deliveryLocation ? delivery.deliveryLocation.address : 'NGO Location'}</p>
                    </div>
                  </div>

                  <div className="flex space-x-2">
                    {delivery.status === 'Accepted' && (
                      <button 
                        onClick={() => handleStatusUpdate(delivery._id, 'On The Way')} 
                        className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition duration-300 text-sm font-medium"
                      >
                        Start Delivery
                      </button>
                    )}
                    {delivery.status === 'On The Way' && (
                      <button 
                        onClick={() => handleStatusUpdate(delivery._id, 'Delivered')} 
                        className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition duration-300 text-sm font-medium"
                      >
                        Mark as Delivered
                      </button>
                    )}
                    <button
                      onClick={() => handleViewTracking(delivery._id)}
                      className="flex-1 bg-gray-600 text-white py-2 px-4 rounded-lg hover:bg-gray-700 transition duration-300 text-sm font-medium"
                    >
                      Track
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Open Deliveries */}
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Open Deliveries</h2>

          {openDeliveries.length === 0 ? (
            <div className="text-center mt-10">
              <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
              <p className="text-gray-500 text-lg">No deliveries are currently available for pickup.</p>
              <p className="text-gray-400 text-sm mt-2">Check back later for new delivery opportunities.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {openDeliveries.map(delivery => (
                <div key={delivery._id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow duration-300">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{delivery.itemName}</h3>
                      <p className="text-sm text-gray-600">From: {typeof delivery.donorId === 'object' && delivery.donorId ? delivery.donorId.name : 'Unknown'}</p>
                      <p className="text-sm text-gray-600">To: {typeof delivery.claimedByNGO === 'object' && delivery.claimedByNGO ? delivery.claimedByNGO.name : 'Unknown'}</p>
                    </div>
                    <span className="px-3 py-1 text-xs font-semibold rounded-full bg-yellow-200 text-yellow-800">
                      Available
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-sm text-gray-600">Quantity</p>
                      <p className="font-semibold">{typeof delivery.quantity === 'object' ? JSON.stringify(delivery.quantity) : delivery.quantity}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Category</p>
                      <p className="font-semibold">{delivery.category || 'Other'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Pickup Location</p>
                      <p className="font-semibold text-sm">{typeof delivery.pickupLocation === 'object' && delivery.pickupLocation ? delivery.pickupLocation.address : 'Unknown Location'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Delivery Location</p>
                      <p className="font-semibold text-sm">{typeof delivery.deliveryLocation === 'object' && delivery.deliveryLocation ? delivery.deliveryLocation.address : 'NGO Location'}</p>
                    </div>
                  </div>

                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleAcceptDelivery(delivery._id)}
                      className="flex-1 bg-indigo-600 text-white py-2 px-4 rounded-lg hover:bg-indigo-700 transition duration-300 text-sm font-medium"
                    >
                      Accept Delivery
                    </button>
                    <button
                      onClick={() => handleViewTracking(delivery._id)}
                      className="flex-1 bg-gray-600 text-white py-2 px-4 rounded-lg hover:bg-gray-700 transition duration-300 text-sm font-medium"
                    >
                      View Details
                    </button>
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

export default VolunteerDashboard;  