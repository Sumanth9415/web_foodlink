import React, { useState, useCallback, useEffect } from 'react';

const LocationPicker = ({ 
  onLocationChange, 
  initialLocation = null, 
  label = "Select Location",
  required = false 
}) => {
  const [selectedLocation, setSelectedLocation] = useState(initialLocation);
  const [address, setAddress] = useState('');
  const [locating, setLocating] = useState(false);

  // Use browser geolocation to set current position
  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const location = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setSelectedLocation(location);
        const coordinates = `${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}`;
        setAddress(coordinates);
        onLocationChange({ coordinates: location, address: coordinates });
        setLocating(false);
      },
      (err) => {
        console.error('Geolocation error:', err);
        setLocating(false);
        alert('Unable to retrieve your location. Please allow location access and try again.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleAddressChange = (e) => {
    const newAddress = e.target.value;
    setAddress(newAddress);
    
    // Update the location change with the address
    onLocationChange({
      coordinates: selectedLocation || { lat: 0, lng: 0 },
      address: newAddress,
    });
  };

  return (
    <div className="space-y-4">
      <label className="block text-gray-700 font-medium">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      
      {/* Address Input */}
      <div>
        <input
          type="text"
          value={address}
          onChange={handleAddressChange}
          placeholder="Enter address or use current location button"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <div className="mt-2 flex items-center space-x-2">
          <button
            type="button"
            onClick={useCurrentLocation}
            className="inline-flex items-center px-3 py-1 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
          >
            {locating ? 'Locating...' : 'Use my current location'}
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedLocation(null);
              setAddress('');
              onLocationChange({ coordinates: null, address: '' });
            }}
            className="inline-flex items-center px-3 py-1 bg-gray-200 text-sm rounded-lg hover:bg-gray-300"
          >
            Clear
          </button>
        </div>
      </div>


      {/* Selected Location Info */}
      {selectedLocation && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-medium text-blue-800 mb-1">Selected Location:</h4>
          <p className="text-sm text-blue-700">
            <strong>Coordinates:</strong> {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
          </p>
          {address && (
            <p className="text-sm text-blue-700">
              <strong>Address:</strong> {address}
            </p>
          )}
        </div>
      )}

      {/* Instructions */}
      <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded">
        💡 Type an address manually or use your current location button to get coordinates.
      </div>
    </div>
  );
};

export default LocationPicker;
