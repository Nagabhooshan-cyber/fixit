import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getCurrentLocation, reverseGeocode } from '../../services/map.service';
import api from '../../services/api';
import LocationPicker from '../../components/common/LocationPicker';

const SERVICES = [
  { value:'plumber',     label:'Plumber',     icon:'🔧', bg:'linear-gradient(135deg,#E3F2FD,#BBDEFB)', accent:'#1565C0' },
  { value:'electrician', label:'Electrician', icon:'⚡', bg:'linear-gradient(135deg,#FFFDE7,#FFF9C4)', accent:'#F57F17' },
  { value:'carpenter',   label:'Carpenter',   icon:'🪚', bg:'linear-gradient(135deg,#EFEBE9,#D7CCC8)', accent:'#4E342E' },
  { value:'cleaner',     label:'Cleaner',     icon:'🧹', bg:'linear-gradient(135deg,#E8F5E9,#C8E6C9)', accent:'#2E7D32' },
  { value:'other',       label:'Other',       icon:'🛠️', bg:'linear-gradient(135deg,#F3E5F5,#E1BEE7)', accent:'#6A1B9A' },
];

export default function Home() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [location, setLocation] = useState('Detecting...');
  const [coords,   setCoords]   = useState(null);
  const [recs,     setRecs]     = useState([]);
  const [greeting, setGreeting] = useState('');
  const [search,   setSearch]   = useState('');

  const [matchService, setMatchService] = useState('plumber');
  const [matchTime, setMatchTime] = useState('');
  const [matchLoading, setMatchLoading] = useState(false);

  useEffect(() => {
    const h = new Date().getHours();
    setGreeting(h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening');
    
    const storedCoords = localStorage.getItem('fixit_user_coords');
    const storedAddress = localStorage.getItem('fixit_user_address');

    if (storedCoords && storedAddress) {
      const parsedCoords = JSON.parse(storedCoords);
      setCoords(parsedCoords);
      setLocation(storedAddress);
      api.get(`/providers/recommendations?lat=${parsedCoords.lat}&lon=${parsedCoords.lon}`)
        .then(({ data }) => setRecs(data.recommendations || []))
        .catch(() => {});
    } else {
      getCurrentLocation().then(async ({ lat, lon }) => {
        const parsedCoords = { lat, lon };
        setCoords(parsedCoords);
        const addr = await reverseGeocode(lat, lon);
        const shortAddr = addr.split(',').slice(0,2).join(',');
        setLocation(shortAddr);
        localStorage.setItem('fixit_user_coords', JSON.stringify(parsedCoords));
        localStorage.setItem('fixit_user_address', shortAddr);
        const { data } = await api.get(`/providers/recommendations?lat=${lat}&lon=${lon}`);
        setRecs(data.recommendations || []);
      }).catch(() => setLocation('India'));
    }
  }, []);

  const doSearch = () => {
    if (!search.trim()) return;
    const params = new URLSearchParams({ service: search.toLowerCase() });
    if (coords) { params.set('lat', coords.lat); params.set('lon', coords.lon); }
    navigate(`/search?${params}`);
  };

  const handleAutoMatch = async () => {
    if (!matchTime) return alert('Please select a schedule date & time first');
    setMatchLoading(true);
    try {
      const loc = await getCurrentLocation();
      const addr = await reverseGeocode(loc.lat, loc.lon);
      const { data } = await api.post('/bookings/auto-match', {
        service: matchService,
        scheduledAt: matchTime,
        address: addr,
        location: {
          type: 'Point',
          coordinates: [loc.lon, loc.lat]
        }
      });
      alert(`Successfully auto-matched with ${data.booking.provider.user?.name || 'a professional'}!`);
      navigate('/my-bookings');
    } catch (e) {
      alert(e.response?.data?.message || 'No nearby provider found for this slot.');
    } finally {
      setMatchLoading(false);
    }
  };

  return (
    <div style={s.page} className="fade-in-page home-page">
      {/* Sticky header */}
      <header style={s.header} className="home-header">
        <div>
          <div style={s.logo}>Fix<span style={{color:'#FF4500'}}>It</span></div>
          <div style={{ marginTop: 4 }}>
            <LocationPicker
              value={{ coords, address: location }}
              onChange={({ coords: newCoords, address: newAddress }) => {
                setCoords(newCoords);
                const shortAddr = newAddress.split(',').slice(0, 2).join(',');
                setLocation(shortAddr);
                localStorage.setItem('fixit_user_coords', JSON.stringify(newCoords));
                localStorage.setItem('fixit_user_address', shortAddr);
                api.get(`/providers/recommendations?lat=${newCoords.lat}&lon=${newCoords.lon}`)
                  .then(({ data }) => setRecs(data.recommendations || []))
                  .catch(() => {});
              }}
              placeholder="Select location"
              customTrigger={
                <div style={{
                  fontSize: 12,
                  color: '#FF4500',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  background: '#FFF5F2',
                  padding: '3px 8px',
                  borderRadius: 100,
                  border: '1px solid #FF4500'
                }}>
                  📍 {location} <span style={{ fontSize: 9 }}>▼ Change</span>
                </div>
              }
            />
          </div>
        </div>
        <div style={{ display:'flex', gap:10, alignItems:'center' }}>
          <button onClick={() => navigate('/my-bookings')} style={s.navBtn}>My Bookings</button>
          <button onClick={() => navigate('/profile')} title="My Profile"
            style={{ width:34, height:34, borderRadius:'50%', background:'linear-gradient(135deg,#FF4500,#CC3700)', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Cabinet Grotesk', fontWeight:900, fontSize:13, color:'#fff', flexShrink:0 }}>
            {user?.name?.[0]?.toUpperCase() || '👤'}
          </button>
          <button onClick={logout} style={{ ...s.navBtn, color:'#FF4500', borderColor:'#FF4500' }}>Logout</button>
        </div>
      </header>

      {/* Hero banner */}
      <div style={s.heroBanner} className="home-hero">
        <div className="blob-anim" style={{ position:'absolute', width:300, height:300, background:'radial-gradient(circle,rgba(255,255,255,0.15) 0%,transparent 70%)', top:'-30%', right:'-10%', pointerEvents:'none' }} />
        <div className="float" style={{ position:'absolute', right:24, top:'50%', transform:'translateY(-50%)', fontSize:72, opacity:0.3 }}>🔧</div>
        <div style={{ position:'relative', zIndex:1 }} className="home-hero-content">
          <div className="slide-up" style={s.heroGreeting}>{greeting}, {user?.name?.split(' ')[0]} 👋</div>
          <div className="slide-up-2" style={s.heroTitle}>What do you<br/>need fixed?</div>
        </div>
      </div>

      <div style={s.body} className="home-body">
        {/* Search bar */}
        <div className="slide-up-3 home-search-wrap" style={s.searchWrap}>
          <div style={s.searchBar} className="home-search-bar">
            <span style={{ fontSize:18, color:'#8A8A8A' }}>🔍</span>
            <input
              placeholder="Search plumber, electrician..."
              value={search} onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key==='Enter' && doSearch()}
              style={s.searchInput}
            />
            {search && (
              <button onClick={doSearch} style={s.searchBtn}>Search</button>
            )}
          </div>
        </div>

        {/* Services grid */}
        <div className="slide-up-4 home-section-head" style={s.sectionHead}>
          <div style={s.sectionTitle}>Services</div>
          <button onClick={() => navigate('/search')} style={s.seeAll}>See all →</button>
        </div>
        <div style={s.grid} className="home-services-grid">
          {SERVICES.map((sv, i) => (
            <div key={sv.value} className="card-hover"
              onClick={() => { const p = new URLSearchParams({service:sv.value}); if(coords){p.set('lat',coords.lat);p.set('lon',coords.lon);} navigate(`/search?${p}`); }}
              style={{ ...s.serviceCard, background:sv.bg, animationDelay:`${i*0.07}s` }}>
              <div style={{ fontSize:34, marginBottom:8 }}>{sv.icon}</div>
              <div style={{ fontFamily:'Cabinet Grotesk', fontSize:14, fontWeight:800, color:sv.accent }}>{sv.label}</div>
            </div>
          ))}
        </div>

        {/* Trust Badges */}
        <div style={{ background: 'linear-gradient(135deg, #FFF9C4, #FFF59D)', border: '1px solid #FFE082', borderRadius: 16, padding: '16px', margin: '20px 0', display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ fontSize: 32 }}>🛡️</div>
          <div>
            <div style={{ fontFamily: 'Cabinet Grotesk', fontSize: 14, fontWeight: 900, color: '#F57F17' }}>Fixit Trust Guarantee</div>
            <div style={{ fontSize: 12, color: '#5D4037', marginTop: 2, lineHeight: 1.4 }}>
              • Up to <strong>₹10,000 damage coverage</strong> on every job<br/>
              • <strong>100% Background-verified</strong> & rated professionals<br/>
              • Reschedule anytime for free!
            </div>
          </div>
        </div>

        {/* Auto-Match Instant Booking */}
        <div style={{ background: '#fff', border: '1px solid #EDEDED', borderRadius: 20, padding: 20, margin: '20px 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ fontFamily: 'Cabinet Grotesk', fontSize: 16, fontWeight: 900 }}>⚡ Quick Book (Auto-Assignment)</div>
            <span style={{ fontSize: 11, background: '#E8F5E9', color: '#2E7D32', padding: '3px 8px', borderRadius: 100, fontWeight: 700 }}>INSTANT MATCH</span>
          </div>
          <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: 11, fontWeight: 700, color: '#8A8A8A', display: 'block', marginBottom: 4 }}>SERVICE TYPE</label>
              <select value={matchService} onChange={e => setMatchService(e.target.value)} style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1.5px solid #EDEDED', background: '#fff', fontSize: 13, outline: 'none' }}>
                <option value="plumber">Plumber 🔧</option>
                <option value="electrician">Electrician ⚡</option>
                <option value="carpenter">Carpenter 🪚</option>
                <option value="cleaner">Cleaner 🧹</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: 11, fontWeight: 700, color: '#8A8A8A', display: 'block', marginBottom: 4 }}>SCHEDULE TIME</label>
              <input type="datetime-local" value={matchTime} onChange={e => setMatchTime(e.target.value)} min={new Date().toISOString().slice(0, 16)} style={{ width: '100%', padding: '9px 12px', borderRadius: 10, border: '1.5px solid #EDEDED', background: '#fff', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
            </div>
          </div>
          <button onClick={handleAutoMatch} disabled={matchLoading} style={{ width: '100%', padding: 12, borderRadius: 100, background: '#0D0D0D', color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer', fontSize: 13 }} className="btn-hover">
            {matchLoading ? 'Finding nearest pro...' : 'Match & Book Instantly 🚀'}
          </button>
        </div>

        {/* Recommended */}
        {recs.length > 0 && (
          <>
            <div style={s.sectionHead}>
              <div style={s.sectionTitle}>⭐ Top picks near you</div>
            </div>
            <div style={s.recList} className="home-rec-list">
              {recs.map((p, i) => (
                <div key={p._id} className="card-hover slide-up"
                  onClick={() => navigate(`/provider/${p._id}`)}
                  style={{ ...s.recCard, animationDelay:`${i*0.1}s` }}>
                  <div style={s.recAvatar}>
                    {p.user?.avatar
                      ? <img src={p.user.avatar} alt="" style={{ width:'100%', height:'100%', borderRadius:'50%', objectFit:'cover' }} />
                      : <span style={{ fontSize:20, fontWeight:700, color:'#fff' }}>{p.user?.name?.[0]}</span>}
                  </div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontFamily:'Cabinet Grotesk', fontWeight:800, fontSize:15 }}>{p.user?.name}</div>
                    <div style={{ fontSize:12, color:'#8A8A8A', marginTop:2, textTransform:'capitalize' }}>{p.services?.join(' · ')}</div>
                    <div style={{ display:'flex', gap:10, marginTop:6, alignItems:'center' }}>
                      <span style={{ fontSize:13, color:'#FF4500', fontWeight:700 }}>⭐ {p.rating || 'New'}</span>
                      <span style={{ fontSize:13, color:'#8A8A8A' }}>({p.totalReviews} reviews)</span>
                      <span style={{ fontSize:13, fontWeight:700 }}>₹{p.pricePerHour}/hr</span>
                    </div>
                  </div>
                  <div style={{ color:'#FF4500', fontSize:18 }}>→</div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Bottom nav */}
      <nav style={s.bottomNav} className="home-bottom-nav">
        {[
          { icon:'🏠', label:'Home',     path:'/home' },
          { icon:'🔍', label:'Search',   path:'/search' },
          { icon:'📋', label:'Bookings', path:'/my-bookings' },
        ].map(n => (
          <button key={n.path} onClick={() => navigate(n.path)} style={s.bottomNavBtn}>
            <span style={{ fontSize:20 }}>{n.icon}</span>
            <span style={{ fontSize:11, fontWeight:600 }}>{n.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

const s = {
  page:        { fontFamily:"'Satoshi',sans-serif", background:'#FAFAF8', minHeight:'100vh', paddingBottom:80 },
  header:      { display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', background:'#fff', borderBottom:'1px solid #EDEDED', position:'sticky', top:0, zIndex:10 },
  logo:        { fontFamily:'Cabinet Grotesk', fontSize:24, fontWeight:900, letterSpacing:'-0.5px' },
  loc:         { fontSize:12, color:'#8A8A8A', marginTop:2 },
  navBtn:      { padding:'7px 14px', borderRadius:100, border:'1px solid #EDEDED', background:'#fff', fontSize:12, fontWeight:600, cursor:'pointer' },
  heroBanner:  { background:'linear-gradient(135deg,#FF4500,#CC3700)', padding:'32px 20px 40px', position:'relative', overflow:'hidden' },
  heroGreeting:{ color:'rgba(255,255,255,0.75)', fontSize:15, fontWeight:500, marginBottom:4 },
  heroTitle:   { fontFamily:'Cabinet Grotesk', fontSize:36, fontWeight:900, color:'#fff', letterSpacing:'-1px', lineHeight:1.1 },
  body:        { padding:'0 16px' },
  searchWrap:  { margin:'-20px 0 24px' },
  searchBar:   { background:'#fff', borderRadius:16, padding:'14px 16px', display:'flex', alignItems:'center', gap:10, boxShadow:'0 4px 24px rgba(0,0,0,0.1)', border:'1px solid #EDEDED' },
  searchInput: { flex:1, border:'none', outline:'none', fontSize:15, fontFamily:'Satoshi', background:'transparent', color:'#0D0D0D' },
  searchBtn:   { padding:'8px 16px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:13, fontWeight:700, cursor:'pointer' },
  sectionHead: { display:'flex', justifyContent:'space-between', alignItems:'center', margin:'24px 0 12px' },
  sectionTitle:{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:900, letterSpacing:'-0.3px' },
  seeAll:      { background:'none', border:'none', color:'#FF4500', fontSize:13, fontWeight:700, cursor:'pointer' },
  grid:        { display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:10, marginBottom:8 },
  serviceCard: { borderRadius:20, padding:'20px 10px', cursor:'pointer', display:'flex', flexDirection:'column', alignItems:'center', textAlign:'center' },
  recList:     { display:'flex', flexDirection:'column', gap:10 },
  recCard:     { display:'flex', alignItems:'center', gap:14, background:'#fff', borderRadius:20, padding:'16px', border:'1px solid #EDEDED' },
  recAvatar:   { width:52, height:52, borderRadius:'50%', background:'linear-gradient(135deg,#FF4500,#CC3700)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, overflow:'hidden' },
  bottomNav:   { position:'fixed', bottom:0, left:0, right:0, background:'#fff', borderTop:'1px solid #EDEDED', display:'flex', padding:'8px 0 16px' },
  bottomNavBtn:{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:2, background:'none', border:'none', cursor:'pointer', color:'#8A8A8A', fontFamily:'Satoshi', padding:'4px 0' },
};
