import React, { useState, useRef, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getCurrentLocation, reverseGeocode, searchPlaces } from '../../services/map.service';
import toast from 'react-hot-toast';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Recenter map when coords change
function MapController({ coords }) {
  const map = useMap();
  useEffect(() => {
    if (coords) {
      map.setView([coords.lat, coords.lon], 15);
      // Force resize so tiles render correctly inside modal (multiple attempts to catch animation end)
      setTimeout(() => map.invalidateSize(), 100);
      setTimeout(() => map.invalidateSize(), 400);
      setTimeout(() => map.invalidateSize(), 800);
    }
  }, [coords, map]);
  return null;
}

function MapClickHandler({ onSelect }) {
  useMapEvents({
    click: async (e) => {
      const { lat, lng } = e.latlng;
      const address = await reverseGeocode(lat, lng);
      onSelect({ lat, lon: lng, address: address.split(',').slice(0, 3).join(',') });
    }
  });
  return null;
}

export default function LocationPicker({ value, onChange, placeholder = 'Select your location', customTrigger }) {
  const [open,        setOpen]        = useState(false);
  const [coords,      setCoords]      = useState(value?.coords || null);
  const [address,     setAddress]     = useState(value?.address || '');
  const [tab,         setTab]         = useState('map');
  const [manualInput, setManualInput] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [detecting,   setDetecting]   = useState(false);

  useEffect(() => {
    setCoords(value?.coords || null);
    setAddress(value?.address || '');
  }, [value]);
  const debounceRef = useRef(null);

  // When modal opens, force map resize after DOM paint
  useEffect(() => {
    if (open) {
      setTimeout(() => window.dispatchEvent(new Event('resize')), 100);
      setTimeout(() => window.dispatchEvent(new Event('resize')), 300);
      setTimeout(() => window.dispatchEvent(new Event('resize')), 600);
    }
  }, [open]);

  // Auto-sync location details with parent component
  useEffect(() => {
    if (coords && address) {
      onChange({ coords, address });
    }
  }, [coords, address, onChange]);

  const handleDetect = async () => {
    setDetecting(true);
    try {
      const { lat, lon } = await getCurrentLocation();
      const addr = await reverseGeocode(lat, lon);
      const shortAddr = addr.split(',').slice(0, 3).join(',');
      setCoords({ lat, lon });
      setAddress(shortAddr);
      toast.success('Location detected!');
    } catch {
      toast.error('Could not detect location. Try manual search.');
      setTab('manual');
    } finally { setDetecting(false); }
  };

  const handleManualSearch = (val) => {
    setManualInput(val);
    clearTimeout(debounceRef.current);
    if (val.length < 3) { setSuggestions([]); return; }
    debounceRef.current = setTimeout(async () => {
      try {
        const results = await searchPlaces(val);
        setSuggestions(results.slice(0, 5));
      } catch { setSuggestions([]); }
    }, 400);
  };

  const selectSuggestion = (place) => {
    const lat = parseFloat(place.lat);
    const lon = parseFloat(place.lon);
    const addr = place.display_name.split(',').slice(0, 3).join(',');
    setCoords({ lat, lon });
    setAddress(addr);
    setSuggestions([]);
    setManualInput('');
    setTab('map'); // switch to map to show the pin
  };

  const confirm = () => {
    if (!coords || !address) return toast.error('Please select a location first');
    onChange({ coords, address });
    setOpen(false);
  };

  return (
    <>
      {/* Trigger */}
      {customTrigger ? (
        <div onClick={() => { setOpen(true); if (!coords) handleDetect(); }} style={{ display: 'inline-block' }}>
          {customTrigger}
        </div>
      ) : (
        <div
          onClick={() => { setOpen(true); if (!coords) handleDetect(); }}
          style={{
            display:'flex', alignItems:'center', gap:10,
            padding:'13px 16px', borderRadius:12, cursor:'pointer',
            border:'1.5px solid', borderColor: coords ? '#FF4500' : '#EDEDED',
            background: coords ? '#fff5f2' : '#FAFAF8', transition:'all 0.2s',
          }}>
          <span style={{ fontSize:18 }}>📍</span>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:12, fontWeight:600, color:'#3A3A3A' }}>Location</div>
            <div style={{ fontSize:13, color: coords ? '#FF4500' : '#8A8A8A', marginTop:1 }}>
              {address || placeholder}
            </div>
          </div>
          <span style={{ fontSize:11, color:'#aaa' }}>Tap to change</span>
        </div>
      )}

      {/* Modal */}
      {open && (
        <div style={{
          position:'fixed', inset:0, zIndex:9999,
          background:'rgba(0,0,0,0.55)',
          display:'flex', alignItems:'flex-end', justifyContent:'center',
        }} onClick={e => e.target === e.currentTarget && setOpen(false)}>
          <div style={{
            width:'100%', maxWidth:600, background:'#fff',
            borderRadius:'24px 24px 0 0', padding:24,
            maxHeight:'92vh', overflowY:'auto',
            boxShadow:'0 -8px 40px rgba(0,0,0,0.2)',
          }}>
            {/* Header */}
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
              <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:900 }}>Pick location</div>
              <button onClick={() => setOpen(false)} style={{ background:'#f5f5f5', border:'none', width:32, height:32, borderRadius:'50%', fontSize:16, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}>✕</button>
            </div>

            {/* Detect button */}
            <button onClick={handleDetect} disabled={detecting} style={{
              width:'100%', padding:'12px', borderRadius:12, marginBottom:14,
              border:'1.5px solid #EDEDED', background:'#FAFAF8',
              display:'flex', alignItems:'center', justifyContent:'center', gap:8,
              fontSize:14, fontWeight:600, cursor:'pointer', color:'#3A3A3A',
            }}>
              {detecting ? '⏳ Detecting...' : '🎯 Use my current location'}
            </button>

            {/* Tabs */}
            <div style={{ display:'flex', gap:8, marginBottom:14 }}>
              {[['map','🗺️ Map'],['manual','✏️ Type address']].map(([t,l]) => (
                <button key={t} onClick={() => setTab(t)} style={{
                  flex:1, padding:'10px', borderRadius:12, border:'1.5px solid',
                  borderColor: tab===t?'#FF4500':'#EDEDED',
                  background: tab===t?'#fff5f2':'#FAFAF8',
                  color: tab===t?'#FF4500':'#8A8A8A',
                  fontWeight:600, fontSize:13, cursor:'pointer', fontFamily:'Satoshi',
                }}>{l}</button>
              ))}
            </div>

            {/* MAP TAB */}
            {tab === 'map' && (
              <div style={{
                borderRadius:16, overflow:'hidden',
                height:280, width:'100%',
                border:'1px solid #EDEDED',
                // Critical fix: force leaflet to fill container
                position:'relative',
              }}>
                <MapContainer
                  center={coords ? [coords.lat, coords.lon] : [20.5937, 78.9629]}
                  zoom={coords ? 15 : 5}
                  style={{ height:'100%', width:'100%', position:'absolute', inset:0 }}
                  scrollWheelZoom={true}
                  zoomControl={true}
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  />
                  <MapController coords={coords} />
                  <MapClickHandler onSelect={({ lat, lon, address: addr }) => {
                    setCoords({ lat, lon });
                    setAddress(addr);
                  }} />
                  {coords && <Marker position={[coords.lat, coords.lon]} />}
                </MapContainer>
              </div>
            )}

            {/* MANUAL TAB */}
            {tab === 'manual' && (
              <div style={{ position:'relative' }}>
                <input
                  value={manualInput}
                  onChange={e => handleManualSearch(e.target.value)}
                  placeholder="Search area, street, city..."
                  style={{
                    width:'100%', padding:'14px 16px', borderRadius:12,
                    border:'1.5px solid #EDEDED', fontSize:15,
                    fontFamily:'Satoshi', outline:'none', boxSizing:'border-box',
                  }}
                  autoFocus
                />
                {suggestions.length > 0 && (
                  <div style={{
                    position:'absolute', top:'100%', left:0, right:0, zIndex:100,
                    background:'#fff', borderRadius:12, border:'1px solid #EDEDED',
                    boxShadow:'0 8px 24px rgba(0,0,0,0.1)', overflow:'hidden', marginTop:4,
                  }}>
                    {suggestions.map((s, i) => (
                      <div key={i} onClick={() => selectSuggestion(s)} style={{
                        padding:'12px 16px', cursor:'pointer', fontSize:13,
                        borderBottom: i < suggestions.length-1 ? '1px solid #f5f5f5' : 'none',
                        transition:'background 0.15s',
                      }}
                        onMouseOver={e => e.currentTarget.style.background='#fff5f2'}
                        onMouseOut={e => e.currentTarget.style.background='#fff'}>
                        📍 {s.display_name.split(',').slice(0,3).join(',')}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Selected address display */}
            {address && (
              <div style={{ marginTop:12, padding:'10px 14px', background:'#fff5f2', borderRadius:10, fontSize:13, color:'#FF4500', fontWeight:500 }}>
                📍 {address}
              </div>
            )}

            <button onClick={confirm} style={{
              width:'100%', marginTop:14, padding:'15px',
              borderRadius:100, border:'none',
              background: coords ? '#FF4500' : '#EDEDED',
              color: coords ? '#fff' : '#8A8A8A',
              fontSize:15, fontWeight:700,
              cursor: coords ? 'pointer' : 'not-allowed',
              fontFamily:'Satoshi',
            }}>
              {coords ? 'Confirm location →' : 'Select a location first'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
