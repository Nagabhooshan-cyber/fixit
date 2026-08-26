import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';

const STATUS_BADGE = {
  pending:     { bg:'#FFF8E1', color:'#E65100' },
  accepted:    { bg:'#E3F2FD', color:'#1565C0' },
  in_progress: { bg:'#E8F5E9', color:'#2E7D32' },
  completed:   { bg:'#E8F5E9', color:'#1B5E20' },
  rejected:    { bg:'#FFEBEE', color:'#C62828' },
  cancelled:   { bg:'#F5F5F5', color:'#757575' },
};
const SERVICE_ICONS = { plumber:'🔧', electrician:'⚡', carpenter:'🪚', cleaner:'🧹', other:'🛠️' };

export default function UserDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    api.get(`/admin/users/${id}`)
      .then(res => {
        setUser(res.data.user);
        setBookings(res.data.bookings || []);
      })
      .catch(err => toast.error('Failed to load user details'))
      .finally(() => setLoading(false));
  }, [id]);

  const deleteUser = async () => {
    if (!window.confirm('Delete this user? This cannot be undone.')) return;
    try {
      await api.delete(`/admin/users/${id}`);
      toast.success('User deleted');
      navigate('/admin');
    } catch { toast.error('Failed'); }
  };

  if (loading) return <div style={{ padding:40, fontFamily:'Satoshi' }}>Loading...</div>;
  if (!user) return <div style={{ padding:40, fontFamily:'Satoshi' }}>User not found</div>;

  const totalSpent = bookings.reduce((sum, b) => b.paymentStatus === 'paid' ? sum + (b.finalPaidAmount || ((b.amount || 0) + (b.platformFee || 0))) : sum, 0);

  return (
    <div className="admin-container" style={{ display:'flex', minHeight:'100vh', fontFamily:"'Satoshi',sans-serif", background:'#FAFAF8' }}>
      
      {/* Mobile Header */}
      <div className="admin-mobile-header">
        <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:900, color:'#fff' }}>
          Fix<span style={{color:'#FF4500'}}>It</span> Admin
        </div>
        <button onClick={() => setSidebarOpen(!sidebarOpen)} className="admin-menu-toggle">
          {sidebarOpen ? '✕' : '☰'}
        </button>
      </div>

      {/* Sidebar (simplified for detail pages) */}
      <div className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`} style={{ width:220, background:'#0D0D0D', padding:'28px 16px', display:'flex', flexDirection:'column', gap:4, position:'sticky', top:0, height:'100vh', overflowY:'auto' }}>
        <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:900, color:'#fff', marginBottom:8, padding:'0 8px' }}>
          Fix<span style={{color:'#FF4500'}}>It</span> Admin
        </div>
        <div style={{ fontSize:11, color:'#555', padding:'0 8px', marginBottom:20 }}>{process.env.REACT_APP_ADMIN_EMAIL || 'Administrator'}</div>
        <button onClick={() => navigate('/admin')} style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 12px', borderRadius:12, border:'none', cursor:'pointer', fontFamily:'Satoshi', fontSize:14, fontWeight:600, textAlign:'left', background:'rgba(255,255,255,0.1)', color:'#fff' }}>
          ← Return to Dashboard
        </button>
      </div>

      {/* Main Content */}
      <div className="admin-main" style={{ flex:1, padding:'36px 32px', overflowY:'auto' }}>
        
        {/* Header & Basic Info */}
        <div className="admin-details-header" style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:32, flexWrap:'wrap', gap:20 }}>
          <div className="admin-details-profile" style={{ display:'flex', gap:20, alignItems:'center' }}>
            <div style={{ width:80, height:80, borderRadius:'50%', background:'linear-gradient(135deg,#1565C0,#0D47A1)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:36, color:'#fff', fontWeight:700, overflow:'hidden', flexShrink:0 }}>
              {user.avatar ? <img src={user.avatar} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/> : user.name?.[0]}
            </div>
            <div>
              <div style={{ fontFamily:'Cabinet Grotesk', fontSize:32, fontWeight:900, letterSpacing:'-1px' }}>{user.name}</div>
              <div style={{ fontSize:15, color:'#555', marginTop:4 }}>{user.email} {user.phone ? `· ${user.phone}` : ''}</div>
              <div style={{ display:'flex', gap:10, marginTop:10, flexWrap:'wrap' }}>
                <span style={{ fontSize:12, padding:'4px 10px', borderRadius:100, background:'#E3F2FD', color:'#1565C0', fontWeight:600 }}>Customer</span>
                <span style={{ fontSize:12, padding:'4px 10px', borderRadius:100, fontWeight:600, background: user.isEmailVerified ? '#E8F5E9' : '#FFF8E1', color: user.isEmailVerified ? '#2E7D32' : '#E65100' }}>
                  {user.isEmailVerified ? '✅ Email Verified' : '⏳ Email Unverified'}
                </span>
                <span style={{ fontSize:12, padding:'4px 10px', borderRadius:100, background:'#F5F5F5', color:'#555', fontWeight:600 }}>
                  ID: {user._id}
                </span>
              </div>
            </div>
          </div>
          <div className="admin-details-actions" style={{ display:'flex', gap:12 }}>
            <button onClick={deleteUser} style={{ padding:'10px 20px', borderRadius:100, border:'none', background:'#FFEBEE', color:'#C62828', fontSize:14, fontWeight:700, cursor:'pointer' }}>🗑️ Delete Account</button>
          </div>
        </div>

        <div className="admin-details-grid" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:24, marginBottom:32 }}>
          {/* Account Details Card */}
          <div style={{ background:'#fff', borderRadius:20, padding:24, border:'1px solid #EDEDED' }}>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:800, marginBottom:16 }}>Account Information</div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
              <div>
                <div style={{ fontSize:12, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase' }}>Registration Date</div>
                <div style={{ fontSize:15, fontWeight:600 }}>{new Date(user.createdAt).toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'})}</div>
              </div>
              <div>
                <div style={{ fontSize:12, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase' }}>Last Updated</div>
                <div style={{ fontSize:15, fontWeight:600 }}>{new Date(user.updatedAt).toLocaleDateString('en-IN')}</div>
              </div>
              <div>
                <div style={{ fontSize:12, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase' }}>Total Bookings</div>
                <div style={{ fontSize:15, fontWeight:600 }}>{bookings.length}</div>
              </div>
              <div>
                <div style={{ fontSize:12, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase' }}>Total Spent</div>
                <div style={{ fontSize:15, fontWeight:600, color:'#2E7D32' }}>₹{totalSpent}</div>
              </div>
            </div>
          </div>

          {/* Contact Details Card */}
          <div style={{ background:'#fff', borderRadius:20, padding:24, border:'1px solid #EDEDED' }}>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:800, marginBottom:16 }}>Personal Details</div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr', gap:16 }}>
              <div>
                <div style={{ fontSize:12, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase' }}>Address</div>
                <div style={{ fontSize:15, fontWeight:600 }}>{user.address || 'Not provided'}</div>
              </div>
              <div style={{ display:'flex', gap:32 }}>
                <div>
                  <div style={{ fontSize:12, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase' }}>Gender</div>
                  <div style={{ fontSize:15, fontWeight:600, textTransform:'capitalize' }}>{user.gender || 'Not provided'}</div>
                </div>
                <div>
                  <div style={{ fontSize:12, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase' }}>Date of Birth</div>
                  <div style={{ fontSize:15, fontWeight:600 }}>{user.dob ? new Date(user.dob).toLocaleDateString('en-IN') : 'Not provided'}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Transaction / Booking History */}
        <div style={{ background:'#fff', borderRadius:20, padding:24, border:'1px solid #EDEDED' }}>
          <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:800, marginBottom:20 }}>Booking & Transaction History</div>
          
          {bookings.length === 0 ? (
            <div style={{ color:'#8A8A8A', padding:'20px 0', textAlign:'center' }}>No bookings found for this user.</div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              {bookings.map(b => {
                const st = STATUS_BADGE[b.status] || STATUS_BADGE.pending;
                return (
                  <div key={b._id} style={{ display:'flex', alignItems:'center', gap:16, background:'#FAFAF8', borderRadius:16, padding:'16px 20px', border:'1px solid #EDEDED' }}>
                    <div style={{ width:48, height:48, borderRadius:12, background:'#FBE9E7', display:'flex', alignItems:'center', justifyContent:'center', fontSize:24, flexShrink:0 }}>
                      {SERVICE_ICONS[b.service]||'🛠️'}
                    </div>
                    <div style={{ flex:1 }}>
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:8 }}>
                        <div>
                          <div style={{ fontFamily:'Cabinet Grotesk', fontWeight:800, fontSize:16, textTransform:'capitalize' }}>{b.service}</div>
                          <div style={{ fontSize:13, color:'#555', marginTop:2 }}>
                            Provider: <span onClick={()=>navigate(`/admin/providers/${b.provider?._id}`)} style={{color:'#1565C0', cursor:'pointer', fontWeight:600, textDecoration:'underline'}}>{b.provider?.user?.name || 'Any/Unassigned'}</span>
                          </div>
                          <div style={{ fontSize:12, color:'#8A8A8A', marginTop:6 }}>
                            📅 {new Date(b.scheduledAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}
                          </div>
                          <div style={{ fontSize:12, color:'#8A8A8A', marginTop:2 }}>📍 {b.address}</div>
                        </div>
                        <div style={{ display:'flex', flexDirection:'column', gap:8, alignItems:'flex-end' }}>
                          <div style={{ fontSize:18, fontWeight:800, fontFamily:'Cabinet Grotesk' }}>₹{b.finalPaidAmount || ((b.amount || 0) + (b.platformFee || 0))}</div>
                          <div style={{ display:'flex', gap:6 }}>
                            <span style={{ padding:'4px 10px', borderRadius:100, fontSize:11, fontWeight:700, background:st.bg, color:st.color, textTransform:'capitalize' }}>
                              {b.status?.replace('_',' ')}
                            </span>
                            <span style={{ fontSize:11, background: b.paymentStatus==='paid'?'#E8F5E9':'#FFF8E1', color:b.paymentStatus==='paid'?'#2E7D32':'#E65100', padding:'4px 10px', borderRadius:100, fontWeight:700 }}>
                              {b.paymentStatus==='paid'?'✅ Paid':'⏳ Unpaid'}
                            </span>
                          </div>
                          <div style={{ fontSize:11, color:'#8A8A8A' }}>Mode: {b.paymentMode}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
