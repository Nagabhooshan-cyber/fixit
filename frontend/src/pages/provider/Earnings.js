import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

export default function Earnings() {
  const navigate  = useNavigate();
  const [profile,  setProfile]  = useState(null);
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    Promise.all([api.get('/providers/me'), api.get('/bookings/provider')])
      .then(([p, b]) => {
        setProfile(p.data.provider);
        setBookings((b.data.bookings||[]).filter(x => x.status==='completed'));
      });
  }, []);

  const total = profile?.totalEarnings || bookings.reduce((sum, b) => sum + (b.amount || 0), 0);
  const thisMonth = profile?.thisMonthEarnings ?? bookings
    .filter(b => new Date(b.completedAt||b.updatedAt).getMonth() === new Date().getMonth())
    .reduce((sum, b) => sum + b.amount, 0);
  const avg = profile?.averageEarning || (bookings.length > 0 ? Math.round(total / bookings.length) : 0);

  return (
    <div style={s.page}>
      <div style={s.header}>
        <button onClick={() => navigate('/provider/dashboard')} style={s.back}>← Dashboard</button>
        <div style={{ fontFamily:'Cabinet Grotesk', fontSize:18, fontWeight:900 }}>Earnings</div>
        <div style={{ width:60 }} />
      </div>

      <div style={s.body}>
        {/* Hero total */}
        <div style={s.heroCard}>
          <div className="blob-anim" style={{ position:'absolute', width:300, height:300, background:'radial-gradient(circle,rgba(255,255,255,0.1) 0%,transparent 70%)', top:'-30%', right:'-10%', pointerEvents:'none' }} />
          <div style={{ position:'relative', zIndex:1 }}>
            <div style={{ color:'rgba(255,255,255,0.7)', fontSize:13, fontWeight:600, marginBottom:4 }}>Total earned</div>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:48, fontWeight:900, color:'#fff', letterSpacing:'-2px' }}>
              ₹{total.toLocaleString('en-IN')}
            </div>
            <div style={{ color:'rgba(255,255,255,0.6)', fontSize:13, marginTop:8 }}>
              {bookings.length} completed jobs · ⭐ {profile?.rating || 'New'} rating
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div style={s.statsRow}>
          {[
            { icon:'📅', label:'This month', value:`₹${thisMonth.toLocaleString('en-IN')}`, color:'#1565C0', bg:'#E3F2FD' },
            { icon:'📊', label:'Avg per job',  value:`₹${avg}`,                              color:'#4A148C', bg:'#F3E5F5' },
            { icon:'✅', label:'Completed',    value:bookings.length,                         color:'#1B5E20', bg:'#E8F5E9' },
          ].map(st => (
            <div key={st.label} className="card-hover" style={{ ...s.statCard, background:st.bg }}>
              <div style={{ fontSize:22, marginBottom:6 }}>{st.icon}</div>
              <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:900, color:st.color }}>{st.value}</div>
              <div style={{ fontSize:11, color:'#8A8A8A', marginTop:2 }}>{st.label}</div>
            </div>
          ))}
        </div>

        {/* Transaction history */}
        <div style={s.card}>
          <div style={{ fontFamily:'Cabinet Grotesk', fontSize:17, fontWeight:900, marginBottom:16 }}>Transaction history</div>
          {bookings.length === 0 ? (
            <div style={{ textAlign:'center', padding:'32px 0', color:'#8A8A8A' }}>
              <div style={{ fontSize:40, marginBottom:8 }}>💸</div>
              No completed jobs yet
            </div>
          ) : (
            bookings.map((b, i) => (
              <div key={b._id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'14px 0', borderBottom: i<bookings.length-1?'1px solid #f5f5f5':'none' }}>
                <div>
                  <div style={{ fontWeight:600, fontSize:14, textTransform:'capitalize' }}>{b.service}</div>
                  <div style={{ fontSize:12, color:'#8A8A8A', marginTop:2 }}>
                    {b.customer?.name} · {new Date(b.completedAt||b.updatedAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}
                  </div>
                </div>
                <div style={{ fontFamily:'Cabinet Grotesk', fontSize:18, fontWeight:900, color:'#2E7D32' }}>+₹{b.amount}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

const s = {
  page:     { fontFamily:"'Satoshi',sans-serif", background:'#FAFAF8', minHeight:'100vh', paddingBottom:40 },
  header:   { display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', background:'#fff', borderBottom:'1px solid #EDEDED', position:'sticky', top:0, zIndex:10 },
  back:     { background:'none', border:'none', fontSize:14, cursor:'pointer', color:'#0D0D0D', fontFamily:'Satoshi', fontWeight:600 },
  body:     { padding:'16px', maxWidth:560, margin:'0 auto', display:'flex', flexDirection:'column', gap:16 },
  heroCard: { background:'linear-gradient(135deg,#FF4500,#CC3700)', borderRadius:24, padding:'32px 24px', position:'relative', overflow:'hidden' },
  statsRow: { display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10 },
  statCard: { borderRadius:16, padding:'16px', textAlign:'center' },
  card:     { background:'#fff', borderRadius:20, padding:'20px', border:'1px solid #EDEDED' },
};
