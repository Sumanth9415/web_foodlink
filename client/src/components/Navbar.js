import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import CommunityPage from '../pages/CommunityPage';
const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-green-600 text-white p-4 shadow-md">
      <div className="container mx-auto flex justify-between items-center">
        <Link to="/" className="text-2xl font-bold">ReFoodLink</Link>
        <div>
          {user ? (
            <>
            <Link to="/community" className="px-4 py-2 rounded hover:bg-green-700">
                Community
              </Link>
              <span className="mr-4">Welcome, {user.name}!</span>
              <Link to={`/${user.role.toLowerCase()}/dashboard`} className="px-4 py-2 rounded hover:bg-green-700">
                Dashboard
              </Link>
              <button onClick={handleLogout} className="ml-2 px-4 py-2 rounded bg-orange-500 hover:bg-orange-600">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="px-4 py-2 rounded hover:bg-green-700">Login</Link>
              <Link to="/register" className="ml-2 px-4 py-2 rounded bg-orange-500 hover:bg-orange-600">Register</Link>
              {/* <Link to="/community" className="ml-2 px-4 py-2 rounded bg-orange-500 hover:bg-orange-600">Community</Link> */}
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;