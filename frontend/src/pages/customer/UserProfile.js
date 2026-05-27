import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

export default function UserProfile() {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();

  const [editing, setEditing] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [form, setForm] = useState({
    name:  user?.name  || '',
    phone: user?.phone || '',
  });
  const [pwForm, setPwForm] = useState({ current: '', newPw: '', confirm: '' });
  const [showPw, setShowPw] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);

  const handleSave = async () => {
    if (!form.name.trim()) return toast.error('Name is required');
    setSaving(true);
    try {
      const { data } = await api.put('/auth/profile', { name: form.name, phone: form.phone });
      if (setUser) setUser(data.user);
      toast.success('Profile updated!');
      setEditing(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally { setSaving(false); }
  };

  const handleChangePassword = async () => {
    if (!pwForm.current) return toast.error('Enter your current password');
    if (pwForm.newPw.length < 6) return toast.error('New password must be at least 6 characters');
    if (pwForm.newPw !== pwForm.confirm) return toast.error('Passwords do not match');
    setPwLoading(true);
    try {
      await api.put('/auth/change-password', { currentPassword: pwForm.current, newPassword: pwForm.newPw });
      toast.success('Password changed successfully!');
      setPwForm({ current: '', newPw: '', confirm: '' });
      setShowPw(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password change failed');
    } finally { setPwLoading(false); }
  };

  const initials = user?.name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <div style={s.page}>
      {/* Header */}
      <div style={s.header}>
        <button onClick={() => navigate('/home')} style={s.back}>← Home</button>
        <div style={{ fontFamily:'Cabinet Grotesk', fontSize:18, fontWeight:900 }}>My Profile</div>
        <div style={{ width:60 }} />
      </div>

      <div style={s.body}>
        {/* Avatar + name banner */}
        <div style={s.banner}>
          <div style={s.avatar}>
            {user?.avatar
              ? <img src={user.avatar} alt="" style={{ width:'100%', height:'100%', borderRadius:'50%', objectFit:'cover' }} />
              : <span style={{ fontFamily:'Cabinet Grotesk', fontSize:32, fontWeight:900, color:'#fff' }}>{initials}</span>}
          </div>
          <div style={{ fontFamily:'Cabinet Grotesk', fontSize:24, fontWeight:900, color:'#fff', marginTop:12 }}>{user?.name}</div>
          <div style={{ fontSize:14, color:'rgba(255,255,255,0.7)', marginTop:4 }}>{user?.email}</div>
          <div style={{ display:'flex', gap:8, marginTop:12, flexWrap:'wrap', justifyContent:'center' }}>
            <span style={{ background:'rgba(255,255,255,0.15)', color:'#fff', padding:'4px 14px', borderRadius:100, fontSize:12, fontWeight:600 }}>Customer</span>
            {user?.isEmailVerified && (
              <span style={{ background:'rgba(0,200,83,0.25)', color:'#B9F6CA', padding:'4px 14px', borderRadius:100, fontSize:12, fontWeight:600 }}>✅ Verified</span>
            )}
          </div>
        </div>

        {/* Basic Info Card */}
        <div style={s.card}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
            <div style={s.cardTitle}>Personal Information</div>
            {!editing ? (
              <button onClick={() => setEditing(true)} style={s.editBtn}>✏️ Edit</button>
            ) : (
              <div style={{ display:'flex', gap:8 }}>
                <button onClick={() => setEditing(false)} style={{ ...s.editBtn, background:'#F5F5F5', color:'#555' }}>Cancel</button>
                <button onClick={handleSave} style={{ ...s.editBtn, background:'#FF4500', color:'#fff' }} disabled={saving}>
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            )}
          </div>

          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            <div>
              <div style={s.fieldLabel}>Full Name</div>
              {editing ? (
                <input value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                  style={s.input} placeholder="Your full name" />
              ) : (
                <div style={s.fieldVal}>{user?.name || '—'}</div>
              )}
            </div>
            <div>
              <div style={s.fieldLabel}>Email</div>
              <div style={{ ...s.fieldVal, color:'#8A8A8A', display:'flex', alignItems:'center', gap:8 }}>
                {user?.email}
                {user?.isEmailVerified && <span style={{ fontSize:11, background:'#E8F5E9', color:'#2E7D32', padding:'2px 8px', borderRadius:100, fontWeight:700 }}>✅ Verified</span>}
              </div>
            </div>
            <div>
              <div style={s.fieldLabel}>Phone Number</div>
              {editing ? (
                <input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})}
                  style={s.input} placeholder="+91 98765 43210" type="tel" />
              ) : (
                <div style={s.fieldVal}>{user?.phone || 'Not added'}</div>
              )}
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
              <div>
                <div style={s.fieldLabel}>Account Type</div>
                <div style={s.fieldVal}>Customer</div>
              </div>
              <div>
                <div style={s.fieldLabel}>Member Since</div>
                <div style={s.fieldVal}>
                  {user?.createdAt
                    ? new Date(user.createdAt).toLocaleDateString('en-IN', { month:'short', year:'numeric' })
                    : '—'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Change Password Card */}
        <div style={s.card}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: showPw ? 16 : 0 }}>
            <div style={s.cardTitle}>Security</div>
            <button onClick={() => setShowPw(!showPw)} style={s.editBtn}>
              {showPw ? 'Cancel' : '🔒 Change Password'}
            </button>
          </div>

          {showPw && (
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              <div>
                <div style={s.fieldLabel}>Current Password</div>
                <input type="password" value={pwForm.current} onChange={e => setPwForm({...pwForm, current:e.target.value})}
                  style={s.input} placeholder="Enter current password" />
              </div>
              <div>
                <div style={s.fieldLabel}>New Password</div>
                <input type="password" value={pwForm.newPw} onChange={e => setPwForm({...pwForm, newPw:e.target.value})}
                  style={s.input} placeholder="Min 6 characters" />
              </div>
              <div>
                <div style={s.fieldLabel}>Confirm New Password</div>
                <input type="password" value={pwForm.confirm} onChange={e => setPwForm({...pwForm, confirm:e.target.value})}
                  style={s.input} placeholder="Repeat new password" />
              </div>
              <button onClick={handleChangePassword} disabled={pwLoading}
                style={{ padding:'13px', borderRadius:100, border:'none', background:'#0D0D0D', color:'#fff', fontSize:15, fontWeight:700, cursor:'pointer', fontFamily:'Satoshi' }}>
                {pwLoading ? 'Updating...' : 'Update Password →'}
              </button>
            </div>
          )}
        </div>

        {/* Quick links */}
        <div style={s.card}>
          <div style={s.cardTitle}>Quick Links</div>
          <div style={{ display:'flex', flexDirection:'column', gap:4, marginTop:4 }}>
            {[
              { label:'📦 My Bookings', path:'/my-bookings' },
              { label:'🏠 Home', path:'/home' },
              { label:'🔍 Find Providers', path:'/search' },
            ].map(({ label, path }) => (
              <button key={path} onClick={() => navigate(path)}
                style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'13px 16px', background:'#FAFAF8', borderRadius:12, border:'1px solid #EDEDED', cursor:'pointer', fontFamily:'Satoshi', fontSize:14, fontWeight:600, color:'#0D0D0D', transition:'background 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.background = '#FFF5F2'}
                onMouseLeave={e => e.currentTarget.style.background = '#FAFAF8'}
              >
                <span>{label}</span>
                <span style={{ color:'#aaa' }}>→</span>
              </button>
            ))}
          </div>
        </div>

        {/* Logout */}
        <button onClick={() => { localStorage.removeItem('fixit_token'); window.location.href = '/login'; }}
          style={{ padding:'15px', borderRadius:100, border:'1.5px solid #FFEBEE', background:'#FFEBEE', color:'#C62828', fontSize:15, fontWeight:700, cursor:'pointer', fontFamily:'Satoshi', width:'100%' }}>
          🚪 Log Out
        </button>
      </div>
    </div>
  );
}

const s = {
  page:       { fontFamily:"'Satoshi',sans-serif", background:'#FAFAF8', minHeight:'100vh', paddingBottom:40 },
  header:     { display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', background:'#fff', borderBottom:'1px solid #EDEDED', position:'sticky', top:0, zIndex:10 },
  back:       { background:'none', border:'none', fontSize:14, cursor:'pointer', color:'#0D0D0D', fontFamily:'Satoshi', fontWeight:600 },
  body:       { padding:'16px', maxWidth:560, margin:'0 auto', display:'flex', flexDirection:'column', gap:16 },
  banner:     { background:'linear-gradient(135deg,#FF4500,#CC3700)', borderRadius:24, padding:'32px 24px', display:'flex', flexDirection:'column', alignItems:'center', textAlign:'center' },
  avatar:     { width:88, height:88, borderRadius:'50%', background:'rgba(255,255,255,0.2)', display:'flex', alignItems:'center', justifyContent:'center', border:'3px solid rgba(255,255,255,0.4)', overflow:'hidden' },
  card:       { background:'#fff', borderRadius:20, padding:'20px', border:'1px solid #EDEDED' },
  cardTitle:  { fontFamily:'Cabinet Grotesk', fontSize:17, fontWeight:900, color:'#0D0D0D' },
  fieldLabel: { fontSize:11, fontWeight:700, color:'#8A8A8A', textTransform:'uppercase', letterSpacing:'0.04em', marginBottom:4 },
  fieldVal:   { fontSize:15, fontWeight:600, color:'#0D0D0D' },
  input:      { width:'100%', padding:'13px 14px', borderRadius:12, border:'1.5px solid #EDEDED', fontSize:14, fontFamily:'Satoshi', outline:'none', background:'#fff', boxSizing:'border-box' },
  editBtn:    { padding:'8px 16px', borderRadius:100, border:'none', background:'#F5F5F5', color:'#0D0D0D', fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'Satoshi' },
};
