import L from 'leaflet';
// Import marker images
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Fix for default markers in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// Custom icons for different markers
export const createCustomIcon = (color = 'blue', iconType = 'marker') => {
  const iconColors = {
    blue: '#3B82F6',
    green: '#10B981',
    red: '#EF4444',
    orange: '#F59E0B',
    purple: '#8B5CF6',
    yellow: '#F59E0B'
  };

  const iconTypes = {
    marker: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
    truck: 'M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4zM6 18.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm13.5-9l1.96 2.5H17V9.5h2.5zm-1.5 9c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z',
    home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
    delivery: 'M19 7h-8v6h8V7zm-2 4h-4V9h4v2zm4-12H3C1.9 1 1 1.9 1 3v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V3c0-1.1-.9-2-2-2zm0 16H3V5h14v14z'
  };

  const svgIcon = `
    <svg width="25" height="41" viewBox="0 0 25 41" xmlns="http://www.w3.org/2000/svg">
      <path fill="${iconColors[color]}" stroke="#fff" stroke-width="2" d="${iconTypes[iconType]}"/>
    </svg>
  `;

  return L.divIcon({
    html: svgIcon,
    className: 'custom-div-icon',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });
};

// Predefined icons for common use cases
export const pickupIcon = createCustomIcon('green', 'home');
export const deliveryIcon = createCustomIcon('blue', 'home');
export const volunteerIcon = createCustomIcon('orange', 'truck');
export const currentLocationIcon = createCustomIcon('red', 'marker');

// Create a pulsing marker for current location
export const createPulsingIcon = (color = 'red') => {
  const pulsingIcon = L.divIcon({
    html: `
      <div style="
        background-color: ${color};
        width: 20px;
        height: 20px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 0 0 3px ${color}40;
        animation: pulse 2s infinite;
      "></div>
      <style>
        @keyframes pulse {
          0% { box-shadow: 0 0 0 0 ${color}40; }
          70% { box-shadow: 0 0 0 10px ${color}00; }
          100% { box-shadow: 0 0 0 0 ${color}00; }
        }
      </style>
    `,
    className: 'pulsing-marker',
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });
  
  return pulsingIcon;
};

export default {
  createCustomIcon,
  pickupIcon,
  deliveryIcon,
  volunteerIcon,
  currentLocationIcon,
  createPulsingIcon
};
