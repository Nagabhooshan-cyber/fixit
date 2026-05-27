import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NODE_ENV === 'development'
    ? '/api'
    : process.env.REACT_APP_API_URL || 'https://fixit-970t.onrender.com/api',
  timeout: 15000,
});

// Auto-attach JWT on every request
api.interceptors.request.use(config => {
  const token = localStorage.getItem('fixit_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-logout on 401
api.interceptors.response.use(
  res => res,
  err => {
    const ignoredPaths = ['/auth/login', '/auth/register', '/auth/firebase', '/auth/google', '/auth/forgot-password'];
    const requestUrl = err.config?.url || '';
    const isAuthEndpoint = ignoredPaths.some(path => requestUrl.includes(path));

    if (err.response?.status === 401 && !isAuthEndpoint) {
      localStorage.removeItem('fixit_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Razorpay payment helper
export const initiateRazorpayPayment = ({ orderId, amount, currency, keyId, bookingId, userName, userEmail, onSuccess, onFailure }) => {
  const options = {
    key: keyId, amount, currency,
    name: 'FixIt', description: 'Service Booking Payment', order_id: orderId,
    prefill: { name: userName, email: userEmail },
    theme: { color: '#FF4500' },
    handler: response => onSuccess(response),
    modal: { ondismiss: () => onFailure('Payment cancelled') },
  };
  const rzp = new window.Razorpay(options);
  rzp.open();
};

export default api;
