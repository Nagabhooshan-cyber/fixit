import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const STATUS = {
  pending:     { bg:'#FFF8E1', color:'#E65100', dot:'#FFB300', label:'Pending' },
  accepted:    { bg:'#E3F2FD', color:'#1565C0', dot:'#42A5F5', label:'Accepted' },
  in_progress: { bg:'#E8F5E9', color:'#2E7D32', dot:'#66BB6A', label:'In Progress' },
  completed:   { bg:'#E8F5E9', color:'#1B5E20', dot:'#00C853', label:'Completed' },
  rejected:    { bg:'#FFEBEE', color:'#C62828', dot:'#FF1744', label:'Rejected' },
  cancelled:   { bg:'#F5F5F5', color:'#757575', dot:'#BDBDBD', label:'Cancelled' },
};

const SERVICE_ICONS = { plumber:'🔧', electrician:'⚡', carpenter:'🪚', cleaner:'🧹', other:'🛠️' };

export default function MyBookings() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState('all');
  const [rescheduleBookingId, setRescheduleBookingId] = useState(null);
  const [newScheduleTime, setNewScheduleTime] = useState('');
  const [cancelBookingId, setCancelBookingId] = useState(null);
  const [cancelWarning, setCancelWarning] = useState({ penaltyAmount: 0, refundAmount: 0, paidAmount: 0, isLate: false });

  useEffect(() => {
    api.get('/bookings/my')
      .then(({ data }) => setBookings(data.bookings || []))
      .finally(() => setLoading(false));
  }, []);

  const initiateCancel = (b) => {
    const hoursUntilJob = b.scheduledAt ? (new Date(b.scheduledAt) - new Date()) / (1000 * 60 * 60) : 999;
    const paidAmount = b.paymentMode === 'token_deposit' ? (b.tokenPaidAmount || 0) : (b.finalPaidAmount || 0);
    const isLate = b.status === 'accepted' && hoursUntilJob < 24; // assume default 24h limit
    const penaltyAmount = isLate ? Math.round(b.amount * 0.5) : 0; // default 50% penalty
    const refundAmount = Math.max(0, paidAmount - penaltyAmount);

    setCancelBookingId(b._id);
    setCancelWarning({
      penaltyAmount,
      refundAmount,
      paidAmount,
      isLate,
      paymentMode: b.paymentMode,
      paymentStatus: b.paymentStatus
    });
  };

  const filtered = filter === 'all' ? bookings : bookings.filter(b => b.status === filter);
  const counts   = bookings.reduce((acc, b) => { acc[b.status] = (acc[b.status]||0)+1; return acc; }, {});

  return (
    <div style={s.page} className="fade-in-page">
      {/* Header */}
      <div style={s.header}>
        <button onClick={() => navigate('/home')} style={s.back}>←</button>
        <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:900 }}>My Bookings</div>
        <div style={{ width:36 }} />
      </div>

      {/* Stats row */}
      <div style={s.statsRow} className="bookings-stats-row">
        {[
          { label:'Total',     value:bookings.length,                 color:'#0D0D0D' },
          { label:'Active',    value:(counts.accepted||0)+(counts.in_progress||0), color:'#1565C0' },
          { label:'Completed', value:counts.completed||0,             color:'#2E7D32' },
          { label:'Pending',   value:counts.pending||0,               color:'#E65100' },
        ].map(stat => (
          <div key={stat.label} style={s.statCard}>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:22, fontWeight:900, color:stat.color }}>{stat.value}</div>
            <div style={{ fontSize:11, color:'#8A8A8A', fontWeight:600 }}>{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div style={s.tabsWrap} className="bookings-tabs-wrap">
        {['all','pending','accepted','in_progress','completed','cancelled'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            style={{ ...s.tab, ...(filter===f ? s.tabActive : {}) }}>
            {f === 'all' ? 'All' : STATUS[f]?.label}
            {f !== 'all' && counts[f] > 0 && (
              <span style={{ marginLeft:4, background: filter===f?'rgba(255,255,255,0.3)':'#f0f0f0', borderRadius:100, padding:'1px 6px', fontSize:11 }}>
                {counts[f]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Booking list */}
      <div style={s.body} className="bookings-body">
        {loading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} style={s.skeleton}>
              <div style={s.skelLeft} />
              <div style={{ flex:1, display:'flex', flexDirection:'column', gap:8 }}>
                <div style={{ ...s.skelLine, width:'50%' }} />
                <div style={{ ...s.skelLine, width:'70%' }} />
                <div style={{ ...s.skelLine, width:'40%' }} />
              </div>
            </div>
          ))
        ) : filtered.length === 0 ? (
          <div style={s.empty}>
            <div style={{ fontSize:64, marginBottom:16 }}>📋</div>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:22, fontWeight:900, marginBottom:8 }}>No bookings yet</div>
            <p style={{ color:'#8A8A8A', fontSize:14, marginBottom:24 }}>Book your first service and it'll appear here.</p>
            <button onClick={() => navigate('/home')} style={s.bookBtn}>Browse services →</button>
          </div>
        ) : (
          filtered.map((b, i) => {
            const st = STATUS[b.status] || STATUS.pending;
            const icon = SERVICE_ICONS[b.service] || '🛠️';
            const provider = b.provider?.user;
            return (
              <div key={b._id} className="card-hover slide-up bookings-card" style={{ ...s.card, animationDelay:`${i*0.07}s` }}>
                {/* Service icon */}
                <div style={{ ...s.cardIcon, background: st.bg }}>
                  <span style={{ fontSize:28 }}>{icon}</span>
                </div>

                <div style={{ flex:1 }}>
                  {/* Top row */}
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:6 }}>
                    <div>
                      <div style={{ fontFamily:'Cabinet Grotesk', fontWeight:900, fontSize:16, textTransform:'capitalize' }}>{b.service}</div>
                      <div style={{ fontSize:13, color:'#8A8A8A', marginTop:2 }}>with {provider?.name || 'Provider'}</div>
                    </div>
                    <div style={{ display:'flex', alignItems:'center', gap:5, background:st.bg, color:st.color, padding:'5px 10px', borderRadius:100, fontSize:12, fontWeight:700, flexShrink:0 }}>
                      <div style={{ width:6, height:6, borderRadius:'50%', background:st.dot }} />
                      {st.label}
                    </div>
                  </div>

                  {/* Details */}
                  <div style={{ display:'flex', gap:12, fontSize:13, color:'#8A8A8A', flexWrap:'wrap' }}>
                    <span>📅 {new Date(b.scheduledAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</span>
                    <span>🕐 {new Date(b.scheduledAt).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</span>
                    <span style={{ fontFamily:'Cabinet Grotesk', fontWeight:700, color:'#0D0D0D' }}>₹{b.finalPaidAmount || ((b.amount || 0) + (b.platformFee || 0))}</span>
                  </div>
                  <div style={{ fontSize:12, color:'#aaa', marginTop:4 }}>📍 {b.address?.substring(0,40)}...</div>

                  {/* Cart items list */}
                  {b.subServices && b.subServices.length > 0 && (
                    <div style={{ background: '#fcfcfc', border: '1px dashed #eee', borderRadius: 8, padding: '8px 12px', marginTop: 8, marginBottom: 8 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#FF4500', marginBottom: 4 }}>SELECTED SERVICES</div>
                      {b.subServices.map((sub, sIdx) => (
                        <div key={sIdx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#555' }}>
                          <span>{sub.name} x{sub.qty}</span>
                          <span>₹{sub.price * sub.qty}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Payment badge */}
                  <div style={{ display:'flex', gap:8, marginTop:8, flexWrap:'wrap' }}>
                    <span style={{ fontSize:11, background:'#f5f5f5', color:'#666', padding:'3px 8px', borderRadius:100, fontWeight:600 }}>
                      {b.paymentMode === 'upfront' ? '💳 Pay upfront' : b.paymentMode === 'token_deposit' ? '🔒 Token Deposit' : '💵 Pay after'}
                    </span>
                    {b.paymentStatus === 'refunded' ? (
                      <span style={{ fontSize:11, background:'#F3E5F5', color:'#7B1FA2', padding:'3px 8px', borderRadius:100, fontWeight:600 }}>
                        ↩️ Refunded: ₹{b.refundAmount || 0} {b.cancellationPenalty > 0 ? `(Penalty: ₹${b.cancellationPenalty})` : '(100% Refund)'}
                      </span>
                    ) : (
                      <span style={{ fontSize:11, background: b.paymentStatus==='paid'?'#E8F5E9':'#fff8e1', color:b.paymentStatus==='paid'?'#2E7D32':'#E65100', padding:'3px 8px', borderRadius:100, fontWeight:600 }}>
                        {b.paymentStatus === 'paid' ? '✅ Paid' : b.paymentMode === 'token_deposit' ? `⏳ Token Paid (Bal: ₹${b.balanceDue})` : '⏳ Payment pending'}
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div style={{ display:'flex', gap:8, marginTop:10 }}>
                    {b.status === 'accepted' && (
                      <button onClick={() => navigate(`/chat/${b._id}`)} style={s.actionBtn}>💬 Chat</button>
                    )}
                    {b.status === 'completed' && (
                      <button onClick={() => navigate(`/review/${b._id}`)} style={s.actionBtn}>⭐ Review</button>
                    )}
                    {['pending', 'accepted'].includes(b.status) && (
                      <button onClick={() => {
                        setRescheduleBookingId(b._id);
                        setNewScheduleTime(b.scheduledAt ? new Date(b.scheduledAt).toISOString().slice(0,16) : '');
                      }} style={{ ...s.actionBtn, borderColor:'#0D0D0D', background:'#fff', color:'#0D0D0D' }}>📅 Reschedule</button>
                    )}
                    {['pending', 'accepted'].includes(b.status) && (
                      <button onClick={() => initiateCancel(b)} style={{ ...s.actionBtn, borderColor:'#EDEDED', color:'#8A8A8A' }}>Cancel</button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      {/* Reschedule Modal */}
      {rescheduleBookingId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: '#fff', borderRadius: 20, padding: 24, maxWidth: 400, width: '100%', boxShadow: '0 4px 24px rgba(0,0,0,0.15)' }}>
            <div style={{ fontFamily: 'Cabinet Grotesk', fontSize: 18, fontWeight: 900, marginBottom: 14 }}>Reschedule Booking</div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#8A8A8A', marginBottom: 6, display: 'block' }}>Choose Date & Time</label>
            <input 
              type="datetime-local" 
              value={newScheduleTime} 
              onChange={e => setNewScheduleTime(e.target.value)} 
              min={new Date().toISOString().slice(0, 16)} 
              style={{ width: '100%', padding: 12, borderRadius: 12, border: '1.5px solid #EDEDED', boxSizing: 'border-box', outline: 'none', marginBottom: 20 }}
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button 
                onClick={() => setRescheduleBookingId(null)} 
                style={{ flex: 1, padding: 12, borderRadius: 100, border: '1.5px solid #EDEDED', background: '#fff', cursor: 'pointer', fontWeight: 600 }}
              >
                Cancel
              </button>
              <button 
                onClick={async () => {
                  if (!newScheduleTime) return alert('Please select a date and time');
                  try {
                    await api.put(`/bookings/${rescheduleBookingId}/reschedule`, { newScheduledAt: newScheduleTime });
                    setBookings(prev => prev.map(x => x._id === rescheduleBookingId ? { ...x, scheduledAt: newScheduleTime } : x));
                    setRescheduleBookingId(null);
                    setNewScheduleTime('');
                    alert('Booking rescheduled successfully!');
                  } catch (e) {
                    alert(e.response?.data?.message || 'Failed to reschedule booking');
                  }
                }} 
                style={{ flex: 1, padding: 12, borderRadius: 100, border: 'none', background: '#FF4500', color: '#fff', cursor: 'pointer', fontWeight: 700 }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Cancellation & Refund Modal */}
      {cancelBookingId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: '#fff', borderRadius: 20, padding: 24, maxWidth: 450, width: '100%', boxShadow: '0 4px 24px rgba(0,0,0,0.15)', fontFamily: 'Satoshi' }}>
            <div style={{ fontSize: 40, marginBottom: 12, textAlign: 'center' }}>↩️</div>
            <div style={{ fontFamily: 'Cabinet Grotesk', fontSize: 20, fontWeight: 900, marginBottom: 14, textAlign: 'center' }}>Cancel Service Booking</div>
            
            <div style={{ background: '#F9F9F7', borderRadius: 12, padding: 16, marginBottom: 20, fontSize: 13, color: '#555', lineHeight: 1.5 }}>
              <div style={{ fontWeight: 700, color: '#FF4500', marginBottom: 8, fontSize: 11, letterSpacing: '0.5px' }}>ESTIMATED REFUND SUMMARY</div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #EDEDED' }}>
                <span>Amount Paid</span>
                <span style={{ fontWeight: 700 }}>₹{cancelWarning.paidAmount}</span>
              </div>
              
              {cancelWarning.isLate ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', color: '#C62828', borderBottom: '1px solid #EDEDED' }}>
                    <span>Late Cancel Penalty (50%)</span>
                    <span style={{ fontWeight: 700 }}>-₹{cancelWarning.penaltyAmount}</span>
                  </div>
                  <div style={{ fontSize: 11, color: '#C62828', marginTop: 6, fontStyle: 'italic' }}>
                    ⚠️ Warning: Cancelling within 24 hours of scheduled time incurs a 50% penalty on the base amount under our cancellation policy.
                  </div>
                </>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', color: '#2E7D32', borderBottom: '1px solid #EDEDED' }}>
                  <span>Cancellation Fee</span>
                  <span style={{ fontWeight: 700 }}>₹0 (Free Window)</span>
                </div>
              )}
              
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 0 0', fontWeight: 900, fontSize: 15, color: '#0D0D0D' }}>
                <span>Refund to original method</span>
                <span style={{ color: '#FF4500' }}>₹{cancelWarning.refundAmount}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button 
                onClick={() => setCancelBookingId(null)} 
                style={{ flex: 1, padding: 12, borderRadius: 100, border: '1.5px solid #EDEDED', background: '#fff', cursor: 'pointer', fontWeight: 600 }}
              >
                Go Back
              </button>
              <button 
                onClick={async () => {
                  try {
                    const { data } = await api.put(`/bookings/${cancelBookingId}/cancel`);
                    setBookings(prev => prev.map(x => x._id === cancelBookingId ? data.booking : x));
                    setCancelBookingId(null);
                    alert('Booking cancelled and refund initiated successfully!');
                  } catch (e) {
                    alert(e.response?.data?.message || 'Failed to cancel booking');
                  }
                }} 
                style={{ flex: 1, padding: 12, borderRadius: 100, border: 'none', background: '#C62828', color: '#fff', cursor: 'pointer', fontWeight: 700 }}
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

const s = {
  page:      { fontFamily:"'Satoshi',sans-serif", background:'#FAFAF8', minHeight:'100vh', paddingBottom:40 },
  header:    { display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', background:'#fff', borderBottom:'1px solid #EDEDED', position:'sticky', top:0, zIndex:10 },
  back:      { width:36, height:36, borderRadius:'50%', border:'1.5px solid #EDEDED', background:'#fff', fontSize:16, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' },
  statsRow:  { display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:1, background:'#EDEDED', borderBottom:'1px solid #EDEDED' },
  statCard:  { background:'#fff', padding:'14px 12px', textAlign:'center' },
  tabsWrap:  { display:'flex', gap:0, overflowX:'auto', background:'#fff', borderBottom:'1px solid #EDEDED' },
  tab:       { padding:'12px 16px', border:'none', background:'transparent', fontSize:13, fontWeight:600, cursor:'pointer', whiteSpace:'nowrap', color:'#8A8A8A', borderBottom:'2px solid transparent', transition:'all 0.2s', fontFamily:'Satoshi' },
  tabActive: { color:'#FF4500', borderBottom:'2px solid #FF4500', background:'#fff5f2' },
  body:      { padding:'16px', display:'flex', flexDirection:'column', gap:12 },
  card:      { display:'flex', gap:14, background:'#fff', borderRadius:20, padding:'16px', border:'1px solid #EDEDED', cursor:'pointer' },
  cardIcon:  { width:60, height:60, borderRadius:16, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 },
  actionBtn: { padding:'7px 14px', borderRadius:100, border:'1.5px solid #FF4500', background:'#fff5f2', color:'#FF4500', fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'Satoshi' },
  skeleton:  { display:'flex', gap:14, background:'#fff', borderRadius:20, padding:'16px', border:'1px solid #EDEDED' },
  skelLeft:  { width:60, height:60, borderRadius:16, background:'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)', backgroundSize:'200% 100%', animation:'shimmer 1.5s infinite', flexShrink:0 },
  skelLine:  { height:12, borderRadius:6, background:'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)', backgroundSize:'200% 100%', animation:'shimmer 1.5s infinite' },
  empty:     { textAlign:'center', padding:'80px 24px' },
  bookBtn:   { padding:'14px 32px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:15, fontWeight:700, cursor:'pointer' },
};
