import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';

const SERVICE_ICONS = { plumber:'🔧', electrician:'⚡', carpenter:'🪚', cleaner:'🧹', other:'🛠️' };
const STATUS = {
  pending:     { bg:'#FFF8E1', color:'#E65100', dot:'#FFB300', label:'Pending' },
  accepted:    { bg:'#E3F2FD', color:'#1565C0', dot:'#42A5F5', label:'Accepted' },
  in_progress: { bg:'#E8F5E9', color:'#2E7D32', dot:'#66BB6A', label:'In Progress' },
  completed:   { bg:'#E8F5E9', color:'#1B5E20', dot:'#00C853', label:'Completed' },
  rejected:    { bg:'#FFEBEE', color:'#C62828', dot:'#FF1744', label:'Rejected' },
  cancelled:   { bg:'#F5F5F5', color:'#757575', dot:'#BDBDBD', label:'Cancelled' },
};

export default function ProviderDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [profile,   setProfile]   = useState(null);
  const [bookings,  setBookings]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [toggling,  setToggling]  = useState(false);
  const [tab,       setTab]       = useState('pending');
  
  // OTP Modal State
  const [otpModal, setOtpModal] = useState({ isOpen: false, type: '', bookingId: null });
  const [otpInput, setOtpInput] = useState(['','','','']);

  useEffect(() => {
    Promise.all([api.get('/providers/me'), api.get('/bookings/provider')])
      .then(([p, b]) => { setProfile(p.data.provider); setBookings(b.data.bookings || []); })
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  const updateStatus = async (bookingId, status, otp = null) => {
    try {
      await api.put(`/bookings/${bookingId}/status`, { status, otp });
      setBookings(prev => prev.map(b => b._id === bookingId ? { ...b, status } : b));
      toast.success(`Booking ${status}`);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleClockIn = (bookingId) => {
    setOtpModal({ isOpen: true, type: 'start', bookingId });
    setOtpInput(['','','','']);
  };

  const requestEndOtp = async (bookingId) => {
    try {
      await api.post(`/bookings/${bookingId}/request-end-otp`);
      toast.success('Completion OTP sent to the customer');
      setBookings(prev => prev.map(b => b._id === bookingId ? { ...b, endOtpRequested: true } : b));
    } catch (err) { toast.error('Failed to request OTP'); }
  };

  const handleCompleteJob = (bookingId) => {
    setOtpModal({ isOpen: true, type: 'end', bookingId });
    setOtpInput(['','','','']);
  };

  const submitOtp = () => {
    const otp = otpInput.join('');
    if (otp.length !== 4) return toast.error('Please enter a 4-digit OTP');
    const { type, bookingId } = otpModal;
    const status = type === 'start' ? 'in_progress' : 'completed';
    updateStatus(bookingId, status, otp);
    setOtpModal({ isOpen: false, type: '', bookingId: null });
  };

  const toggleAvail = async () => {
    setToggling(true);
    try {
      const { data } = await api.put('/providers/profile', { ...profile, isAvailable: !profile.isAvailable });
      setProfile(data.provider);
      toast.success(data.provider.isAvailable ? '🟢 You are now online' : '🔴 You are now offline');
    } catch { toast.error('Failed'); }
    finally { setToggling(false); }
  };

  const downloadStatement = async () => {
    try {
      const res = await api.get('/providers/settlement-preview', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `settlement_preview_${profile?._id}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to download statement');
    }
  };

  const byTab = bookings.filter(b => tab === 'all' ? true : b.status === tab);
  const awaitingPayout = (profile?.upfrontEarnings || 0) - (profile?.penaltyDeductions || 0);
  const completed = profile?.completedJobs ?? bookings.filter(b => b.status === 'completed').length;
  const pending   = bookings.filter(b => b.status === 'pending').length;

  if (loading) return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Satoshi' }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ fontSize:48, animation:'float 2s ease-in-out infinite', marginBottom:12 }}>🔧</div>
        <div style={{ color:'#8A8A8A' }}>Loading dashboard...</div>
      </div>
    </div>
  );

  return (
    <div style={s.page}>
      {/* Header */}
      <div style={s.header}>
        <div>
          <div style={s.logo}>Fix<span style={{color:'#FF4500'}}>It</span> Pro</div>
          <div style={{ fontSize:12, color:'#8A8A8A', marginTop:2 }}>Provider Dashboard</div>
        </div>
        <div style={{ display:'flex', gap:10, alignItems:'center' }}>
          <button onClick={() => navigate('/provider/profile')} style={s.navBtn}>Profile</button>
          <button onClick={() => navigate('/provider/earnings')} style={s.navBtn}>Earnings</button>
          <button onClick={logout} style={{ ...s.navBtn, color:'#FF4500', borderColor:'#FF4500' }}>Logout</button>
        </div>
      </div>

      <div style={s.body}>
        {/* Welcome + toggle */}
        <div style={s.welcomeCard}>
          <div className="blob-anim" style={{ position:'absolute', width:300, height:300, background:'radial-gradient(circle,rgba(255,255,255,0.1) 0%,transparent 70%)', top:'-50%', right:'-10%', pointerEvents:'none' }} />
          <div style={{ position:'relative', zIndex:1 }}>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:24, fontWeight:900, color:'#fff', letterSpacing:'-0.5px' }}>
              Hello, {user?.name?.split(' ')[0]} 👋
            </div>
            {!profile?.isVerified && (
              <div style={{ marginTop:10, background:'rgba(255,179,0,0.2)', border:'1px solid rgba(255,179,0,0.4)', borderRadius:12, padding:'10px 14px', fontSize:13, color:'#FFE082', fontWeight:500 }}>
                ⚠️ Your account is pending admin verification. Upload your ID proof to get verified and appear in search results.
              </div>
            )}
            {profile?.isVerified && (
              <div style={{ marginTop:6, fontSize:13, color:'rgba(255,255,255,0.7)' }}>
                ✅ Verified · {pending > 0 ? `${pending} new request${pending>1?'s':''}` : 'No pending requests'}
              </div>
            )}
          </div>
          {/* Availability toggle */}
          <div style={{ position:'relative', zIndex:1, display:'flex', alignItems:'center', gap:10, marginTop:20 }}>
            <span style={{ fontSize:13, color:'rgba(255,255,255,0.8)', fontWeight:600 }}>
              {profile?.isAvailable ? '🟢 Online' : '🔴 Offline'}
            </span>
            <div onClick={!toggling ? toggleAvail : undefined} style={{
              width:48, height:26, borderRadius:13, background: profile?.isAvailable?'rgba(255,255,255,0.9)':'rgba(255,255,255,0.3)',
              position:'relative', cursor:'pointer', transition:'all 0.3s',
            }}>
              <div style={{
                position:'absolute', top:3, width:20, height:20, borderRadius:'50%',
                background: profile?.isAvailable?'#FF4500':'rgba(255,255,255,0.5)',
                transform: profile?.isAvailable?'translateX(25px)':'translateX(3px)',
                transition:'all 0.3s', boxShadow:'0 1px 4px rgba(0,0,0,0.2)',
              }} />
            </div>
          </div>
        </div>

        {/* Stats grid */}
        <div style={s.statsGrid}>
          {[
            { icon:'📋', label:'Total bookings', value:bookings.length, color:'#1565C0', bg:'#E3F2FD' },
            { icon:'✅', label:'Completed',       value:completed,       color:'#2E7D32', bg:'#E8F5E9' },
            { icon:'💰', label:'Awaiting payout', value:`₹${awaitingPayout.toLocaleString('en-IN')}`, color:'#4A148C', bg:'#F3E5F5' },
            { icon:'⭐', label:'Rating',          value:profile?.rating||'New', color:'#E65100', bg:'#FBE9E7' },
          ].map(st => (
            <div key={st.label} className="card-hover" style={{ ...s.statCard, background:st.bg }}>
              <div style={{ fontSize:24, marginBottom:6 }}>{st.icon}</div>
              <div style={{ fontFamily:'Cabinet Grotesk', fontSize:24, fontWeight:900, color:st.color }}>{st.value}</div>
              <div style={{ fontSize:12, color:'#8A8A8A', marginTop:2 }}>{st.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10 }}>
          {[
            ['Upfront Earnings', `₹${awaitingPayout.toLocaleString('en-IN')}`, 'Awaiting admin payout'],
            ['Direct Earnings', `₹${(profile?.directEarnings || 0).toLocaleString('en-IN')}`, 'Collected directly'],
            ['Other Fees Owed', `₹${(profile?.platformFeesOwed || 0).toLocaleString('en-IN')}`, 'Will be deducted at settlement'],
          ].map(([label, value, note]) => (
            <div key={label} style={{ background:'#fff', border:'1px solid #EDEDED', borderRadius:16, padding:14 }}>
              <div style={{ fontSize:11, color:'#8A8A8A', fontWeight:700 }}>{label}</div>
              <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:900, marginTop:4 }}>{value}</div>
              <div style={{ fontSize:10, color:'#777', marginTop:2 }}>{note}</div>
            </div>
          ))}
        </div>

        <button onClick={downloadStatement} style={{ padding:'12px 16px', borderRadius:14, border:'none', background:'#0D0D0D', color:'#fff', fontWeight:800, cursor:'pointer' }}>
          Download Payment Flow PDF
        </button>

        {/* Upload ID reminder */}
        {profile && !profile.isVerified && profile.documents?.length === 0 && (
          <div style={s.warningCard} onClick={() => navigate('/provider/profile')}>
            <span style={{ fontSize:24 }}>🪪</span>
            <div>
              <div style={{ fontFamily:'Cabinet Grotesk', fontWeight:800, fontSize:15 }}>Upload ID proof</div>
              <div style={{ fontSize:13, color:'#555', marginTop:2 }}>Admin needs to verify you before you appear in search</div>
            </div>
            <span style={{ color:'#FF4500', fontWeight:700 }}>Upload →</span>
          </div>
        )}

        {/* Booking tabs */}
        <div style={s.tabsWrap}>
          {['pending','accepted','in_progress','completed','all'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              style={{ ...s.tab, ...(tab===t?s.tabActive:{}) }}>
              {t === 'all' ? 'All' : STATUS[t]?.label}
              {t !== 'all' && bookings.filter(b=>b.status===t).length > 0 && (
                <span style={{ marginLeft:4, background:tab===t?'rgba(255,255,255,0.3)':'#f0f0f0', padding:'1px 6px', borderRadius:100, fontSize:11 }}>
                  {bookings.filter(b=>b.status===t).length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Bookings list */}
        {byTab.length === 0 ? (
          <div style={s.empty}>
            <div style={{ fontSize:48, marginBottom:12 }}>📭</div>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:18, fontWeight:800 }}>No {tab} bookings</div>
          </div>
        ) : (
          byTab.map((b, i) => {
            const st = STATUS[b.status] || STATUS.pending;
            return (
              <div key={b._id} className="card-hover slide-up" style={{ ...s.bookingCard, animationDelay:`${i*0.06}s` }}>
                <div style={{ display:'flex', gap:12, alignItems:'flex-start' }}>
                  <div style={{ width:44, height:44, borderRadius:12, background:st.bg, display:'flex', alignItems:'center', justifyContent:'center', fontSize:22, flexShrink:0 }}>
                    {SERVICE_ICONS[b.service] || '🛠️'}
                  </div>
                  <div style={{ flex:1 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
                      <div>
                        <div style={{ fontFamily:'Cabinet Grotesk', fontWeight:900, fontSize:16, textTransform:'capitalize' }}>{b.subService || b.service}</div>
                        <div style={{ fontSize:13, color:'#8A8A8A', marginTop:2 }}>{b.customer?.name}</div>
                      </div>
                      <div style={{ display:'flex', alignItems:'center', gap:5, background:st.bg, color:st.color, padding:'4px 10px', borderRadius:100, fontSize:12, fontWeight:700, flexShrink:0 }}>
                        <div style={{ width:6, height:6, borderRadius:'50%', background:st.dot }} />
                        {st.label}
                      </div>
                    </div>
                    <div style={{ display:'flex', gap:12, marginTop:8, fontSize:13, color:'#555', flexWrap:'wrap' }}>
                      <span>📅 {new Date(b.scheduledAt).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}</span>
                      <span>🕐 {new Date(b.scheduledAt).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</span>
                      <span style={{ fontFamily:'Cabinet Grotesk', fontWeight:700, color:'#0D0D0D' }}>Earnings: ₹{b.amount}</span>
                    </div>
                    <div style={{ fontSize:12, color:'#aaa', marginTop:4 }}>📍 {b.address?.substring(0,45)}...</div>
                    {b.description && <div style={{ fontSize:12, color:'#666', marginTop:4, fontStyle:'italic' }}>"{b.description?.substring(0,60)}..."</div>}

                    {/* Actions */}
                    <div style={{ display:'flex', gap:8, marginTop:12, flexWrap:'wrap' }}>
                      {b.status === 'pending' && (
                        <>
                          <button onClick={() => updateStatus(b._id,'accepted')} style={s.acceptBtn}>✅ Accept</button>
                          <button onClick={() => updateStatus(b._id,'rejected')} style={s.rejectBtn}>❌ Reject</button>
                        </>
                      )}
                      {b.status === 'accepted' && (
                        <>
                          <button onClick={() => handleClockIn(b._id)} style={s.acceptBtn}>⏱️ Clock In & Start Job</button>
                          <a href={`https://www.google.com/maps/dir/?api=1&destination=${b.location?.coordinates?.[1]},${b.location?.coordinates?.[0]}`} target="_blank" rel="noreferrer" style={{ ...s.chatBtn, textDecoration:'none', display:'inline-flex', alignItems:'center' }}>
                            🗺️ Get Directions
                          </a>
                          <button onClick={() => navigate(`/chat/${b._id}`)} style={s.chatBtn}>💬 Chat</button>
                        </>
                      )}
                      {b.status === 'in_progress' && (
                        <>
                          {!b.endOtpRequested ? (
                            <button onClick={() => requestEndOtp(b._id)} style={{ ...s.acceptBtn, background:'#2E7D32' }}>🏁 Request Completion OTP</button>
                          ) : (
                            <button onClick={() => handleCompleteJob(b._id)} style={{ ...s.acceptBtn, background:'#1B5E20' }}>✅ Enter Completion OTP</button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* OTP Modal */}
      {otpModal.isOpen && (
        <div style={{ position:'fixed', top:0, left:0, right:0, bottom:0, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(4px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:999, padding:20 }}>
          <div style={{ background:'#fff', borderRadius:24, padding:32, maxWidth:400, width:'100%', textAlign:'center', boxShadow:'0 24px 48px rgba(0,0,0,0.2)' }}>
            <div style={{ fontSize:48, marginBottom:16 }}>{otpModal.type === 'start' ? '🚀' : '🏁'}</div>
            <h3 style={{ fontFamily:'Cabinet Grotesk', fontSize:24, fontWeight:900, margin:'0 0 8px' }}>
              {otpModal.type === 'start' ? 'Start Job OTP' : 'Complete Job OTP'}
            </h3>
            <p style={{ color:'#555', fontSize:14, marginBottom:24, lineHeight:1.6 }}>
              Please ask the customer for their 4-digit {otpModal.type === 'start' ? 'start' : 'completion'} OTP to verify this action.
            </p>
            
            <div style={{ display:'flex', gap:12, justifyContent:'center', marginBottom:32 }}>
              {[0, 1, 2, 3].map(idx => (
                <input
                  key={idx}
                  id={`otp-${idx}`}
                  type="text"
                  maxLength={1}
                  value={otpInput[idx]}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, '');
                    const newOtp = [...otpInput];
                    newOtp[idx] = val;
                    setOtpInput(newOtp);
                    if (val && idx < 3) document.getElementById(`otp-${idx+1}`).focus();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' && !otpInput[idx] && idx > 0) {
                      document.getElementById(`otp-${idx-1}`).focus();
                    }
                  }}
                  style={{ width:56, height:64, fontSize:28, fontWeight:800, textAlign:'center', border:'2px solid #EEE', borderRadius:16, outline:'none', background:'#FAFAF8', transition:'border 0.2s', fontFamily:'Cabinet Grotesk' }}
                  onFocus={(e) => e.target.style.borderColor = '#FF4500'}
                  onBlur={(e) => e.target.style.borderColor = '#EEE'}
                />
              ))}
            </div>

            <div style={{ display:'flex', gap:12 }}>
              <button onClick={() => setOtpModal({ isOpen: false, type: '', bookingId: null })} style={{ flex:1, padding:'14px', borderRadius:100, border:'none', background:'#F5F5F5', color:'#555', fontSize:15, fontWeight:700, cursor:'pointer' }}>
                Cancel
              </button>
              <button onClick={submitOtp} style={{ flex:1, padding:'14px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:15, fontWeight:700, cursor:'pointer' }}>
                Verify & Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page:        { fontFamily:"'Satoshi',sans-serif", background:'#FAFAF8', minHeight:'100vh', paddingBottom:40 },
  header:      { display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', background:'#fff', borderBottom:'1px solid #EDEDED', position:'sticky', top:0, zIndex:10 },
  logo:        { fontFamily:'Cabinet Grotesk', fontSize:22, fontWeight:900 },
  navBtn:      { padding:'7px 14px', borderRadius:100, border:'1px solid #EDEDED', background:'#fff', fontSize:12, fontWeight:600, cursor:'pointer' },
  body:        { padding:'16px', maxWidth:640, margin:'0 auto', display:'flex', flexDirection:'column', gap:16 },
  welcomeCard: { background:'linear-gradient(135deg,#FF4500,#CC3700)', borderRadius:20, padding:'24px', position:'relative', overflow:'hidden' },
  statsGrid:   { display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:12 },
  statCard:    { borderRadius:20, padding:'20px', textAlign:'center' },
  warningCard: { display:'flex', alignItems:'center', gap:12, background:'#fff', borderRadius:16, padding:'16px', border:'2px dashed #FF4500', cursor:'pointer' },
  tabsWrap:    { display:'flex', gap:0, overflowX:'auto', background:'#fff', borderRadius:16, border:'1px solid #EDEDED', overflow:'hidden' },
  tab:         { padding:'12px 14px', border:'none', background:'transparent', fontSize:12, fontWeight:600, cursor:'pointer', whiteSpace:'nowrap', color:'#8A8A8A', borderBottom:'2px solid transparent', fontFamily:'Satoshi', transition:'all 0.2s' },
  tabActive:   { color:'#FF4500', borderBottom:'2px solid #FF4500', background:'#fff5f2' },
  bookingCard: { background:'#fff', borderRadius:20, padding:'16px', border:'1px solid #EDEDED' },
  acceptBtn:   { padding:'9px 18px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:13, fontWeight:700, cursor:'pointer' },
  rejectBtn:   { padding:'9px 18px', borderRadius:100, border:'1.5px solid #EDEDED', background:'#fff', color:'#8A8A8A', fontSize:13, cursor:'pointer' },
  chatBtn:     { padding:'9px 18px', borderRadius:100, border:'1.5px solid #FF4500', background:'#fff5f2', color:'#FF4500', fontSize:13, fontWeight:600, cursor:'pointer' },
  empty:       { textAlign:'center', padding:'48px 0', color:'#8A8A8A' },
};
