import { useState, useEffect, useRef, useCallback } from 'react';
import api from '../services/api';

const useLocationTracking = (deliveryId, isActive = false) => {
  const [currentLocation, setCurrentLocation] = useState(null);
  const [isTracking, setIsTracking] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [error, setError] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);
  
  const watchIdRef = useRef(null);
  const intervalRef = useRef(null);
  const lastUpdateRef = useRef(null);

  // Check geolocation support
  const isGeolocationSupported = () => {
    return 'geolocation' in navigator;
  };

  // Request location permission
  const requestPermission = useCallback(async () => {
    if (!isGeolocationSupported()) {
      setError('Geolocation is not supported by this browser');
      return false;
    }

    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        });
      });
      
      setPermissionGranted(true);
      setError(null);
      return true;
    } catch (err) {
      let errorMessage = 'Location permission denied';
      
      switch (err.code) {
        case err.PERMISSION_DENIED:
          errorMessage = 'Location access denied by user';
          break;
        case err.POSITION_UNAVAILABLE:
          errorMessage = 'Location information unavailable';
          break;
        case err.TIMEOUT:
          errorMessage = 'Location request timed out';
          break;
        default:
          errorMessage = 'Unknown location error';
          break;
      }
      
      setError(errorMessage);
      setPermissionGranted(false);
      return false;
    }
  }, []);

  // Update location on server
  const updateLocationOnServer = useCallback(async (lat, lng) => {
    if (!deliveryId || isUpdating) return;
    
    setIsUpdating(true);
    try {
      await api.post(`/donations/${deliveryId}/location`, { lat, lng });
      console.log('Location updated on server:', { lat, lng });
    } catch (err) {
      console.error('Failed to update location on server:', err);
      setError('Failed to update location on server');
    } finally {
      setIsUpdating(false);
    }
  }, [deliveryId, isUpdating]);

  // Handle location update
  const handleLocationUpdate = useCallback((position) => {
    const { latitude, longitude } = position.coords;
    const timestamp = new Date();
    
    const newLocation = {
      lat: latitude,
      lng: longitude,
      timestamp
    };
    
    setCurrentLocation(newLocation);
    
    // Update server if we have a delivery ID
    if (deliveryId) {
      updateLocationOnServer(latitude, longitude);
    }
    
    lastUpdateRef.current = timestamp;
  }, [deliveryId, updateLocationOnServer]);

  // Start tracking
  const startTracking = useCallback(async () => {
    if (!isGeolocationSupported()) {
      setError('Geolocation is not supported by this browser');
      return false;
    }

    if (isTracking) {
      console.log('Already tracking location');
      return true;
    }

    // Request permission first
    const hasPermission = await requestPermission();
    if (!hasPermission) {
      return false;
    }

    try {
      // Get initial position
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        });
      });
      
      handleLocationUpdate(position);
      
      // Start watching position
      watchIdRef.current = navigator.geolocation.watchPosition(
        handleLocationUpdate,
        (err) => {
          console.error('Geolocation error:', err);
          setError('Location tracking failed');
        },
        {
          enableHighAccuracy: true,
          timeout: 30000,
          maximumAge: 30000 // 30 seconds
        }
      );
      
      // Backup interval for server updates (every 30 seconds)
      intervalRef.current = setInterval(() => {
        if (currentLocation && deliveryId) {
          updateLocationOnServer(currentLocation.lat, currentLocation.lng);
        }
      }, 30000);
      
      setIsTracking(true);
      setError(null);
      return true;
    } catch (err) {
      console.error('Failed to start location tracking:', err);
      setError('Failed to start location tracking');
      return false;
    }
  }, [isTracking, requestPermission, handleLocationUpdate, currentLocation, deliveryId, updateLocationOnServer]);

  // Stop tracking
  const stopTracking = useCallback(() => {
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    setIsTracking(false);
  }, []);

  // Manual location update
  const updateLocationManually = useCallback(async () => {
    if (!isGeolocationSupported()) {
      setError('Geolocation is not supported by this browser');
      return false;
    }

    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        });
      });
      
      handleLocationUpdate(position);
      return true;
    } catch (err) {
      console.error('Manual location update failed:', err);
      setError('Failed to get current location');
      return false;
    }
  }, [handleLocationUpdate]);

  // Auto-start tracking when isActive becomes true
  useEffect(() => {
    if (isActive && !isTracking && permissionGranted) {
      startTracking();
    } else if (!isActive && isTracking) {
      stopTracking();
    }
  }, [isActive, isTracking, permissionGranted, startTracking, stopTracking]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTracking();
    };
  }, [stopTracking]);

  return {
    currentLocation,
    isTracking,
    permissionGranted,
    error,
    isUpdating,
    startTracking,
    stopTracking,
    updateLocationManually,
    requestPermission,
    isGeolocationSupported: isGeolocationSupported()
  };
};

export default useLocationTracking;
