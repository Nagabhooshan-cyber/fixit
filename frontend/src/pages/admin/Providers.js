import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function Providers() {
  const navigate = useNavigate();
  const [providers, setProviders] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all, pending, approved, rejected

  useEffect(() => {
    api.get('/admin/providers').then(res => setProviders(res.data.providers || [])).catch(() => toast.error('Failed to load providers'));
  }, []);

  const filteredProviders = providers.filter(p => {
    const matchesSearch = p.user?.name.toLowerCase().includes(search.toLowerCase()) || p.user?.email.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'all' || p.status === filter;
    return matchesSearch && matchesFilter;
  });

  const verifyProvider = async (id) => {
    try {
      await api.put(`/admin/providers/${id}/verify`);
      setProviders(prev => prev.map(p => p._id === id ? { ...p, isVerified: true, status: 'approved' } : p));
      toast.success('Provider approved!');
    } catch { toast.error('Failed to approve'); }
  };

  const rejectProvider = async (id) => {
    try {
      await api.put(`/admin/providers/${id}/reject`);
      setProviders(prev => prev.map(p => p._id === id ? { ...p, isVerified: false, status: 'rejected' } : p));
      toast.success('Provider rejected');
    } catch { toast.error('Failed'); }
  };

  const deleteProvider = async (id) => {
    if (!window.confirm('Delete this provider? This will remove their provider profile and associated user account. This cannot be undone.')) return;
    try {
      await api.delete(`/admin/providers/${id}`);
      setProviders(prev => prev.filter(p => p._id !== id));
      toast.success('Provider deleted successfully');
    } catch { toast.error('Failed to delete provider'); }
  };

  return (
    <div style={{ padding: 40, fontFamily: "'Satoshi',sans-serif" }}>
      <button onClick={() => navigate('/admin')} style={{ background: 'none', border: 'none', color: '#FF4500', fontSize: 16, cursor: 'pointer', marginBottom: 20 }}>← Back to Dashboard</button>
      <h1 style={{ fontFamily: 'Cabinet Grotesk', fontSize: 32, fontWeight: 900, marginBottom: 28 }}>Provider Verification</h1>
      
      <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
        <input 
          type="text" 
          placeholder="Search by name or email..." 
          value={search} 
          onChange={e => setSearch(e.target.value)} 
          style={{ flex: 1, padding: '12px 16px', borderRadius: 12, border: '1px solid #EDEDED', fontSize: 16, outline: 'none' }}
        />
        <select value={filter} onChange={e => setFilter(e.target.value)} style={{ padding: '12px 16px', borderRadius: 12, border: '1px solid #EDEDED', fontSize: 16, outline: 'none' }}>
          <option value="all">All</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {filteredProviders.map(p => (
          <div key={p._id} className="admin-verif-row" style={{ background: '#fff', borderRadius: 16, padding: 20, border: '1px solid #EDEDED', display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'linear-gradient(135deg,#FF4500,#CC3700)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 24, fontWeight: 900 }}>
              {p.user?.name?.[0]}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#0D0D0D' }}>{p.user?.name}</div>
              <div style={{ fontSize: 14, color: '#8A8A8A' }}>{p.user?.email}</div>
              <div style={{ fontSize: 12, color: p.status === 'approved' ? '#1B5E20' : p.status === 'rejected' ? '#B71C1C' : '#FF4500', marginTop: 4, textTransform: 'capitalize' }}>{p.status}</div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {p.status === 'pending' && (
                <>
                  <button onClick={() => verifyProvider(p._id)} style={{ padding: '10px 16px', borderRadius: 100, border: 'none', background: '#FF4500', color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>Approve</button>
                  <button onClick={() => rejectProvider(p._id)} style={{ padding: '10px 16px', borderRadius: 100, border: '1.5px solid #EDEDED', background: '#fff', color: '#8A8A8A', fontSize: 14, cursor: 'pointer' }}>Reject</button>
                </>
              )}
              <button onClick={() => deleteProvider(p._id)} style={{ padding: '10px 16px', borderRadius: 100, border: '1.5px solid #FFCDD2', background: '#FFEBEE', color: '#C62828', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
