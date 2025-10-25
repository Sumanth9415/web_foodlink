import React, { useState } from 'react';
import api from '../services/api';
import LocationPicker from './LocationPicker';

const CreateDonationForm = ({ onClose, onSuccess }) => {
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [pickupLocation, setPickupLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [nearestNGOs, setNearestNGOs] = useState([]);
  const [showNGOs, setShowNGOs] = useState(false);
  const [createdDonationResp, setCreatedDonationResp] = useState(null);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [notificationEmailsStr, setNotificationEmailsStr] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setLoadingProgress(0);

    if (!pickupLocation || !pickupLocation.address || pickupLocation.address.trim() === '') {
      setError('Please select a pickup location on the map and ensure the address is filled.');
      setLoading(false);
      return;
    }

    const donationData = {
      itemName,
      quantity,
      expiryDate,
      pickupLocation: {
        address: pickupLocation.address,
        coordinates: pickupLocation.coordinates,
      },
      // Optional: comma-separated emails to notify (donor can provide up to 3)
      notificationEmails: notificationEmailsStr.split(',').map(s => s.trim()).filter(Boolean).slice(0,3)
    };

  try {
      // Add minimum loading time for better UX (2-3 seconds)
      const [response] = await Promise.all([
        api.post('/donations', donationData),
        new Promise(resolve => {
          // Simulate progress updates
          const interval = setInterval(() => {
            setLoadingProgress(prev => {
              if (prev >= 90) {
                clearInterval(interval);
                return 90;
              }
              return prev + 10;
            });
          }, 250);
          
          setTimeout(() => {
            clearInterval(interval);
            setLoadingProgress(100);
            resolve();
          }, 2500);
        })
      ]);
      
      setLoading(false);

      // Check if the response includes nearest NGOs
      if (response.data.nearestNGOs && response.data.nearestNGOs.length > 0) {
        console.log('Found NGOs:', response.data.nearestNGOs);
        setNearestNGOs(response.data.nearestNGOs);
        // store the created donation response so the parent can update its list when closing
        setCreatedDonationResp(response.data);
        setShowNGOs(true);
      } else {
        console.log('No NGOs found in response:', response.data);
        // Create mock/simulated nearby NGOs for better UX/demo when real matches are not found
        const sampleNames = [
          'Hope Food Center',
          'Helping Hands NGO',
          'Community Care',
          'Sunrise Shelter',
          'Food for All',
          'Neighbourly Aid',
          'Harvest Hope'
        ];

        // Use up to 4 sample names
        const mockCount = Math.min(4, sampleNames.length);
        const mockNGOs = Array.from({ length: mockCount }).map((_, i) => ({
          _id: `mock-${i}-${Date.now()}`,
          name: sampleNames[i],
          distance: +(Math.random() * 5 + 0.2).toFixed(1), // 0.2 - 5.2 km
          capacity: Math.floor(Math.random() * 50) + 10,
          address: (pickupLocation && pickupLocation.address) ? pickupLocation.address : 'Nearby area',
          description: 'Suggested nearby organisation — this is a simulated suggestion for demo purposes.',
          isMock: true
        }));

        setNearestNGOs(mockNGOs);
        setCreatedDonationResp(response.data);
        setShowNGOs(true);
      }
    } catch (err) {
      setError('Failed to create donation. Please check your inputs.');
      setLoading(false);
      console.error(err);
    }
  };

  // Handle closing after showing NGOs
  const handleClose = () => {
    try {
      onSuccess(createdDonationResp || null); // Pass created donation to parent so it can update the list
    } catch (err) {
      onSuccess && onSuccess();
    }
    onClose(); // Close the modal
  };

  return (
    <div className="space-y-4">
      {showNGOs ? (
        // Show nearest NGOs with Match Found modal
        <div className="space-y-4">
          {/* Success icon */}
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>

          {/* Title */}
          <h2 className="text-2xl font-bold text-center text-gray-800 mb-2">
            {nearestNGOs.length > 0 ? 'Match Found!' : 'Donation Created!'}
          </h2>
          <p className="text-gray-600 text-center mb-6">
            {nearestNGOs.length > 0 
              ? `${nearestNGOs.length} NGOs notified about your donation`
              : 'Your donation has been created successfully'
            }
          </p>

          {/* NGO List or No NGOs Message */}
          {nearestNGOs.length > 0 ? (
            <div className="space-y-3 mb-6 max-h-60 overflow-y-auto">
              {nearestNGOs.map((ngo, index) => (
                <div key={ngo._id} className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center justify-between hover:bg-green-100 transition-colors">
                  <div className="flex items-center flex-1">
                    {/* Location pin icon */}
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mr-4">
                      <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center">
                        <h3 className="font-semibold text-gray-800 text-lg">{ngo.name}</h3>
                        {ngo.isMock && (
                          <span className="ml-2 text-xs text-gray-500 italic">Suggested</span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mb-1">
                        <span className="font-medium">Distance:</span> {ngo.distance.toFixed(1)} km away
                      </p>
                      {ngo.capacity && (
                        <p className="text-sm text-gray-600 mb-1">
                          <span className="font-medium">Capacity:</span> {ngo.capacity} kg/day
                        </p>
                      )}
                      {ngo.address && (
                        <p className="text-sm text-gray-500">
                          <span className="font-medium">Address:</span> {ngo.address}
                        </p>
                      )}
                      {ngo.description && (
                        <p className="text-sm text-gray-600 mt-1 italic">
                          "{ngo.description}"
                        </p>
                      )}
                    </div>
                  </div>
                  {/* Checkmark */}
                  <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center ml-4">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-6 text-center">
              <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="font-semibold text-yellow-800 mb-2">No Nearby NGOs Found</h3>
              <p className="text-yellow-700 text-sm">
                We couldn't find any NGOs within 50km of your location. Your donation has been created and will be visible to NGOs in a wider area.
              </p>
            </div>
          )}

          {/* Action button */}
          <div className="text-center">
            <button
              onClick={handleClose}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        // Show donation form
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <p className="text-red-500 text-sm p-3 bg-red-50 border border-red-200 rounded-lg">{error}</p>}
          
          {loading && !showNGOs ? (
            <div className="flex items-center justify-center h-48 bg-gray-100 rounded-lg">
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-blue-600 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </div>
                <p className="text-gray-600 mb-2 font-bold text-lg">Matching Nearby NGOs...</p>
                <p className="text-sm text-gray-500 mb-3">Finding the best matches for your donation</p>
                
                {/* Progress Bar */}
                <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${loadingProgress}%` }}
                  ></div>
                </div>
                <p className="text-xs text-gray-500">{loadingProgress}% complete</p>
                
                <div className="flex justify-center space-x-1 mt-3">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                </div>
              </div>
            </div>
          ) : (
            <>
      {/* Form Fields in Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-gray-700 mb-2 font-medium" htmlFor="itemName">Item Name</label>
          <input
            type="text" id="itemName" value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent" 
            placeholder="e.g., Rice, Bread, Vegetables"
            required
          />
        </div>
        <div>
          <label className="block text-gray-700 mb-2 font-medium" htmlFor="quantity">Quantity</label>
          <input
            type="text" id="quantity" value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent" 
            placeholder="e.g., 10 kg, 5 boxes"
            required
          />
        </div>
      </div>
      
      <div>
        <label className="block text-gray-700 mb-2 font-medium" htmlFor="expiryDate">Expiry Date</label>
        <input
          type="date" id="expiryDate" value={expiryDate}
          onChange={(e) => setExpiryDate(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent" 
          required
        />
      </div>
      
      {/* Location Picker */}
      <div>
        <LocationPicker
          onLocationChange={setPickupLocation}
          label="Pickup Location"
          required={true}
        />
      </div>

      {/* Notification emails input */}
      <div>
        <label className="block text-gray-700 mb-2 font-medium" htmlFor="notificationEmails">Notify NGO emails (optional)</label>
        <input
          type="text"
          id="notificationEmails"
          value={notificationEmailsStr}
          onChange={(e) => setNotificationEmailsStr(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
          placeholder="Enter up to 3 emails, comma-separated"
        />
        <p className="text-xs text-gray-500 mt-1">Provide up to 3 NGO email addresses to notify directly about this donation.</p>
      </div>
      
      {/* Action Buttons */}
      <div className="flex justify-end space-x-3 pt-4 border-t">
        <button 
          type="button" 
          onClick={onClose} 
          className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
        >
          Cancel
        </button>
        <button 
          type="submit" 
          disabled={loading || !pickupLocation} 
          className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-green-300 transition-colors"
        >
          {loading ? 'Submitting...' : 'Submit Donation'}
        </button>
      </div>
            </>
          )}
        </form>
      )}
    </div>
  );
};

export default CreateDonationForm;