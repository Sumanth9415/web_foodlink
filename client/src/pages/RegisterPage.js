import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom'; // Import useNavigate here
import { AuthContext } from '../context/AuthContext';
import LocationPicker from '../components/LocationPicker';

const RegisterPage = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Donor');
  const [ngoDetails, setNgoDetails] = useState({
    registrationNumber: '',
    description: '',
    website: '',
    capacity: '',
    specialties: []
  });
  const [location, setLocation] = useState(null);
  const { register } = useContext(AuthContext);
  const navigate = useNavigate(); // Initialize navigate here

  const handleSubmit = async (e) => { // Make this function async
    e.preventDefault();
    
    // Prepare registration data
    const registrationData = {
      name,
      email,
      password,
      role
    };

    // Add location data if available
    if (location && location.coordinates) {
      registrationData.address = {
        coordinates: location.coordinates,
        street: location.address || ''
      };
    }

    // Add NGO-specific details if role is NGO
    if (role === 'NGO') {
      registrationData.ngoDetails = ngoDetails;
    }

    const success = await register(registrationData);
    if (success) {
      // Navigate only if registration was successful
      navigate(`/${success.role.toLowerCase()}/dashboard`);
    } else {
      // Optional: Handle registration failure (e.g., show an error message)
      alert('Registration failed. The email might already be in use.');
    }
  };

  // ... the rest of your JSX form remains the same
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 py-8">
      <form onSubmit={handleSubmit} className="p-8 bg-white shadow-md rounded-lg w-full max-w-2xl">
        <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">Create Account</h2>
        <div className="mb-4">
            <label className="block text-gray-700 mb-2" htmlFor="name">Full Name</label>
            <input type="text" id="name" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 border rounded-lg" required />
        </div>
        <div className="mb-4">
            <label className="block text-gray-700 mb-2" htmlFor="email">Email</label>
            <input type="email" id="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 border rounded-lg" required />
        </div>
        <div className="mb-4">
            <label className="block text-gray-700 mb-2" htmlFor="password">Password</label>
            <input type="password" id="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3 py-2 border rounded-lg" required />
        </div>
        <div className="mb-6">
          <label className="block text-gray-700 mb-2" htmlFor="role">I am a...</label>
          <select id="role" value={role} onChange={(e) => setRole(e.target.value)} className="w-full px-3 py-2 border rounded-lg bg-white">
            <option value="Donor">Donor (Restaurant, Supermarket, etc.)</option>
            <option value="NGO">NGO / Charity Organization</option>
            <option value="Volunteer">Volunteer</option>
          </select>
        </div>

        {/* NGO-specific fields */}
        {role === 'NGO' && (
          <div className="mb-6 p-4 bg-blue-50 rounded-lg">
            <h3 className="text-lg font-semibold text-blue-800 mb-4">NGO Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-700 mb-2" htmlFor="registrationNumber">Registration Number</label>
                <input 
                  type="text" 
                  id="registrationNumber" 
                  value={ngoDetails.registrationNumber} 
                  onChange={(e) => setNgoDetails({...ngoDetails, registrationNumber: e.target.value})} 
                  className="w-full px-3 py-2 border rounded-lg" 
                  placeholder="e.g., 12A/80G/123456"
                />
              </div>
              <div>
                <label className="block text-gray-700 mb-2" htmlFor="capacity">Daily Capacity (kg)</label>
                <input 
                  type="number" 
                  id="capacity" 
                  value={ngoDetails.capacity} 
                  onChange={(e) => setNgoDetails({...ngoDetails, capacity: e.target.value})} 
                  className="w-full px-3 py-2 border rounded-lg" 
                  placeholder="e.g., 100"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-gray-700 mb-2" htmlFor="description">Organization Description</label>
                <textarea 
                  id="description" 
                  value={ngoDetails.description} 
                  onChange={(e) => setNgoDetails({...ngoDetails, description: e.target.value})} 
                  className="w-full px-3 py-2 border rounded-lg" 
                  rows="3"
                  placeholder="Brief description of your organization and its mission..."
                />
              </div>
              <div>
                <label className="block text-gray-700 mb-2" htmlFor="website">Website (Optional)</label>
                <input 
                  type="url" 
                  id="website" 
                  value={ngoDetails.website} 
                  onChange={(e) => setNgoDetails({...ngoDetails, website: e.target.value})} 
                  className="w-full px-3 py-2 border rounded-lg" 
                  placeholder="https://your-ngo.org"
                />
              </div>
            </div>
          </div>
        )}

        {/* Location picker for all roles */}
        <div className="mb-6">
          <LocationPicker
            onLocationChange={setLocation}
            label="Organization Location"
            required={true}
          />
        </div>
        <button type="submit" className="w-full bg-orange-500 text-white py-2 rounded-lg hover:bg-orange-600 transition duration-300">
          Register
        </button>
      </form>
    </div>
  );
};

export default RegisterPage;