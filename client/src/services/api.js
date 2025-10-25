import axios from 'axios';

// Create an instance of axios with a base URL for our backend
const api = axios.create({
  baseURL: 'http://localhost:5001/api', // Your backend URL
});

// IMPORTANT: Add a request interceptor to include the token in all requests
// Be defensive: localStorage may contain invalid JSON and config.headers may be undefined
api.interceptors.request.use(
  (config) => {
    // ensure config and headers exist
    config = config || {};
    config.headers = config.headers || {};

    let user = null;
    try {
      user = JSON.parse(localStorage.getItem('user'));
    } catch (err) {
      // ignore parse errors and treat as not-logged-in
      user = null;
    }

    if (user && user.token) {
      // use bracket notation to be safe with transpilers/linters
      config.headers['Authorization'] = `Bearer ${user.token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default api;