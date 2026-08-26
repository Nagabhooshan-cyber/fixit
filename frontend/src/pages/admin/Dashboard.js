import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';

const SERVICE_ICONS = { plumber:'🔧', electrician:'⚡', carpenter:'🪚', cleaner:'🧹', other:'🛠️' };

const STATUS_BADGE = {
  pending:     { bg:'#FFF8E1', color:'#E65100' },
  accepted:    { bg:'#E3F2FD', color:'#1565C0' },
  in_progress: { bg:'#E8F5E9', color:'#2E7D32' },
  completed:   { bg:'#E8F5E9', color:'#1B5E20' },
  rejected:    { bg:'#FFEBEE', color:'#C62828' },
  cancelled:   { bg:'#F5F5F5', color:'#757575' },
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [tab,       setTab]       = useState('overview');
  const [stats,     setStats]     = useState({});
  const [providers, setProviders] = useState([]);
  const [users,     setUsers]     = useState([]);
  const [bookings,  setBookings]  = useState([]);
  const [serviceCategories, setServiceCategories] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [filter,    setFilter]    = useState('all'); // all | pending | approved | rejected
  const [supportSettings, setSupportSettings] = useState({ aim:'', supportEmail:'', contactEmail:'', phone:'', address:'', linkedin:'', facebook:'', twitter:'', mapIframe:'' });
  const [savingSettings, setSavingSettings] = useState(false);

  const [newCat, setNewCat] = useState({ name:'', displayName:'', icon:'' });
  const [newSub, setNewSub] = useState({ name:'', defaultPrice:'' });
  const [activeCatId, setActiveCatId] = useState(null);

  // Bookings search & modal
  const [bookingSearch, setBookingSearch] = useState('');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [adminStatus, setAdminStatus] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Revenue & Policy
  const [appRevenue, setAppRevenue] = useState({});
  const [cancelPolicy, setCancelPolicy] = useState({ freeCancelHours:24, penaltyPercent:50 });
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [settlingId, setSettlingId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [s, p, u, b, setRes, srvRes, revRes, polRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/providers'),
        api.get('/admin/users'),
        api.get('/admin/bookings'),
        api.get('/settings'),
        api.get('/services'),
        api.get('/admin/app-revenue'),
        api.get('/admin/cancellation-policy'),
      ]);
      setStats(s.data);
      setProviders(p.data.providers || []);
      setUsers(u.data.users || []);
      setBookings(b.data.bookings || []);
      if(setRes.data.settings) setSupportSettings(setRes.data.settings);
      setServiceCategories(srvRes.data.services || []);
      setAppRevenue(revRes.data.revenue || {});
      if(polRes.data.policy) setCancelPolicy(polRes.data.policy);
    } catch (err) {
      toast.error('Failed to load admin data');
    } finally { setLoading(false); }
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await api.put('/settings', supportSettings);
      toast.success('Support settings updated successfully!');
    } catch { toast.error('Failed to update settings'); }
    finally { setSavingSettings(false); }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/services', { ...newCat, subServices:[] });
      setServiceCategories([...serviceCategories, res.data.service]);
      setNewCat({ name:'', displayName:'', icon:'' });
      toast.success('Category added');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to add'); }
  };

  const handleDeleteCategory = async (id) => {
    if(!window.confirm('Delete category?')) return;
    try {
      await api.delete(`/services/${id}`);
      setServiceCategories(serviceCategories.filter(c => c._id !== id));
      toast.success('Deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const handleAddSubService = async (cat) => {
    if(!newSub.name || !newSub.defaultPrice) return toast.error('Fill name and price');
    try {
      const updated = { ...cat, subServices: [...cat.subServices, { name: newSub.name, defaultPrice: Number(newSub.defaultPrice) }] };
      const res = await api.put(`/services/${cat._id}`, updated);
      setServiceCategories(serviceCategories.map(c => c._id === cat._id ? res.data.service : c));
      setNewSub({ name:'', defaultPrice:'' });
      toast.success('Added sub-service');
    } catch { toast.error('Failed to add'); }
  };

  const handleRemoveSubService = async (cat, subIdx) => {
    try {
      const updatedSubs = cat.subServices.filter((_, i) => i !== subIdx);
      const res = await api.put(`/services/${cat._id}`, { ...cat, subServices: updatedSubs });
      setServiceCategories(serviceCategories.map(c => c._id === cat._id ? res.data.service : c));
    } catch { toast.error('Failed to remove'); }
  };

  const verifyProvider = async (id) => {
    try {
      await api.put(`/admin/providers/${id}/verify`);
      setProviders(prev => prev.map(p => p._id===id ? {...p, isVerified:true, status:'approved'} : p));
      toast.success('Provider verified and is now visible in search!');
      // Update stats manually
      setStats(s => ({ ...s, providers: s.providers + 1, unverified: Math.max(0, s.unverified - 1) }));
    } catch { toast.error('Failed'); }
  };

  const rejectProvider = async (id) => {
    try {
      await api.put(`/admin/providers/${id}/reject`);
      setProviders(prev => prev.map(p => p._id===id ? {...p, isVerified:false, status:'rejected'} : p));
      toast.success('Provider rejected');
      setStats(s => ({ ...s, rejected: s.rejected + 1, unverified: Math.max(0, s.unverified - 1) }));
    } catch { toast.error('Failed'); }
  };

  const deleteUser = async (id) => {
    if (!window.confirm('Delete this user? This cannot be undone.')) return;
    try {
      await api.delete(`/admin/users/${id}`);
      setUsers(prev => prev.filter(u => u._id !== id));
      toast.success('User deleted');
    } catch { toast.error('Failed'); }
  };

  const deleteProvider = async (id) => {
    if (!window.confirm('Delete this provider? This will remove their provider profile and associated user account. This cannot be undone.')) return;
    try {
      await api.delete(`/admin/providers/${id}`);
      setProviders(prev => prev.filter(p => p._id !== id));
      toast.success('Provider deleted successfully');
      loadAll();
    } catch { toast.error('Failed to delete provider'); }
  };

  const deleteBooking = async (id) => {
    if (!window.confirm('Delete this booking record? This cannot be undone.')) return;
    try {
      await api.delete(`/admin/bookings/${id}`);
      setBookings(prev => prev.filter(b => b._id !== id));
      toast.success('Booking deleted successfully');
      loadAll();
    } catch { toast.error('Failed to delete booking'); }
  };

  const filteredProviders = providers.filter(p => {
    const matchSearch = !search || p.user?.name?.toLowerCase().includes(search.toLowerCase()) || p.user?.email?.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || p.status === filter;
    return matchSearch && matchFilter;
  });

  const filteredUsers = users.filter(u =>
    !search || u.name?.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredBookings = bookings.filter(b => {
    if (!bookingSearch) return true;
    const q = bookingSearch.toLowerCase();
    return b.customer?.name?.toLowerCase().includes(q) ||
           b.customer?.phone?.toLowerCase().includes(q) ||
           b._id.toLowerCase().includes(q);
  });

  const adminUpdateStatus = async () => {
    if (!adminStatus || !selectedBooking) return;
    setUpdatingStatus(true);
    try {
      const { data } = await api.put(`/admin/bookings/${selectedBooking._id}/status`, { status: adminStatus });
      setBookings(prev => prev.map(b => b._id === selectedBooking._id ? data.booking : b));
      setSelectedBooking(data.booking);
      toast.success(`Booking status updated to ${adminStatus}`);
    } catch (err) { toast.error(err.response?.data?.message || 'Update failed'); }
    finally { setUpdatingStatus(false); }
  };

  const saveCancelPolicy = async () => {
    setSavingPolicy(true);
    try {
      await api.put('/admin/cancellation-policy', cancelPolicy);
      toast.success('Cancellation policy saved!');
    } catch { toast.error('Failed to save policy'); }
    finally { setSavingPolicy(false); }
  };

  const settleProvider = async (providerId) => {
    setSettlingId(providerId);
    try {
      const res = await api.post(`/admin/providers/${providerId}/settle`, {}, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a'); a.href = url; a.download = `settlement_${providerId}.pdf`; a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Settlement PDF generated and downloaded!');
      loadAll(); // refresh earnings
    } catch { toast.error('Failed to generate settlement'); }
    finally { setSettlingId(null); }
  };

  const STAT_CARDS = [
    { label:'Customers',       value:stats.users       || 0, icon:'🙋', color:'#1565C0', bg:'#E3F2FD' },
    { label:'Verified Pros',   value:stats.providers   || 0, icon:'✅', color:'#2E7D32', bg:'#E8F5E9' },
    { label:'Pending Pros',    value:stats.unverified  || 0, icon:'⏳', color:'#F57F17', bg:'#FFFDE7' },
    { label:'Revoked Pros',    value:stats.rejected    || 0, icon:'❌', color:'#C62828', bg:'#FFEBEE' },
    { label:'Total Bookings',  value:stats.bookings    || 0, icon:'📋', color:'#1B5E20', bg:'#E8F5E9' },
    { label:'Revenue (₹)',     value:`₹${(stats.revenue||0).toLocaleString('en-IN')}`, icon:'💰', color:'#4A148C', bg:'#F3E5F5' },
  ];

  const NAV = [
    { id:'overview',   icon:'📊', label:'Overview' },
    { id:'providers',  icon:'🔧', label:'Providers' },
    { id:'users',      icon:'👥', label:'Users' },
    { id:'bookings',   icon:'📋', label:'Bookings' },
    { id:'services',   icon:'🛠️', label:'Services Mgmt' },
    { id:'revenue',    icon:'💰', label:'Revenue & Policy' },
    { id:'settings',   icon:'⚙️', label:'Support Settings' },
  ];

  const NameLink = ({ name, onClick }) => (
    <span onClick={onClick} style={{ fontFamily:'Cabinet Grotesk', fontWeight:900, fontSize:16, color:'#1565C0', cursor:'pointer', textDecoration:'underline' }}>
      {name}
    </span>
  );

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

      {/* Sidebar */}
      <div className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`} style={{ width:220, background:'#0D0D0D', padding:'28px 16px', display:'flex', flexDirection:'column', gap:4, position:'sticky', top:0, height:'100vh', overflowY:'auto' }}>
        <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:900, color:'#fff', marginBottom:8, padding:'0 8px' }}>
          Fix<span style={{color:'#FF4500'}}>It</span> Admin
        </div>
        <div style={{ fontSize:11, color:'#555', padding:'0 8px', marginBottom:20 }}>{process.env.REACT_APP_ADMIN_EMAIL || 'Administrator'}</div>

        {NAV.map(item => (
          <button key={item.id} onClick={() => { setTab(item.id); setSearch(''); setFilter('all'); setSidebarOpen(false); }}
            style={{
              display:'flex', alignItems:'center', gap:10, padding:'12px 12px',
              borderRadius:12, border:'none', cursor:'pointer', fontFamily:'Satoshi',
              fontSize:14, fontWeight:600, textAlign:'left', transition:'all 0.2s',
              background: tab===item.id ? 'rgba(255,69,0,0.15)' : 'transparent',
              color: tab===item.id ? '#FF4500' : 'rgba(255,255,255,0.6)',
            }}>
            <span>{item.icon}</span>{item.label}
          </button>
        ))}

        <div style={{ marginTop:'auto' }}>
          <button onClick={logout} style={{
            display:'flex', alignItems:'center', gap:10, padding:'12px 12px',
            borderRadius:12, border:'none', cursor:'pointer', fontFamily:'Satoshi',
            fontSize:14, fontWeight:600, background:'transparent', color:'#FF4500', width:'100%',
          }}>🚪 Logout</button>
        </div>
      </div>

      {/* Main */}
      <div className="admin-main" style={{ flex:1, padding:'36px 32px', overflowY:'auto', position:'relative' }}>

        {/* Search bar (for providers/users tabs) */}
        {(tab==='providers'||tab==='users') && (
          <div style={{ display:'flex', gap:10, marginBottom:24, alignItems:'center' }}>
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder={`Search ${tab}...`}
              style={{ flex:1, padding:'12px 16px', borderRadius:12, border:'1.5px solid #EDEDED', fontSize:14, fontFamily:'Satoshi', outline:'none', background:'#fff' }}/>
            {tab==='providers' && (
              <div style={{ display:'flex', gap:6 }}>
                {['all','pending','approved','rejected'].map(f => (
                  <button key={f} onClick={() => setFilter(f)} style={{
                    padding:'8px 14px', borderRadius:100, border:'1.5px solid',
                    borderColor: filter===f?'#FF4500':'#EDEDED',
                    background: filter===f?'#FF4500':'#fff',
                    color: filter===f?'#fff':'#555',
                    fontSize:12, fontWeight:600, cursor:'pointer', textTransform:'capitalize',
                  }}>{f}</button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* OVERVIEW */}
        {tab==='overview' && (
          <>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:30, fontWeight:900, letterSpacing:'-1px', marginBottom:24 }}>Dashboard Overview</div>
            <div className="admin-stats-grid" style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:16, marginBottom:32 }}>
              {STAT_CARDS.map(c => (
                <div key={c.label} className="card-hover" style={{ borderRadius:20, padding:'22px 20px', background:c.bg, textAlign:'center' }}>
                  <div style={{ fontSize:28, marginBottom:8 }}>{c.icon}</div>
                  <div style={{ fontFamily:'Cabinet Grotesk', fontSize:28, fontWeight:900, color:c.color }}>{c.value}</div>
                  <div style={{ fontSize:12, color:'#8A8A8A', marginTop:4 }}>{c.label}</div>
                </div>
              ))}
            </div>

            {/* Quick actions */}
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:900, marginBottom:16 }}>Pending verifications</div>
            {providers.filter(p=>p.status==='pending').length === 0 ? (
              <div style={{ background:'#fff', borderRadius:16, padding:24, textAlign:'center', color:'#8A8A8A', border:'1px solid #EDEDED' }}>
                ✅ No pending verifications
              </div>
            ) : (
              providers.filter(p=>p.status==='pending').slice(0,5).map(p => (
                <div key={p._id} className="admin-verif-row" style={{ display:'flex', alignItems:'center', gap:14, background:'#fff', borderRadius:16, padding:'14px 18px', border:'1.5px solid #FFE082', marginBottom:10 }}>
                  <div style={{ width:44, height:44, borderRadius:'50%', background:'linear-gradient(135deg,#FF4500,#CC3700)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, color:'#fff', fontWeight:700, flexShrink:0 }}>
                    {p.user?.name?.[0]}
                  </div>
                  <div style={{ flex:1 }}>
                    <NameLink name={p.user?.name} onClick={() => navigate(`/admin/providers/${p._id}`)} />
                    <div style={{ fontSize:12, color:'#8A8A8A' }}>{p.user?.email} · {p.services?.map(s=>s.type).join(', ')}</div>
                  </div>
                  <div style={{ display:'flex', gap:8 }} className="admin-row-actions">
                    <button onClick={() => verifyProvider(p._id)} style={{ padding:'8px 16px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:13, fontWeight:700, cursor:'pointer' }}>✅ Verify</button>
                    <button onClick={() => rejectProvider(p._id)} style={{ padding:'8px 16px', borderRadius:100, border:'1.5px solid #EDEDED', background:'#fff', color:'#555', fontSize:13, cursor:'pointer' }}>❌ Reject</button>
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {/* PROVIDERS */}
        {tab==='providers' && (
          <>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:28, fontWeight:900, letterSpacing:'-1px', marginBottom:20 }}>
              Providers ({filteredProviders.length})
            </div>
            {loading ? <div style={{color:'#8A8A8A'}}>Loading...</div> : filteredProviders.map(p => (
              <div key={p._id} className="card-hover" style={{ background:'#fff', borderRadius:20, padding:'18px 20px', border:'1px solid #EDEDED', marginBottom:12 }}>
                <div style={{ display:'flex', alignItems:'flex-start', gap:14 }} className="admin-provider-row">
                  <div style={{ width:52, height:52, borderRadius:'50%', background:'linear-gradient(135deg,#FF4500,#CC3700)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:22, color:'#fff', fontWeight:700, flexShrink:0, overflow:'hidden' }}>
                    {p.user?.avatar ? <img src={p.user.avatar} alt="" style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:'50%'}}/> : p.user?.name?.[0]}
                  </div>
                  <div style={{ flex:1 }} className="admin-provider-info-wrap">
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:8 }} className="admin-provider-header-row">
                      <div>
                        <NameLink name={p.user?.name} onClick={() => navigate(`/admin/providers/${p._id}`)} />
                        <div style={{ fontSize:13, color:'#8A8A8A' }}>{p.user?.email} · {p.user?.phone}</div>
                        <div style={{ fontSize:13, color:'#555', marginTop:4, textTransform:'capitalize' }}>
                          {p.services?.map(s => `${SERVICE_ICONS[s.type]||'🛠️'} ${s.type}${s.customName?' ('+s.customName+')':''}`).join('  ·  ')}
                        </div>
                        <div style={{ fontSize:12, color:'#8A8A8A', marginTop:2 }}>
                          ⭐ {p.rating||0} · {p.totalReviews||0} reviews · {p.experience||0} yrs exp
                        </div>
                        {p.location?.address && (
                          <div style={{ fontSize:12, color:'#8A8A8A', marginTop:2 }}>📍 {p.location.address}</div>
                        )}
                      </div>
                      <div style={{ display:'flex', flexDirection:'column', gap:8, alignItems:'flex-end' }} className="admin-provider-actions">
                        <span style={{
                          padding:'5px 12px', borderRadius:100, fontSize:12, fontWeight:700,
                          background: p.status==='approved'?'#E8F5E9':p.status==='rejected'?'#FFEBEE':'#FFF8E1',
                          color:      p.status==='approved'?'#1B5E20':p.status==='rejected'?'#C62828':'#E65100',
                          textTransform:'capitalize',
                        }}>{p.isVerified?'✅ ':p.status==='rejected'?'❌ ':'⏳ '}{p.status||'pending'}</span>
                        <div style={{ display:'flex', gap:6 }}>
                          {!p.isVerified && p.status !== 'rejected' && (
                            <button onClick={() => verifyProvider(p._id)} style={{ padding:'8px 14px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:12, fontWeight:700, cursor:'pointer' }}>Verify</button>
                          )}
                          {p.isVerified && (
                            <button onClick={() => rejectProvider(p._id)} style={{ padding:'8px 14px', borderRadius:100, border:'1.5px solid #EDEDED', background:'#fff', color:'#555', fontSize:12, cursor:'pointer' }}>Revoke</button>
                          )}
                          {p.status === 'rejected' && (
                            <button onClick={() => verifyProvider(p._id)} style={{ padding:'8px 14px', borderRadius:100, border:'none', background:'#1565C0', color:'#fff', fontSize:12, fontWeight:700, cursor:'pointer' }}>Re-verify</button>
                          )}
                          <button onClick={() => deleteProvider(p._id)} style={{ padding:'8px 14px', borderRadius:100, border:'1.5px solid #FFCDD2', background:'#FFEBEE', color:'#C62828', fontSize:12, fontWeight:600, cursor:'pointer' }}>
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </>
        )}

        {/* USERS */}
        {tab==='users' && (
          <>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:28, fontWeight:900, letterSpacing:'-1px', marginBottom:20 }}>
              Users ({filteredUsers.filter(u=>u.role==='customer').length} customers)
            </div>
            {loading ? <div style={{color:'#8A8A8A'}}>Loading...</div> :
              filteredUsers.filter(u => u.role === 'customer').map(u => (
                <div key={u._id} className="card-hover" style={{ display:'flex', alignItems:'center', gap:14, background:'#fff', borderRadius:16, padding:'14px 18px', border:'1px solid #EDEDED', marginBottom:10 }}>
                  <div style={{ width:44, height:44, borderRadius:'50%', background:'linear-gradient(135deg,#1565C0,#0D47A1)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, color:'#fff', fontWeight:700, flexShrink:0, overflow:'hidden' }}>
                    {u.avatar ? <img src={u.avatar} alt="" style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:'50%'}}/> : u.name?.[0]}
                  </div>
                  <div style={{ flex:1 }}>
                    <NameLink name={u.name} onClick={() => navigate(`/admin/users/${u._id}`)} />
                    <div style={{ fontSize:13, color:'#8A8A8A' }}>{u.email} {u.phone ? `· ${u.phone}` : ''}</div>
                    <div style={{ display:'flex', gap:8, marginTop:4, flexWrap:'wrap' }}>
                      <span style={{ fontSize:11, background:'#E3F2FD', color:'#1565C0', padding:'2px 8px', borderRadius:100, fontWeight:600 }}>Customer</span>
                      {u.isEmailVerified
                        ? <span style={{ fontSize:11, background:'#E8F5E9', color:'#2E7D32', padding:'2px 8px', borderRadius:100, fontWeight:600 }}>✅ Email verified</span>
                        : <span style={{ fontSize:11, background:'#FFF8E1', color:'#E65100', padding:'2px 8px', borderRadius:100, fontWeight:600 }}>⏳ Unverified</span>}
                      <span style={{ fontSize:11, color:'#aaa' }}>Joined {new Date(u.createdAt).toLocaleDateString('en-IN')}</span>
                    </div>
                  </div>
                  <button onClick={() => deleteUser(u._id)} style={{ padding:'7px 14px', borderRadius:100, border:'1.5px solid #FFCDD2', background:'#FFEBEE', color:'#C62828', fontSize:12, fontWeight:600, cursor:'pointer' }}>
                    Delete
                  </button>
                </div>
              ))
            }
          </>
        )}

        {/* BOOKINGS */}
        {tab==='bookings' && (
          <>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:28, fontWeight:900, letterSpacing:'-1px', marginBottom:16 }}>
              All Bookings ({filteredBookings.length})
            </div>

            {/* Search bar */}
            <div style={{ display:'flex', gap:10, marginBottom:20 }}>
              <input value={bookingSearch} onChange={e => setBookingSearch(e.target.value)}
                placeholder="Search by customer name, phone or booking ID..."
                style={{ flex:1, padding:'12px 16px', borderRadius:12, border:'1.5px solid #EDEDED', fontSize:14, fontFamily:'Satoshi', outline:'none', background:'#fff' }}/>
              {bookingSearch && <button onClick={() => setBookingSearch('')} style={{ padding:'10px 16px', borderRadius:12, border:'1.5px solid #EDEDED', background:'#fff', cursor:'pointer', fontSize:13 }}>✕ Clear</button>}
            </div>

            {loading ? <div style={{color:'#8A8A8A'}}>Loading...</div> : filteredBookings.map(b => {
              const st = STATUS_BADGE[b.status] || STATUS_BADGE.pending;
              return (
                <div key={b._id} className="card-hover admin-booking-row" onClick={() => { setSelectedBooking(b); setAdminStatus(b.status); }}
                  style={{ display:'flex', alignItems:'flex-start', gap:14, background:'#fff', borderRadius:16, padding:'14px 18px', border:'1px solid #EDEDED', marginBottom:10, cursor:'pointer', transition:'box-shadow 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.boxShadow='0 4px 20px rgba(0,0,0,0.08)'}
                  onMouseLeave={e => e.currentTarget.style.boxShadow='none'}>
                  <div style={{ width:42, height:42, borderRadius:12, background:'#FBE9E7', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, flexShrink:0 }}>
                    {SERVICE_ICONS[b.service]||'🛠️'}
                  </div>
                  <div style={{ flex:1 }} className="admin-booking-info-wrap">
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:8 }} className="admin-booking-header-row">
                      <div>
                        <div style={{ fontFamily:'Cabinet Grotesk', fontWeight:800, fontSize:15 }}>{b.subService || b.service}</div>
                        <div style={{ fontSize:13, color:'#555', marginTop:2 }}>
                          👤 {b.customer?.name} · 📱 {b.customer?.phone || 'N/A'}
                        </div>
                        <div style={{ fontSize:12, color:'#8A8A8A', marginTop:4 }}>
                          📅 {new Date(b.scheduledAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}
                          &nbsp;·&nbsp; ₹{b.amount} + ₹{b.platformFee} other fees
                          &nbsp;·&nbsp; {b.paymentMode==='upfront'?'💳 Upfront':'🤝 Pay after'}
                        </div>
                        <div style={{ fontSize:11, color:'#aaa' }}>ID: {b._id}</div>
                      </div>
                      <div style={{ display:'flex', flexDirection:'column', gap:6, alignItems:'flex-end' }} className="admin-booking-actions">
                        <span style={{ padding:'5px 12px', borderRadius:100, fontSize:12, fontWeight:700, background:st.bg, color:st.color, textTransform:'capitalize', whiteSpace:'nowrap' }}>
                          {b.status?.replace('_',' ')}
                        </span>
                        <span style={{ fontSize:11, background: b.paymentStatus==='paid'?'#E8F5E9':b.paymentStatus==='refunded'?'#F3E5F5':'#FFF8E1', color:b.paymentStatus==='paid'?'#2E7D32':b.paymentStatus==='refunded'?'#6A1B9A':'#E65100', padding:'3px 8px', borderRadius:100, fontWeight:600 }}>
                          {b.paymentStatus==='paid'?'✅ Paid':b.paymentStatus==='refunded'?'↩️ Refunded':'⏳ Unpaid'}
                        </span>
                        <button onClick={(e) => { e.stopPropagation(); deleteBooking(b._id); }}
                          style={{ marginTop:4, padding:'6px 12px', borderRadius:100, border:'1.5px solid #FFCDD2', background:'#FFEBEE', color:'#C62828', fontSize:11, fontWeight:600, cursor:'pointer' }}>
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Booking Detail Modal */}
            {selectedBooking && (
              <div style={{ position:'fixed', top:0, left:0, right:0, bottom:0, background:'rgba(0,0,0,0.55)', backdropFilter:'blur(4px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000, padding:20 }}
                onClick={e => { if(e.target===e.currentTarget) setSelectedBooking(null); }}>
                <div className="admin-modal-card" style={{ background:'#fff', borderRadius:24, padding:32, maxWidth:600, width:'100%', maxHeight:'90vh', overflowY:'auto', boxShadow:'0 24px 64px rgba(0,0,0,0.25)' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
                    <div style={{ fontFamily:'Cabinet Grotesk', fontSize:22, fontWeight:900 }}>Booking Details</div>
                    <button onClick={() => setSelectedBooking(null)} style={{ width:32, height:32, borderRadius:'50%', border:'1.5px solid #EDEDED', background:'#fff', fontSize:18, cursor:'pointer' }}>×</button>
                  </div>

                  {[['Booking ID', selectedBooking._id],
                    ['Service', selectedBooking.subService || selectedBooking.service],
                    ['Status', selectedBooking.status?.replace('_',' ')],
                    ['Payment Mode', selectedBooking.paymentMode],
                    ['Payment Status', selectedBooking.paymentStatus],
                    ['Base Amount', `₹${selectedBooking.amount}`],
                    ['Other Fees (5%)', `₹${selectedBooking.platformFee}`],
                    ['Payment Processing Fee', selectedBooking.paymentProcessingFee ? `₹${selectedBooking.paymentProcessingFee}` : '—'],
                    ['Total Payable', `₹${selectedBooking.finalPaidAmount || ((selectedBooking.amount||0)+(selectedBooking.platformFee||0))}`],
                    ['Scheduled', new Date(selectedBooking.scheduledAt).toLocaleString('en-IN')],
                    ['Address', selectedBooking.address],
                    ['Customer', selectedBooking.customer?.name],
                    ['Customer Phone', selectedBooking.customer?.phone],
                    ['Provider', selectedBooking.provider?.user?.name],
                    ['Provider Phone', selectedBooking.provider?.user?.phone],
                    ['Start OTP', selectedBooking.startOtp || '—'],
                    ['End OTP', selectedBooking.endOtp || '—'],
                    ['Provider Penalty', selectedBooking.providerPenalty ? `₹${selectedBooking.providerPenalty}` : '—'],
                    ['Cancel Penalty', selectedBooking.cancellationPenalty ? `₹${selectedBooking.cancellationPenalty}` : '—'],
                    ['Refund Amount', selectedBooking.refundAmount ? `₹${selectedBooking.refundAmount}` : '—'],
                    ['Cancelled By', selectedBooking.cancelledBy || '—'],
                  ].map(([label, val]) => (
                    <div key={label} style={{ display:'flex', justifyContent:'space-between', padding:'8px 0', borderBottom:'1px solid #F5F5F5', fontSize:13 }}>
                      <span style={{ color:'#888', fontWeight:600 }}>{label}</span>
                      <span style={{ fontWeight:700, textTransform:'capitalize', maxWidth:300, textAlign:'right', wordBreak:'break-all' }}>{val}</span>
                    </div>
                  ))}

                  {/* Admin status override */}
                  <div style={{ marginTop:24, background:'#FFF8E1', borderRadius:16, padding:20 }}>
                    <div style={{ fontFamily:'Cabinet Grotesk', fontWeight:800, fontSize:16, marginBottom:12 }}>⚙️ Admin Override — Update Status</div>
                    <div style={{ display:'flex', gap:10 }}>
                      <select value={adminStatus} onChange={e => setAdminStatus(e.target.value)}
                        style={{ flex:1, padding:'10px 14px', borderRadius:12, border:'1.5px solid #EDEDED', fontSize:14, fontFamily:'Satoshi', outline:'none' }}>
                        {['pending','accepted','in_progress','completed','rejected','cancelled'].map(s => (
                          <option key={s} value={s}>{s.replace('_',' ')}</option>
                        ))}
                      </select>
                      <button onClick={adminUpdateStatus} disabled={updatingStatus}
                        style={{ padding:'10px 20px', borderRadius:12, border:'none', background:'#FF4500', color:'#fff', fontWeight:700, fontSize:14, cursor:'pointer', opacity: updatingStatus ? 0.7 : 1 }}>
                        {updatingStatus ? 'Updating...' : 'Update'}
                      </button>
                    </div>
                    <div style={{ fontSize:11, color:'#888', marginTop:8 }}>No OTP required — admin override bypasses verification.</div>
                  </div>

                  {/* Danger Zone — Delete Booking */}
                  <div style={{ marginTop:24, borderTop:'1px solid #F5F5F5', paddingTop:20, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <div>
                      <div style={{ fontWeight:700, fontSize:14, color:'#C62828' }}>Danger Zone</div>
                      <div style={{ fontSize:11, color:'#8A8A8A' }}>Completely delete this booking record.</div>
                    </div>
                    <button onClick={() => { deleteBooking(selectedBooking._id); setSelectedBooking(null); }}
                      style={{ padding:'8px 16px', borderRadius:12, border:'1.5px solid #FFCDD2', background:'#FFEBEE', color:'#C62828', fontSize:13, fontWeight:700, cursor:'pointer' }}>
                      🗑️ Delete Booking
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
        {/* REVENUE & POLICY */}
        {tab==='revenue' && (
          <div>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:28, fontWeight:900, letterSpacing:'-1px', marginBottom:8 }}>
              Revenue & Settlements
            </div>
            <p style={{ color:'#8A8A8A', marginBottom:24 }}>Platform revenue, global cancellation rules, and provider payout settlement.</p>

            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))', gap:14, marginBottom:24 }}>
              {[
                ['Upfront Other Fees', appRevenue.platformFeeUpfront || 0, '#E3F2FD', '#1565C0'],
                ['Direct Fees Owed', appRevenue.platformFeeDirect || 0, '#FFF8E1', '#E65100'],
                ['Rejection Penalties', appRevenue.penaltyRevenue || 0, '#FFEBEE', '#C62828'],
                ['Cancellation Revenue', appRevenue.cancellationRevenue || 0, '#E8F5E9', '#1B5E20'],
              ].map(([label, value, bg, color]) => (
                <div key={label} style={{ background:bg, borderRadius:16, padding:20, border:'1px solid rgba(0,0,0,0.04)' }}>
                  <div style={{ fontSize:12, color:'#666', fontWeight:700 }}>{label}</div>
                  <div style={{ fontFamily:'Cabinet Grotesk', fontSize:28, fontWeight:900, color, marginTop:6 }}>₹{Number(value).toLocaleString('en-IN')}</div>
                </div>
              ))}
            </div>

            <div style={{ background:'#fff', border:'1px solid #EDEDED', borderRadius:20, padding:24, marginBottom:24 }}>
              <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:900, marginBottom:16 }}>Cancellation Policy</div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))', gap:14, alignItems:'end' }}>
                <div>
                  <label style={{ fontSize:12, fontWeight:700, color:'#555', display:'block', marginBottom:6 }}>Free Cancel Hours</label>
                  <input type="number" min="0" value={cancelPolicy.freeCancelHours || 0}
                    onChange={e=>setCancelPolicy({...cancelPolicy, freeCancelHours:Number(e.target.value)})}
                    style={{ width:'100%', padding:'11px 12px', borderRadius:10, border:'1.5px solid #EDEDED', fontFamily:'Satoshi' }} />
                </div>
                <div>
                  <label style={{ fontSize:12, fontWeight:700, color:'#555', display:'block', marginBottom:6 }}>Penalty Percent</label>
                  <input type="number" min="0" max="100" value={cancelPolicy.penaltyPercent || 0}
                    onChange={e=>setCancelPolicy({...cancelPolicy, penaltyPercent:Number(e.target.value)})}
                    style={{ width:'100%', padding:'11px 12px', borderRadius:10, border:'1.5px solid #EDEDED', fontFamily:'Satoshi' }} />
                </div>
                <button onClick={saveCancelPolicy} disabled={savingPolicy}
                  style={{ padding:'12px 18px', borderRadius:12, border:'none', background:'#FF4500', color:'#fff', fontWeight:800, cursor:'pointer', opacity:savingPolicy?0.7:1 }}>
                  {savingPolicy ? 'Saving...' : 'Save Policy'}
                </button>
              </div>
            </div>

            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:900, marginBottom:14 }}>Provider Settlement</div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))', gap:14 }}>
              {providers.map(p => {
                const net = (p.upfrontEarnings || 0) - (p.penaltyDeductions || 0) - (p.platformFeesOwed || 0);
                return (
                  <div key={p._id} style={{ background:'#fff', border:'1px solid #EDEDED', borderRadius:18, padding:18 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', gap:12, marginBottom:12 }}>
                      <div>
                        <div style={{ fontFamily:'Cabinet Grotesk', fontSize:17, fontWeight:900 }}>{p.user?.name}</div>
                        <div style={{ fontSize:12, color:'#888' }}>{p.user?.email}</div>
                      </div>
                      <div style={{ textAlign:'right' }}>
                        <div style={{ fontSize:11, color:'#888', fontWeight:700 }}>Net Pay</div>
                        <div style={{ fontFamily:'Cabinet Grotesk', fontSize:22, fontWeight:900, color:net>=0?'#1B5E20':'#C62828' }}>₹{net.toLocaleString('en-IN')}</div>
                      </div>
                    </div>
                    {[
                      ['Upfront earnings', p.upfrontEarnings || 0],
                      ['Direct collected', p.directEarnings || 0],
                      ['Other fees owed', -(p.platformFeesOwed || 0)],
                      ['Penalty deductions', -(p.penaltyDeductions || 0)],
                    ].map(([label, value]) => (
                      <div key={label} style={{ display:'flex', justifyContent:'space-between', padding:'6px 0', fontSize:13, borderTop:'1px solid #F5F5F5' }}>
                        <span style={{ color:'#777' }}>{label}</span>
                        <span style={{ fontWeight:800 }}>₹{Number(value).toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                    <button onClick={()=>settleProvider(p._id)} disabled={settlingId===p._id}
                      style={{ width:'100%', marginTop:14, padding:'11px 14px', borderRadius:12, border:'none', background:'#0D0D0D', color:'#fff', fontWeight:800, cursor:'pointer', opacity:settlingId===p._id?0.7:1 }}>
                      {settlingId===p._id ? 'Generating...' : 'Settle & Generate PDF'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {/* SERVICES MANAGEMENT */}
        {tab==='services' && (
          <div>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:28, fontWeight:900, letterSpacing:'-1px', marginBottom:8 }}>
              Global Services
            </div>
            <p style={{ color:'#8A8A8A', marginBottom:24 }}>Manage parent categories and their default sub-services globally.</p>
            
            <form onSubmit={handleAddCategory} className="admin-service-form" style={{ display:'flex', gap:10, marginBottom:24, background:'#fff', padding:20, borderRadius:16, border:'1px solid #EDEDED', alignItems:'flex-end' }}>
              <div style={{ flex:1 }}>
                <label style={{ fontSize:12, fontWeight:700, color:'#555', marginBottom:4, display:'block' }}>Internal Name (e.g. plumber)</label>
                <input value={newCat.name} onChange={e=>setNewCat({...newCat, name:e.target.value.toLowerCase()})} required style={{ width:'100%', padding:'10px', borderRadius:8, border:'1px solid #EDEDED' }} />
              </div>
              <div style={{ flex:1 }}>
                <label style={{ fontSize:12, fontWeight:700, color:'#555', marginBottom:4, display:'block' }}>Display Name (e.g. Plumber)</label>
                <input value={newCat.displayName} onChange={e=>setNewCat({...newCat, displayName:e.target.value})} required style={{ width:'100%', padding:'10px', borderRadius:8, border:'1px solid #EDEDED' }} />
              </div>
              <div style={{ width:80 }}>
                <label style={{ fontSize:12, fontWeight:700, color:'#555', marginBottom:4, display:'block' }}>Icon</label>
                <input value={newCat.icon} onChange={e=>setNewCat({...newCat, icon:e.target.value})} required placeholder="emoji" style={{ width:'100%', padding:'10px', borderRadius:8, border:'1px solid #EDEDED' }} />
              </div>
              <button type="submit" style={{ padding:'10px 20px', borderRadius:8, background:'#FF4500', color:'#fff', border:'none', fontWeight:700, cursor:'pointer' }}>+ Add Category</button>
            </form>

            <div className="admin-services-grid" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
              {serviceCategories.map(cat => (
                <div key={cat._id} style={{ background:'#fff', borderRadius:16, border:'1px solid #EDEDED', overflow:'hidden' }}>
                  <div style={{ background:'#FAFAF8', padding:'16px', borderBottom:'1px solid #EDEDED', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <div style={{ fontFamily:'Cabinet Grotesk', fontSize:18, fontWeight:800 }}>{cat.icon} {cat.displayName}</div>
                    <button onClick={()=>handleDeleteCategory(cat._id)} style={{ background:'none', border:'none', color:'#C62828', cursor:'pointer', fontSize:13, fontWeight:700 }}>Delete</button>
                  </div>
                  <div style={{ padding:'16px' }}>
                    <div style={{ fontSize:12, fontWeight:700, color:'#8A8A8A', marginBottom:8, textTransform:'uppercase' }}>Default Sub-Services</div>
                    {cat.subServices.length === 0 ? (
                      <div style={{ fontSize:13, color:'#aaa', marginBottom:12 }}>No default sub-services defined.</div>
                    ) : (
                      <div style={{ display:'flex', flexDirection:'column', gap:8, marginBottom:16 }}>
                        {cat.subServices.map((sub, idx) => (
                          <div key={idx} style={{ display:'flex', justifyContent:'space-between', fontSize:14, padding:'8px 12px', background:'#FAFAF8', borderRadius:8, border:'1px solid #EDEDED' }}>
                            <span>{sub.name}</span>
                            <div style={{ display:'flex', gap:12, alignItems:'center' }}>
                              <span style={{ fontWeight:700 }}>₹{sub.defaultPrice}</span>
                              <button onClick={()=>handleRemoveSubService(cat, idx)} style={{ border:'none', background:'none', color:'#C62828', cursor:'pointer' }}>✕</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div style={{ display:'flex', gap:8 }}>
                      <input placeholder="New sub-service..." value={activeCatId===cat._id ? newSub.name : ''} 
                        onFocus={()=>setActiveCatId(cat._id)}
                        onChange={e=>setNewSub({...newSub, name:e.target.value})} 
                        style={{ flex:1, padding:'8px 12px', borderRadius:8, border:'1px solid #EDEDED', fontSize:13 }} />
                      <input type="number" placeholder="₹ Price" value={activeCatId===cat._id ? newSub.defaultPrice : ''} 
                        onFocus={()=>setActiveCatId(cat._id)}
                        onChange={e=>setNewSub({...newSub, defaultPrice:e.target.value})} 
                        style={{ width:80, padding:'8px 12px', borderRadius:8, border:'1px solid #EDEDED', fontSize:13 }} />
                      <button onClick={()=>handleAddSubService(cat)} style={{ padding:'8px 16px', borderRadius:8, background:'#0D0D0D', color:'#fff', border:'none', fontSize:13, fontWeight:600, cursor:'pointer' }}>Add</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* SETTINGS */}
        {tab==='settings' && (
          <div style={{ maxWidth:800 }}>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:28, fontWeight:900, letterSpacing:'-1px', marginBottom:8 }}>
              Support Settings
            </div>
            <p style={{ color:'#8A8A8A', marginBottom:24 }}>Manage the content displayed on the Contact Us and Map pages.</p>
            
            <form onSubmit={saveSettings} style={{ display:'flex', flexDirection:'column', gap:20, background:'#fff', padding:32, borderRadius:24, border:'1px solid #EDEDED' }}>
              <div>
                <label style={{ fontSize:13, fontWeight:700, color:'#555', marginBottom:6, display:'block' }}>App Aim / Purpose</label>
                <textarea value={supportSettings.aim} onChange={e=>setSupportSettings({...supportSettings, aim:e.target.value})} rows={4} required
                  style={{ width:'100%', padding:'12px 16px', borderRadius:12, border:'1.5px solid #EDEDED', fontFamily:'Satoshi', outline:'none', fontSize:14 }} />
              </div>
              <div className="admin-settings-grid-2" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
                <div>
                  <label style={{ fontSize:13, fontWeight:700, color:'#555', marginBottom:6, display:'block' }}>Support Email</label>
                  <input type="email" value={supportSettings.supportEmail} onChange={e=>setSupportSettings({...supportSettings, supportEmail:e.target.value})} required
                    style={{ width:'100%', padding:'12px 16px', borderRadius:12, border:'1.5px solid #EDEDED', fontFamily:'Satoshi', outline:'none', fontSize:14 }} />
                </div>
                <div>
                  <label style={{ fontSize:13, fontWeight:700, color:'#555', marginBottom:6, display:'block' }}>Contact Email</label>
                  <input type="email" value={supportSettings.contactEmail} onChange={e=>setSupportSettings({...supportSettings, contactEmail:e.target.value})} required
                    style={{ width:'100%', padding:'12px 16px', borderRadius:12, border:'1.5px solid #EDEDED', fontFamily:'Satoshi', outline:'none', fontSize:14 }} />
                </div>
                <div>
                  <label style={{ fontSize:13, fontWeight:700, color:'#555', marginBottom:6, display:'block' }}>Contact Phone</label>
                  <input type="text" value={supportSettings.phone} onChange={e=>setSupportSettings({...supportSettings, phone:e.target.value})} required
                    style={{ width:'100%', padding:'12px 16px', borderRadius:12, border:'1.5px solid #EDEDED', fontFamily:'Satoshi', outline:'none', fontSize:14 }} />
                </div>
              </div>
              
              <div style={{ borderTop:'1px solid #EDEDED', margin:'8px 0' }} />
              
              <div className="admin-settings-grid-3" style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:20 }}>
                <div>
                  <label style={{ fontSize:13, fontWeight:700, color:'#555', marginBottom:6, display:'block' }}>LinkedIn Link</label>
                  <input type="url" value={supportSettings.linkedin} onChange={e=>setSupportSettings({...supportSettings, linkedin:e.target.value})} required
                    style={{ width:'100%', padding:'12px 16px', borderRadius:12, border:'1.5px solid #EDEDED', fontFamily:'Satoshi', outline:'none', fontSize:14 }} />
                </div>
                <div>
                  <label style={{ fontSize:13, fontWeight:700, color:'#555', marginBottom:6, display:'block' }}>Facebook Link</label>
                  <input type="url" value={supportSettings.facebook} onChange={e=>setSupportSettings({...supportSettings, facebook:e.target.value})} required
                    style={{ width:'100%', padding:'12px 16px', borderRadius:12, border:'1.5px solid #EDEDED', fontFamily:'Satoshi', outline:'none', fontSize:14 }} />
                </div>
                <div>
                  <label style={{ fontSize:13, fontWeight:700, color:'#555', marginBottom:6, display:'block' }}>Twitter / X Link</label>
                  <input type="url" value={supportSettings.twitter} onChange={e=>setSupportSettings({...supportSettings, twitter:e.target.value})} required
                    style={{ width:'100%', padding:'12px 16px', borderRadius:12, border:'1.5px solid #EDEDED', fontFamily:'Satoshi', outline:'none', fontSize:14 }} />
                </div>
              </div>

              <div style={{ borderTop:'1px solid #EDEDED', margin:'8px 0' }} />

              <div>
                <label style={{ fontSize:13, fontWeight:700, color:'#555', marginBottom:6, display:'block' }}>Our Office Address</label>
                <textarea value={supportSettings.address} onChange={e=>setSupportSettings({...supportSettings, address:e.target.value})} rows={3} required
                  style={{ width:'100%', padding:'12px 16px', borderRadius:12, border:'1.5px solid #EDEDED', fontFamily:'Satoshi', outline:'none', fontSize:14 }} />
              </div>
              <div>
                <label style={{ fontSize:13, fontWeight:700, color:'#555', marginBottom:6, display:'block' }}>Google Maps Embed Link (src URL)</label>
                <input type="url" value={supportSettings.mapIframe} onChange={e=>setSupportSettings({...supportSettings, mapIframe:e.target.value})} required
                  placeholder="https://www.google.com/maps/embed?pb=..."
                  style={{ width:'100%', padding:'12px 16px', borderRadius:12, border:'1.5px solid #EDEDED', fontFamily:'Satoshi', outline:'none', fontSize:14 }} />
                <div style={{ fontSize:11, color:'#8A8A8A', marginTop:4 }}>Go to Google Maps &gt; Share &gt; Embed a map &gt; Copy only the 'src' URL inside the iframe.</div>
              </div>

              <button type="submit" disabled={savingSettings} className="btn-hover" style={{
                padding:'16px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:15, fontWeight:700, cursor:'pointer', marginTop:12
              }}>
                {savingSettings ? 'Saving...' : 'Save Settings'}
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}
