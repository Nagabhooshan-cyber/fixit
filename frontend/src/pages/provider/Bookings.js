import React from 'react';
import { useNavigate } from 'react-router-dom';
export default function Bookings() {
  const navigate = useNavigate();
  return (
    <div style={{padding:40, fontFamily:'DM Sans, sans-serif'}}>
      <button onClick={() => navigate('/provider/dashboard')}>← Dashboard</button>
      <h2>All Bookings — see Dashboard for full list</h2>
    </div>
  );
}
