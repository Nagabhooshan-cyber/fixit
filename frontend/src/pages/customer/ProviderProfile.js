import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../services/api';

const SERVICE_ICONS = { plumber:'🔧', electrician:'⚡', carpenter:'🪚', cleaner:'🧹', other:'🛠️' };

export default function ProviderProfile() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const [provider, setProvider] = useState(null);
  const [reviews,  setReviews]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [imgError, setImgError] = useState(false);
  const [cart, setCart]         = useState({});

  const updateCartQty = (serviceType, subName, price, delta) => {
    setCart(prev => {
      const key = `${serviceType}-${subName}`;
      const existing = prev[key];
      const newQty = (existing?.qty || 0) + delta;
      if (newQty <= 0) {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      return {
        ...prev,
        [key]: { serviceType, name: subName, price, qty: newQty }
      };
    });
  };

  useEffect(() => {
    const load = async () => {
      try {
        const [pd, rv] = await Promise.all([
          api.get(`/providers/${id}`),
          api.get(`/reviews/provider/${id}`),
        ]);
        setProvider(pd.data.provider);
        setReviews(rv.data.reviews || []);
      } catch (e) {
        console.error(e);
      } finally { setLoading(false); }
    };
    load();
  }, [id]);

  if (loading) return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Satoshi' }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ fontSize:48, animation:'float 2s ease-in-out infinite', marginBottom:12 }}>🔧</div>
        <div style={{ color:'#8A8A8A', fontSize:15 }}>Loading profile...</div>
      </div>
    </div>
  );

  if (!provider) return (
    <div style={{ padding:40, textAlign:'center', fontFamily:'Satoshi' }}>
      <div style={{ fontSize:48, marginBottom:12 }}>😕</div>
      <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:800 }}>Provider not found</div>
      <button onClick={() => navigate(-1)} style={{ marginTop:16, padding:'12px 24px', borderRadius:100, background:'#FF4500', color:'#fff', border:'none', cursor:'pointer', fontWeight:600 }}>Go back</button>
    </div>
  );

  const { user } = provider;
  const avgRating = provider.rating || 0;

  const cartItems = Object.values(cart);
  const totalCartPrice = cartItems.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const totalCartCount = cartItems.reduce((sum, item) => sum + item.qty, 0);

  return (
    <div style={s.page} className="fade-in-page provider-profile-page">
      {/* Hero header */}
      <div style={s.hero} className="profile-hero">
        <div style={{ maxWidth: 600, margin: '0 auto', width: '100%' }}>
          <button onClick={() => navigate(-1)} style={s.back}>←</button>
          <div style={s.heroContent} className="profile-hero-content">
            <div style={s.avatar} className="profile-avatar">
              {user?.avatar && !imgError
                ? <img src={user.avatar} alt="" onError={() => setImgError(true)} style={{ width:'100%', height:'100%', borderRadius:'50%', objectFit:'cover' }} />
                : <span style={{ fontFamily:'Cabinet Grotesk', fontSize:40, fontWeight:900, color:'#fff' }}>{user?.name?.[0]}</span>}
            </div>
            <div style={{ flex:1 }} className="profile-info">
              <div style={{ fontFamily:'Cabinet Grotesk', fontSize:26, fontWeight:900, color:'#fff', letterSpacing:'-0.5px', textTransform:'capitalize' }}>{user?.name}</div>
              <div style={{ color:'rgba(255,255,255,0.85)', fontSize:14, marginTop:4, fontWeight:500, textTransform:'capitalize' }}>
                {provider.services?.filter(s => s.type).map(s => s.type).join(' · ')}
              </div>
              <div style={{ display:'flex', gap:10, marginTop:12, flexWrap:'wrap', alignItems:'center' }} className="profile-badges">
                {avgRating > 0 && (
                  <span style={{ background:'rgba(255,255,255,0.15)', backdropFilter:'blur(4px)', color:'#fff', padding:'4px 12px', borderRadius:100, fontSize:12, fontWeight:700, display:'inline-flex', alignItems:'center', gap:4 }}>
                    ⭐ {avgRating} ({provider.totalReviews} reviews)
                  </span>
                )}
                {provider.experience > 0 && (
                  <span style={{ background:'rgba(255,255,255,0.15)', backdropFilter:'blur(4px)', color:'#fff', padding:'4px 12px', borderRadius:100, fontSize:12, fontWeight:700, display:'inline-flex', alignItems:'center', gap:4 }}>
                    💼 {provider.experience} yrs exp
                  </span>
                )}
                <span style={{
                  background: provider.isAvailable ? 'rgba(0,200,83,0.2)' : 'rgba(255,23,68,0.2)',
                  color: provider.isAvailable ? '#B9F6CA' : '#FF8A80',
                  padding: '4px 12px',
                  borderRadius: 100,
                  fontSize: 12,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6
                }}>
                  <span style={{ width:6, height:6, borderRadius:'50%', background: provider.isAvailable ? '#00E676' : '#FF1744', display:'inline-block' }} />
                  {provider.isAvailable ? 'Available now' : 'Not available'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={s.body} className="profile-body">
        {/* Services + Pricing */}
        <div style={s.card} className="profile-card">
          <div style={s.cardTitle}>Services & Pricing</div>
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            {provider.services?.filter(sv => sv.type && sv.subServices && sv.subServices.length > 0).map(sv => (
              <div key={sv.type} style={{ borderBottom:'1px solid #f5f5f5', paddingBottom: 12 }} className="profile-service-section">
                <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom: 10 }}>
                  <div style={{ width:40, height:40, borderRadius:12, background:'#fff5f2', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20 }}>
                    {SERVICE_ICONS[sv.type] || '🛠️'}
                  </div>
                  <span style={{ fontWeight:800, fontSize:16, textTransform:'capitalize', fontFamily:'Cabinet Grotesk' }}>
                    {sv.type === 'other' && sv.customName ? sv.customName : sv.type}
                  </span>
                </div>
                {sv.subServices?.map((sub, i) => {
                  const cartKey = `${sv.type}-${sub.name}`;
                  const qty = cart[cartKey]?.qty || 0;
                  return (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingLeft: 50, marginBottom: 12 }} className="profile-subservice-row">
                      <div>
                        <div style={{ fontSize: 14, color: '#0D0D0D', fontWeight: 600 }}>{sub.name}</div>
                        <div style={{ fontSize: 13, color: '#FF4500', fontWeight: 700, marginTop: 2 }}>₹{sub.price}</div>
                      </div>
                      {qty > 0 ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#fff5f2', border: '1px solid #FF4500', borderRadius: 100, padding: '5px 12px' }}>
                          <button onClick={() => updateCartQty(sv.type, sub.name, sub.price, -1)} style={{ background: 'none', border: 'none', color: '#FF4500', fontSize: 16, fontWeight: 700, cursor: 'pointer', padding: '0 4px', outline: 'none' }}>-</button>
                          <span style={{ fontSize: 14, fontWeight: 700, color: '#FF4500', minWidth: 16, textAlign: 'center' }}>{qty}</span>
                          <button onClick={() => updateCartQty(sv.type, sub.name, sub.price, 1)} style={{ background: 'none', border: 'none', color: '#FF4500', fontSize: 16, fontWeight: 700, cursor: 'pointer', padding: '0 4px', outline: 'none' }}>+</button>
                        </div>
                      ) : (
                        <button onClick={() => updateCartQty(sv.type, sub.name, sub.price, 1)} style={{ background: '#fff', border: '1px solid #EDEDED', color: '#0D0D0D', borderRadius: 100, padding: '7px 18px', fontSize: 12, fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,0.04)', transition: 'all 0.2s' }} className="btn-hover">
                          Add +
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* About */}
        {provider.bio && (
          <div style={s.card}>
            <div style={s.cardTitle}>About</div>
            <p style={{ fontSize:15, color:'#555', lineHeight:1.7 }}>{provider.bio}</p>
          </div>
        )}

        {/* Location */}
        {provider.location?.address && (
          <div style={s.card}>
            <div style={s.cardTitle}>Service area</div>
            <div style={{ display:'flex', alignItems:'center', gap:10, color:'#555', fontSize:14 }}>
              <span style={{ fontSize:20 }}>📍</span>
              <span>{provider.location.address}</span>
            </div>
          </div>
        )}


        {/* Reviews */}
        {reviews.length > 0 && (
          <div style={s.card}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
              <div style={s.cardTitle}>Reviews ({reviews.length})</div>
              <div style={{ fontFamily:'Cabinet Grotesk', fontSize:24, fontWeight:900, color:'#FF4500' }}>
                {avgRating}⭐
              </div>
            </div>
            {reviews.map(r => (
              <div key={r._id} style={s.reviewCard}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:6 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                    <div style={{ width:32, height:32, borderRadius:'50%', background:'linear-gradient(135deg,#FF4500,#CC3700)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:14, fontWeight:700, color:'#fff' }}>
                      {r.customer?.name?.[0] || 'U'}
                    </div>
                    <div>
                      <div style={{ fontWeight:700, fontSize:14 }}>{r.customer?.name || 'Customer'}</div>
                      <div style={{ fontSize:11, color:'#aaa' }}>{new Date(r.createdAt).toLocaleDateString('en-IN')}</div>
                    </div>
                  </div>
                  <div style={{ display:'flex', gap:2 }}>
                    {[1,2,3,4,5].map(n => (
                      <span key={n} style={{ color: n<=r.rating?'#FF4500':'#ddd', fontSize:14 }}>★</span>
                    ))}
                  </div>
                </div>
                {r.comment && <p style={{ fontSize:14, color:'#555', lineHeight:1.6, margin:0 }}>{r.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sticky Book button */}
      {provider.isAvailable && (
        <div style={s.stickyBar}>
          <div>
            <div style={{ fontSize:12, color:'#8A8A8A' }}>
              {totalCartCount > 0 ? `${totalCartCount} Item${totalCartCount > 1 ? 's' : ''} Selected` : 'Starting from'}
            </div>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:22, fontWeight:900, color:'#FF4500' }}>
              ₹{totalCartCount > 0 ? totalCartPrice : Math.min(...(provider.services?.flatMap(s => s.subServices?.map(sub => sub.price) || []) || [0]))}
            </div>
          </div>
          <button 
            onClick={() => {
              if (totalCartCount > 0) {
                navigate(`/book/${provider._id}`, { state: { cartItems } });
              } else {
                alert('Please add at least one service to your cart.');
              }
            }} 
            className="btn-hover" 
            style={{ 
              ...s.bookBtn, 
              background: totalCartCount > 0 ? '#FF4500' : '#CCCCCC', 
              cursor: totalCartCount > 0 ? 'pointer' : 'not-allowed' 
            }}
          >
            {totalCartCount > 0 ? 'Book selected →' : 'Select services'}
          </button>
        </div>
      )}
    </div>
  );
}

const s = {
  page:       { fontFamily:"'Satoshi',sans-serif", background:'#FAFAF8', minHeight:'100vh', paddingBottom:100 },
  hero:       { background:'linear-gradient(145deg,#FF4500,#CC3700)', padding:'20px 20px 32px', position:'relative' },
  back:       { width:36, height:36, borderRadius:'50%', background:'rgba(255,255,255,0.2)', border:'none', color:'#fff', fontSize:18, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:20 },
  heroContent:{ display:'flex', gap:16, alignItems:'flex-start' },
  avatar:     { width:80, height:80, borderRadius:'50%', background:'rgba(255,255,255,0.2)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, overflow:'hidden', border:'3px solid rgba(255,255,255,0.3)' },
  availBadge: { display:'inline-flex', alignItems:'center', gap:6, padding:'6px 14px', borderRadius:100, fontSize:13, fontWeight:600, marginTop:16 },
  body:       { padding:'16px', maxWidth:600, margin:'0 auto', display:'flex', flexDirection:'column', gap:16 },
  card:       { background:'#fff', borderRadius:20, padding:'20px', border:'1px solid #EDEDED' },
  cardTitle:  { fontFamily:'Cabinet Grotesk', fontSize:17, fontWeight:900, marginBottom:14, color:'#0D0D0D' },
  serviceRow: { display:'flex', justifyContent:'space-between', alignItems:'center', padding:'12px 0', borderBottom:'1px solid #f5f5f5' },
  reviewCard: { padding:'14px 0', borderBottom:'1px solid #f5f5f5' },
  stickyBar:  { position:'fixed', bottom:0, left:0, right:0, background:'#fff', borderTop:'1px solid #EDEDED', padding:'16px 20px', display:'flex', alignItems:'center', justifyContent:'space-between', boxShadow:'0 -4px 24px rgba(0,0,0,0.08)' },
  bookBtn:    { padding:'14px 28px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:16, fontWeight:700, cursor:'pointer' },
};
