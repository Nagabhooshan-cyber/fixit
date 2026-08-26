import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function Users() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/admin/users').then(res => setUsers(res.data.users || [])).catch(() => toast.error('Failed to load users'));
  }, []);

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) || 
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  const deleteUser = async (id) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await api.delete(`/admin/users/${id}`);
      setUsers(prev => prev.filter(u => u._id !== id));
      toast.success('User deleted');
    } catch { toast.error('Failed to delete user'); }
  };

  return (
    <div style={{ padding: 40, fontFamily: "'Satoshi',sans-serif" }}>
      <button onClick={() => navigate('/admin')} style={{ background: 'none', border: 'none', color: '#FF4500', fontSize: 16, cursor: 'pointer', marginBottom: 20 }}>← Back to Dashboard</button>
      <h1 style={{ fontFamily: 'Cabinet Grotesk', fontSize: 32, fontWeight: 900, marginBottom: 28 }}>User Management</h1>
      
      <input 
        type="text" 
        placeholder="Search by name or email..." 
        value={search} 
        onChange={e => setSearch(e.target.value)} 
        style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1px solid #EDEDED', fontSize: 16, marginBottom: 20, outline: 'none' }}
      />
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filteredUsers.map(u => (
          <div key={u._id} className="admin-verif-row" style={{ background: '#fff', borderRadius: 16, padding: 20, border: '1px solid #EDEDED', display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 50, height: 50, borderRadius: '50%', background: 'linear-gradient(135deg,#FF4500,#CC3700)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 20, fontWeight: 900 }}>
              {u.name?.[0]}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#0D0D0D' }}>{u.name}</div>
              <div style={{ fontSize: 14, color: '#8A8A8A' }}>{u.email}</div>
              <div style={{ fontSize: 12, color: '#FF4500', marginTop: 4 }}>{u.role}</div>
            </div>
            <button onClick={() => deleteUser(u._id)} style={{ padding: '8px 14px', borderRadius: 100, border: '1.5px solid #EDEDED', background: '#fff', color: '#B71C1C', fontSize: 12, cursor: 'pointer' }}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}
