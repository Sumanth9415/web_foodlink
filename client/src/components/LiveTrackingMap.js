import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { pickupIcon, deliveryIcon, volunteerIcon, createPulsingIcon } from '../utils/leafletConfig';
import 'leaflet/dist/leaflet.css';

// Component to update map center when volunteer location changes
const MapUpdater = ({ center, zoom }) => {
  const map = useMap();
  
  useEffect(() => {
    if (center) {
      map.setView(center, zoom || 15);
    }
  }, [center, zoom, map]);
  
  return null;
};

// Component to handle route updates
const RouteUpdater = ({ route, map }) => {
  useEffect(() => {
    if (route && route.length > 1 && map) {
      // Filter valid coordinates
      const validPoints = route.filter(point => 
        point && 
        typeof point.lat === 'number' && 
        typeof point.lng === 'number' && 
        !isNaN(point.lat) && 
        !isNaN(point.lng)
      );
      
      if (validPoints.length > 1) {
        // Fit map to show entire route
        const latlngs = validPoints.map(point => [point.lat, point.lng]);
        const group = new L.featureGroup();
        
        // Create polyline for the route
        const polyline = L.polyline(latlngs, {
          color: '#3B82F6',
          weight: 4,
          opacity: 0.7
        });
        
        group.addLayer(polyline);
        map.fitBounds(group.getBounds().pad(0.1));
      }
    }
  }, [route, map]);
  
  return null;
};

const LiveTrackingMap = ({ 
  donationId,
  pickupLocation,
  deliveryLocation,
  volunteerLocation,
  route = [],
  onLocationUpdate,
  isLive = false,
  className = "h-64 w-full"
}) => {
  const mapRef = useRef(null);
  const [map, setMap] = useState(null);
  const [currentLocation, setCurrentLocation] = useState(volunteerLocation);
  const [routePoints, setRoutePoints] = useState(route);

  // Update current location when volunteerLocation prop changes
  useEffect(() => {
    if (volunteerLocation) {
      setCurrentLocation(volunteerLocation);
    }
  }, [volunteerLocation]);

  // Update route when route prop changes
  useEffect(() => {
    setRoutePoints(route);
  }, [route]);

  // Helper function to validate coordinates
  const isValidCoordinate = (coord) => {
    return coord && 
           typeof coord.lat === 'number' && 
           typeof coord.lng === 'number' && 
           !isNaN(coord.lat) && 
           !isNaN(coord.lng);
  };

  // Calculate map center
  const getMapCenter = () => {
    if (isValidCoordinate(currentLocation)) return [currentLocation.lat, currentLocation.lng];
    if (isValidCoordinate(pickupLocation)) return [pickupLocation.lat, pickupLocation.lng];
    if (isValidCoordinate(deliveryLocation)) return [deliveryLocation.lat, deliveryLocation.lng];
    return [40.7128, -74.0060]; // Default to NYC
  };

  // Calculate bounds to fit all markers
  const getBounds = () => {
    const points = [];
    if (isValidCoordinate(pickupLocation)) points.push([pickupLocation.lat, pickupLocation.lng]);
    if (isValidCoordinate(deliveryLocation)) points.push([deliveryLocation.lat, deliveryLocation.lng]);
    if (isValidCoordinate(currentLocation)) points.push([currentLocation.lat, currentLocation.lng]);
    
    if (points.length > 0) {
      return L.latLngBounds(points);
    }
    return null;
  };

  const bounds = getBounds();
  const center = getMapCenter();

  // Ensure Leaflet properly renders when the map container becomes visible or center/bounds change
  useEffect(() => {
    if (map) {
      // Invalidate size and optionally fit bounds after a short delay
      setTimeout(() => {
        try {
          map.invalidateSize();
          if (bounds) {
            map.fitBounds(bounds.pad(0.1));
          }
        } catch (e) {
          // ignore
        }
      }, 150);
    }
  }, [map, center, bounds]);

  // Check if we have any valid coordinates
  const hasValidCoordinates = isValidCoordinate(pickupLocation) || 
                              isValidCoordinate(deliveryLocation) || 
                              isValidCoordinate(currentLocation);

  // For testing purposes, always show map with default coordinates if no valid coordinates
  const shouldShowMap = hasValidCoordinates; // Only show map when we have valid coordinates

  // Debug logging
  console.log('LiveTrackingMap render:', {
    hasValidCoordinates,
    pickupLocation,
    deliveryLocation,
    currentLocation,
    center
  });

  return (
    <div className={className} style={{ minHeight: '256px' }}>
      {!shouldShowMap ? (
        <div className="h-full w-full bg-gray-100 rounded-lg flex items-center justify-center" style={{ minHeight: '256px' }}>
          <div className="text-center">
            <p className="text-gray-600 mb-2">No location data available</p>
            <p className="text-sm text-gray-500">Location information will appear here when available</p>
            <p className="text-xs text-gray-400 mt-2">
              Debug: pickup={!!pickupLocation}, delivery={!!deliveryLocation}, current={!!currentLocation}
            </p>
          </div>
        </div>
      ) : (
        <MapContainer
          center={center}
          zoom={15}
          className="h-full w-full rounded-lg"
          style={{ height: '256px', width: '100%' }}
          ref={mapRef}
          whenCreated={(m) => {
            setMap(m);
            // Invalidate size after a short delay to ensure map renders correctly inside modal
            setTimeout(() => {
              try { m.invalidateSize(); } catch (e) { /* ignore */ }
            }, 200);
          }}
        >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Test Marker - Always show a default marker for debugging */}
        <Marker position={center}>
          <Popup>
            <div className="text-center">
              <h3 className="font-semibold text-blue-600">Test Location</h3>
              <p className="text-sm text-gray-600">Map is working!</p>
            </div>
          </Popup>
        </Marker>
        
        {/* Pickup Location Marker */}
        {isValidCoordinate(pickupLocation) && (
          <Marker 
            position={[pickupLocation.lat, pickupLocation.lng]} 
            icon={pickupIcon}
          >
            <Popup>
              <div className="text-center">
                <h3 className="font-semibold text-green-600">Pickup Location</h3>
                <p className="text-sm text-gray-600">{pickupLocation.address || 'Pickup Point'}</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Delivery Location Marker */}
        {isValidCoordinate(deliveryLocation) && (
          <Marker 
            position={[deliveryLocation.lat, deliveryLocation.lng]} 
            icon={deliveryIcon}
          >
            <Popup>
              <div className="text-center">
                <h3 className="font-semibold text-blue-600">Delivery Location</h3>
                <p className="text-sm text-gray-600">{deliveryLocation.address || 'Delivery Point'}</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Volunteer Current Location Marker */}
        {isValidCoordinate(currentLocation) && (
          <Marker 
            position={[currentLocation.lat, currentLocation.lng]} 
            icon={isLive ? createPulsingIcon('orange') : volunteerIcon}
          >
            <Popup>
              <div className="text-center">
                <h3 className="font-semibold text-orange-600">
                  {isLive ? 'Live Location' : 'Volunteer Location'}
                </h3>
                <p className="text-sm text-gray-600">
                  {currentLocation.timestamp 
                    ? `Last updated: ${new Date(currentLocation.timestamp).toLocaleTimeString()}`
                    : 'Current position'
                  }
                </p>
                {isLive && (
                  <div className="mt-2">
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                      <span className="w-2 h-2 bg-orange-400 rounded-full mr-1 animate-pulse"></span>
                      Live Tracking
                    </span>
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        )}

        {/* Route Polyline */}
        {routePoints && routePoints.length > 1 && (
          <Polyline
            positions={routePoints
              .filter(point => point && typeof point.lat === 'number' && typeof point.lng === 'number')
              .map(point => [point.lat, point.lng])}
            pathOptions={{
              color: '#3B82F6',
              weight: 4,
              opacity: 0.7,
              dashArray: '5, 10'
            }}
          />
        )}

        {/* Map updaters */}
        <MapUpdater center={center} zoom={15} />
        <RouteUpdater route={routePoints} map={map} />
        </MapContainer>
      )}

      {/* Map Controls */}
      <div className="mt-2 flex justify-between items-center text-sm text-gray-600">
        <div className="flex items-center space-x-4">
          <div className="flex items-center">
            <div className="w-3 h-3 bg-green-500 rounded-full mr-1"></div>
            <span>Pickup</span>
          </div>
          <div className="flex items-center">
            <div className="w-3 h-3 bg-blue-500 rounded-full mr-1"></div>
            <span>Delivery</span>
          </div>
          <div className="flex items-center">
            <div className="w-3 h-3 bg-orange-500 rounded-full mr-1"></div>
            <span>Volunteer</span>
          </div>
        </div>
        
        {isLive && (
          <div className="flex items-center text-orange-600">
            <span className="w-2 h-2 bg-orange-400 rounded-full mr-1 animate-pulse"></span>
            <span className="text-xs font-medium">Live</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default LiveTrackingMap;
