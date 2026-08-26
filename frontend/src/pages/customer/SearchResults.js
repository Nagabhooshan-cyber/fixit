import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import LocationPicker from '../../components/common/LocationPicker';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix leaflet icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function MapResizer() {
  const map = useMap();
  useEffect(() => { setTimeout(() => map.invalidateSize(), 200); }, [map]);
  return null;
}

const SERVICES   = [
  { value:'',            label:'All',          icon:'🏠' },
  { value:'plumber',     label:'Plumber',      icon:'🔧' },
  { value:'electrician', label:'Electrician',  icon:'⚡' },
  { value:'carpenter',   label:'Carpenter',    icon:'🪚' },
  { value:'cleaner',     label:'Cleaner',      icon:'🧹' },
  { value:'other',       label:'Other',        icon:'🛠️' },
];
const SORT_OPTS = [
  { value:'rating',     label:'⭐ Top rated' },
  { value:'price_low',  label:'💰 Price: Low → High' },
  { value:'price_high', label:'💸 Price: High → Low' },
  { value:'reviews',    label:'💬 Most reviewed' },
];

export default function SearchResults() {
  const navigate = useNavigate();
  const [params]  = useSearchParams();
  const [providers, setProviders] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [service,   setService]   = useState(params.get('service') || '');
  const [sort,      setSort]      = useState('rating');
  const [minRating, setMinRating] = useState(0);
  const [location,  setLocation]  = useState(() => {
    const storedCoords = localStorage.getItem('fixit_user_coords');
    const storedAddress = localStorage.getItem('fixit_user_address');
    if (storedCoords && storedAddress) {
      return { coords: JSON.parse(storedCoords), address: storedAddress };
    }
    return null;
  });
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode]   = useState('list'); // 'list' | 'map'

  const lat = location?.coords?.lat || params.get('lat');
  const lon = location?.coords?.lon || params.get('lon');

  useEffect(() => { fetchProviders(); }, [service, sort, minRating, location]);

  const fetchProviders = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ sort, minRating });
      if (service) q.set('service', service);
      if (lat && lon) { q.set('lat', lat); q.set('lon', lon); }
      const { data } = await api.get(`/providers?${q}`);
      setProviders(data.providers || []);
    } catch { setProviders([]); }
    finally { setLoading(false); }
  };

  const renderStars = (rating) => {
    const r = parseFloat(rating) || 0;
    return '★'.repeat(Math.floor(r)) + (r % 1 >= 0.5 ? '½' : '') + '☆'.repeat(5 - Math.ceil(r));
  };

  return (
    <div style={s.page} className="fade-in-page">
      {/* Header */}
      <div style={s.header}>
        <button onClick={() => navigate('/home')} style={s.back}>←</button>
        <div style={s.logo}>Find a Pro</div>
        <button onClick={() => setShowFilters(!showFilters)} style={s.filterToggle}>
          ⚙️ Filters
        </button>
      </div>

      {/* Service filter scroll */}
      <div style={s.serviceScroll} className="hide-scrollbar">
        {SERVICES.map(sv => (
          <button key={sv.value} onClick={() => setService(sv.value)}
            style={{ ...s.serviceChip, ...(service === sv.value ? s.serviceChipActive : {}) }}>
            <span>{sv.icon}</span> {sv.label}
          </button>
        ))}
      </div>

      {/* Filter panel */}
      {showFilters && (
        <div className="slide-up" style={s.filterPanel}>
          <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
            <div style={{ flex:1, minWidth:140 }}>
              <label style={s.filterLabel}>Sort by</label>
              <select value={sort} onChange={e => setSort(e.target.value)} style={s.select}>
                {SORT_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div style={{ flex:1, minWidth:140 }}>
              <label style={s.filterLabel}>Min rating</label>
              <select value={minRating} onChange={e => setMinRating(e.target.value)} style={s.select}>
                <option value={0}>Any rating</option>
                <option value={3}>3+ ⭐</option>
                <option value={4}>4+ ⭐</option>
                <option value={4.5}>4.5+ ⭐</option>
              </select>
            </div>
          </div>
          <div style={{ marginTop:12 }}>
            <label style={s.filterLabel}>Search location</label>
            <LocationPicker value={location} onChange={setLocation} placeholder="Filter by location" />
          </div>
        </div>
      )}

      {/* Results */}
      <div style={s.body}>
        {/* Trust Badges */}
        <div style={{ background: 'linear-gradient(135deg, #FFF9C4, #FFF59D)', border: '1px solid #FFE082', borderRadius: 16, padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ fontSize: 24 }}>🛡️</div>
          <div style={{ fontSize: 12, color: '#5D4037', lineHeight: 1.3 }}>
            <strong>Fixit Safety Shield:</strong> Up to ₹10,000 damage coverage & background-verified pros.
          </div>
        </div>

        <div style={s.resultsHeader}>
          <div>
            <span style={{ fontFamily:'Cabinet Grotesk', fontSize:18, fontWeight:900 }}>
              {loading ? 'Searching...' : `${providers.length} providers found`}
            </span>
            {location?.address && (
              <span style={{ fontSize:12, color:'#FF4500', fontWeight:600, marginLeft: 8 }}>📍 Near {location.address.split(',')[0]}</span>
            )}
          </div>
          <div style={{ display:'flex', gap:4, background:'#EDEDED', padding:4, borderRadius:100 }}>
            <button onClick={() => setViewMode('list')} style={{ ...s.viewBtn, ...(viewMode==='list' ? s.viewBtnActive : {}) }}>📄 List</button>
            <button onClick={() => setViewMode('map')} style={{ ...s.viewBtn, ...(viewMode==='map' ? s.viewBtnActive : {}) }}>🗺️ Map</button>
          </div>
        </div>

        {loading ? (
          <div style={s.loadingGrid}>
            {[1,2,3,4].map(i => (
              <div key={i} style={s.skeleton}>
                <div style={s.skeletonAvatar} />
                <div style={{ flex:1, display:'flex', flexDirection:'column', gap:8 }}>
                  <div style={{ ...s.skeletonLine, width:'60%' }} />
                  <div style={{ ...s.skeletonLine, width:'40%' }} />
                  <div style={{ ...s.skeletonLine, width:'50%' }} />
                </div>
              </div>
            ))}
          </div>
        ) : providers.length === 0 ? (
          <div style={s.empty}>
            <div style={{ fontSize:60, marginBottom:16 }}>🔍</div>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:800, marginBottom:8 }}>No providers found</div>
            <p style={{ color:'#8A8A8A', fontSize:14 }}>Try a different service or remove filters</p>
            <button onClick={() => { setService(''); setMinRating(0); }} style={s.clearBtn}>Clear filters</button>
          </div>
        ) : viewMode === 'map' ? (
          <div style={{ height: '65vh', width: '100%', borderRadius: 20, overflow: 'hidden', border: '1px solid #EDEDED', position:'relative', zIndex:1 }}>
            <MapContainer 
              center={lat && lon ? [lat, lon] : [20.5937, 78.9629]} 
              zoom={lat && lon ? 13 : 5} 
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              />
              <MapResizer />
              {providers.map(p => {
                if (!p.location?.coordinates?.[1]) return null;
                const allPrices = p.services?.flatMap(s => s.subServices?.map(sub => sub.price) || []) || [];
                const price = allPrices.length > 0 ? Math.min(...allPrices) : 0;
                return (
                  <Marker key={p._id} position={[p.location.coordinates[1], p.location.coordinates[0]]}>
                    <Popup>
                      <div style={{ textAlign:'center' }}>
                        <div style={{ fontWeight: 800, fontFamily: 'Cabinet Grotesk', fontSize: 16 }}>{p.user?.name}</div>
                        <div style={{ color: '#E65100', fontSize: 12, fontWeight: 700, margin: '4px 0' }}>⭐ {p.rating || 'New'}</div>
                        <div style={{ fontSize: 13, marginBottom: 8 }}>From ₹{price}</div>
                        <button onClick={() => navigate(`/provider/${p._id}`)} style={{ padding: '6px 12px', background: '#FF4500', color: '#fff', border: 'none', borderRadius: 100, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>View Profile</button>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          </div>
        ) : (
          <div style={s.list}>
            {providers.map((p, i) => {
              const allPrices = p.services?.flatMap(s => s.subServices?.map(sub => sub.price) || []) || [];
              const price = allPrices.length > 0 ? Math.min(...allPrices) : 0;
              return (
                <div key={p._id} className="card-hover slide-up search-result-card"
                  onClick={() => navigate(`/provider/${p._id}`)}
                  style={{ ...s.card, animationDelay:`${i*0.06}s` }}>
                  <div style={s.cardAvatar}>
                    {p.user?.avatar
                      ? <img src={p.user.avatar} alt="" style={{ width:'100%', height:'100%', borderRadius:'50%', objectFit:'cover' }} />
                      : <span style={{ fontFamily:'Cabinet Grotesk', fontSize:24, fontWeight:900, color:'#fff' }}>{p.user?.name?.[0]}</span>}
                    {p.isAvailable && (
                      <div style={{ position:'absolute', bottom:2, right:2, width:12, height:12, borderRadius:'50%', background:'#00C853', border:'2px solid #fff' }} />
                    )}
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                      <div style={{ fontFamily:'Cabinet Grotesk', fontWeight:900, fontSize:16 }}>{p.user?.name}</div>
                      <span style={{ fontSize: 10, background: '#E8F5E9', color: '#2E7D32', padding: '1px 5px', borderRadius: 100, fontWeight: 700 }}>✓ Verified</span>
                    </div>
                    <div style={{ fontSize:12, color:'#8A8A8A', textTransform:'capitalize', marginBottom:6 }}>
                      {p.services?.map(s => s.type === 'other' && s.customName ? s.customName : s.type).join(' · ')}
                    </div>
                    <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
                      <span style={{ fontSize:13, color:'#E65100', fontWeight:700 }}>
                        {p.rating ? `⭐ ${p.rating}` : '🆕 New'}
                      </span>
                      <span style={{ fontSize:12, color:'#aaa' }}>({p.totalReviews})</span>
                      {p.experience > 0 && <span style={{ fontSize:12, color:'#8A8A8A' }}>· {p.experience}y exp</span>}
                    </div>
                    {p.bio && (
                      <div style={{ fontSize:12, color:'#aaa', marginTop:4, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.bio}</div>
                    )}
                  </div>
                  <div style={{ textAlign:'right', flexShrink:0 }}>
                    <div style={{ fontSize:11, color:'#aaa', marginBottom: 2 }}>Starting from</div>
                    <div style={{ fontFamily:'Cabinet Grotesk', fontSize:18, fontWeight:900, color:'#FF4500' }}>₹{price}</div>
                    <div style={{ marginTop:8, background:'#FF4500', color:'#fff', padding:'6px 12px', borderRadius:100, fontSize:12, fontWeight:700 }}>Book →</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

const s = {
  page:              { fontFamily:"'Satoshi',sans-serif", background:'#FAFAF8', minHeight:'100vh', paddingBottom:40 },
  header:            { display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', background:'#fff', borderBottom:'1px solid #EDEDED', position:'sticky', top:0, zIndex:20 },
  back:              { width:36, height:36, borderRadius:'50%', border:'1.5px solid #EDEDED', background:'#fff', fontSize:16, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 },
  logo:              { fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:900 },
  filterToggle:      { padding:'8px 14px', borderRadius:100, border:'1.5px solid #EDEDED', background:'#fff', fontSize:13, fontWeight:600, cursor:'pointer', flexShrink:0 },
  serviceScroll:     { display:'flex', gap:8, overflowX:'auto', padding:'12px 16px', background:'#fff', borderBottom:'1px solid #EDEDED' },
  serviceChip:       { display:'flex', alignItems:'center', gap:6, padding:'8px 16px', borderRadius:100, border:'1.5px solid #EDEDED', background:'#fff', whiteSpace:'nowrap', fontSize:13, fontWeight:600, cursor:'pointer', transition:'all 0.2s', flexShrink:0 },
  serviceChipActive: { border:'1.5px solid #FF4500', background:'#FF4500', color:'#fff' },
  filterPanel:       { background:'#fff', borderBottom:'1px solid #EDEDED', padding:'16px 20px' },
  filterLabel:       { fontSize:12, fontWeight:700, color:'#8A8A8A', display:'block', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.04em' },
  select:            { width:'100%', padding:'11px 12px', borderRadius:10, border:'1.5px solid #EDEDED', fontSize:14, fontFamily:'Satoshi', background:'#fff', outline:'none' },
  body:              { padding:'16px' },
  resultsHeader:     { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 },
  list:              { display:'flex', flexDirection:'column', gap:12 },
  card:              { display:'flex', alignItems:'center', gap:14, background:'#fff', borderRadius:20, padding:'16px', border:'1px solid #EDEDED', cursor:'pointer', position:'relative' },
  cardAvatar:        { width:60, height:60, borderRadius:'50%', background:'linear-gradient(135deg,#FF4500,#CC3700)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, overflow:'hidden', position:'relative' },
  loadingGrid:       { display:'flex', flexDirection:'column', gap:12 },
  skeleton:          { display:'flex', gap:14, background:'#fff', borderRadius:20, padding:'16px', border:'1px solid #EDEDED' },
  skeletonAvatar:    { width:60, height:60, borderRadius:'50%', background:'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)', backgroundSize:'200% 100%', animation:'shimmer 1.5s infinite', flexShrink:0 },
  skeletonLine:      { height:12, borderRadius:6, background:'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)', backgroundSize:'200% 100%', animation:'shimmer 1.5s infinite' },
  empty:             { textAlign:'center', padding:'64px 24px' },
  clearBtn:          { marginTop:16, padding:'12px 28px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:14, fontWeight:700, cursor:'pointer' },
  viewBtn:           { padding:'6px 14px', borderRadius:100, border:'none', background:'transparent', fontSize:12, fontWeight:700, cursor:'pointer', color:'#8A8A8A', transition:'all 0.2s' },
  viewBtnActive:     { background:'#fff', color:'#0D0D0D', boxShadow:'0 2px 8px rgba(0,0,0,0.05)' },
};
