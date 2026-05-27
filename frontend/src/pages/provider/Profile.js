import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import LocationPicker from '../../components/common/LocationPicker';
import toast from 'react-hot-toast';

const isPDF = (url) => url?.startsWith('data:application/pdf') || url?.toLowerCase().endsWith('.pdf');

function DocViewer({ doc, onClose }) {
  const isImage = doc.url?.startsWith('data:image') || /\.(jpg|jpeg|png|gif|webp)$/i.test(doc.url || '');

  const downloadDoc = () => {
    const a = document.createElement('a');
    a.href = doc.url;
    a.download = doc.name || 'document';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div onClick={onClose} style={{
      position:'fixed', inset:0, background:'rgba(0,0,0,0.88)', zIndex:9999,
      display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:16
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        display:'flex', alignItems:'center', justifyContent:'space-between',
        width:'100%', maxWidth:700, padding:'12px 16px',
        background:'#1a1a1a', borderRadius:'14px 14px 0 0', gap:10
      }}>
        <div style={{ fontFamily:'Cabinet Grotesk', color:'#fff', fontWeight:700, fontSize:15, flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
          🪪 {doc.name || 'Document'}
        </div>
        <button onClick={downloadDoc} style={{ padding:'7px 16px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer', flexShrink:0 }}>⬇ Download</button>
        <button onClick={onClose} style={{ width:34, height:34, borderRadius:'50%', border:'none', background:'rgba(255,255,255,0.15)', color:'#fff', fontSize:20, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>×</button>
      </div>
      <div onClick={e => e.stopPropagation()} style={{ width:'100%', maxWidth:700, background:'#111', borderRadius:'0 0 14px 14px', overflow:'hidden', display:'flex', alignItems:'center', justifyContent:'center', minHeight:200, maxHeight:'75vh' }}>
        {isPDF(doc.url) ? (
          <iframe src={doc.url} title="Document" style={{ width:'100%', height:'70vh', border:'none', background:'#fff' }} />
        ) : isImage ? (
          <img src={doc.url} alt={doc.name} style={{ maxWidth:'100%', maxHeight:'70vh', objectFit:'contain', display:'block' }} />
        ) : (
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:14, padding:40, color:'#aaa' }}>
            <div style={{ fontSize:56 }}>📄</div>
            <div style={{ fontSize:14 }}>Cannot preview this file type.</div>
            <button onClick={downloadDoc} style={{ padding:'10px 20px', borderRadius:100, background:'#FF4500', color:'#fff', border:'none', fontWeight:700, cursor:'pointer' }}>⬇ Download to View</button>
          </div>
        )}
      </div>
      <div style={{ color:'rgba(255,255,255,0.35)', fontSize:11, marginTop:10 }}>Tap outside to close</div>
    </div>
  );
}

export default function ProviderProfilePage() {
  const navigate  = useNavigate();
  const [profile, setProfile] = useState(null);
  const [bio,      setBio]      = useState('');
  const [experience, setExperience] = useState('');
  const [location, setLocation] = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [docFile,  setDocFile]  = useState(null);
  const [docName,  setDocName]  = useState('Aadhar Card');
  const [docPreview, setDocPreview] = useState(null);
  const [uploading,  setUploading]  = useState(false);
  const [viewingDoc, setViewingDoc] = useState(null);

  // Advanced Services State
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [subServices,   setSubServices]   = useState({}); 
  const [customNames,   setCustomNames]   = useState({});
  const [availableCategories, setAvailableCategories] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get('/providers/me'),
      api.get('/services')
    ]).then(([meRes, srvRes]) => {
      const p = meRes.data.provider;
      const categories = srvRes.data.services || [];
      setAvailableCategories(categories);
      setProfile(p);
      setBio(p.bio || '');
      setExperience(p.experience || '');
      if (p.location?.address) {
        setLocation({
          address: p.location.address,
          coords: { lat: p.location.coordinates?.[1], lon: p.location.coordinates?.[0] },
        });
      }

      // Initialize advanced services state from profile
      if (p.services && Array.isArray(p.services)) {
        const types = p.services.map(s => s.type);
        setSelectedTypes(types);
        
        const subs = {};
        const cNames = {};
        
        p.services.forEach(s => {
          if (s.customName) cNames[s.type] = s.customName;
          
          const existingSubs = s.subServices || [];
          const category = categories.find(c => c.name === s.type);
          const catalog = category ? category.subServices : [];
          
          // Merge existing saved subs with catalog
          const mergedSubs = catalog.map(catSub => {
            const saved = existingSubs.find(ex => ex.name === catSub.name);
            if (saved) return { name: catSub.name, price: saved.price, enabled: true };
            return { name: catSub.name, price: '', enabled: false };
          });
          
          // Add any custom sub-services the user manually created
          existingSubs.forEach(ex => {
            if (!catalog.find(c => c.name === ex.name)) {
              mergedSubs.push({ name: ex.name, price: ex.price, enabled: true, custom: true });
            }
          });
          
          subs[s.type] = mergedSubs;
        });
        
        setSubServices(subs);
        setCustomNames(cNames);
      }
    });
  }, []);

  const toggleType = (type) => {
    setSelectedTypes(prev => {
      if (prev.includes(type)) {
        const next = prev.filter(t => t !== type);
        setSubServices(s => { const c = {...s}; delete c[type]; return c; });
        return next;
      }
      const category = availableCategories.find(c => c.name === type);
      const catalog = category ? category.subServices : [];
      setSubServices(s => ({ ...s, [type]: catalog.map(ss => ({ name: ss.name, price: ss.defaultPrice || '', enabled: false })) }));
      return [...prev, type];
    });
  };

  const toggleSubService = (type, idx) => {
    setSubServices(prev => ({
      ...prev,
      [type]: prev[type].map((ss, i) => i === idx ? { ...ss, enabled: !ss.enabled } : ss),
    }));
  };

  const setSubServicePrice = (type, idx, price) => {
    setSubServices(prev => ({
      ...prev,
      [type]: prev[type].map((ss, i) => i === idx ? { ...ss, price } : ss),
    }));
  };

  const addCustomSubService = (type) => {
    setSubServices(prev => ({
      ...prev,
      [type]: [...(prev[type] || []), { name: '', price: '', enabled: true, custom: true }],
    }));
  };

  const setCustomSubServiceName = (type, idx, name) => {
    setSubServices(prev => ({
      ...prev,
      [type]: prev[type].map((ss, i) => i === idx ? { ...ss, name } : ss),
    }));
  };

  const buildServicesPayload = () => {
    return selectedTypes.map(type => ({
      type,
      customName: customNames[type] || undefined,
      subServices: (subServices[type] || [])
        .filter(ss => ss.enabled && ss.name && ss.price > 0)
        .map(ss => ({ name: ss.name, price: Number(ss.price) })),
    }));
  };

  const handleSave = async () => {
    if (selectedTypes.length === 0) return toast.error('Select at least one service');
    if (!location) return toast.error('Please select your service location');
    const services = buildServicesPayload();
    // Sub-services are optional — provider can add them later
    
    setLoading(true);
    try {
      await api.put('/providers/profile', {
        services, bio, experience,
        ...(location ? {
          location: {
            type: 'Point',
            coordinates: [location.coords.lon, location.coords.lat],
            address: location.address,
          }
        } : {}),
      });
      toast.success('Profile updated!');
    } catch { toast.error('Failed to save'); }
    finally { setLoading(false); }
  };

  const handleDocUpload = async () => {
    if (!docFile) return toast.error('Select a file first');
    setUploading(true);
    try {
      // Read file as base64 using a Promise
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(docFile);
      });

      await api.post('/providers/upload-document', {
        documentName: docName,
        fileBase64: base64,
        mimeType: docFile.type,
      });
      toast.success('Document uploaded! Admin will review shortly.');
      setDocFile(null);
      setDocPreview(null);
      const { data } = await api.get('/providers/me');
      setProfile(data.provider);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed. Try again.');
    } finally { setUploading(false); }
  };

  return (
    <div style={s.page}>
      {viewingDoc && <DocViewer doc={viewingDoc} onClose={() => setViewingDoc(null)} />}
      <div style={s.header}>
        <button onClick={() => navigate('/provider/dashboard')} style={s.back}>← Dashboard</button>
        <div style={{ fontFamily:'Cabinet Grotesk', fontSize:18, fontWeight:900 }}>My Profile</div>
        <div style={{ width:60 }} />
      </div>

      <div style={s.body}>
        {/* Verification status */}
        <div style={{ ...s.statusCard, background: profile?.isVerified ? '#E8F5E9' : '#FFF8E1', border: `1px solid ${profile?.isVerified?'#C8E6C9':'#FFE082'}` }}>
          <span style={{ fontSize:24 }}>{profile?.isVerified ? '✅' : '⏳'}</span>
          <div>
            <div style={{ fontFamily:'Cabinet Grotesk', fontWeight:800, fontSize:15, color: profile?.isVerified?'#1B5E20':'#E65100' }}>
              {profile?.isVerified ? 'Profile Verified' : 'Pending Verification'}
            </div>
            <div style={{ fontSize:13, color:'#666', marginTop:2 }}>
              {profile?.isVerified
                ? 'You are visible in search results. ✅'
                : 'Upload your ID proof below. Admin will verify within 24hrs.'}
            </div>
          </div>
        </div>

        {/* Services */}
        <div style={s.section}>
          <div style={s.sectionTitle}>Services & Pricing</div>
          
          <div style={s.serviceGrid}>
            {availableCategories.map(cat => (
              <button key={cat.name} onClick={() => toggleType(cat.name)}
                style={{ ...s.chip, ...(selectedTypes.includes(cat.name) ? s.chipActive : {}) }}>
                <span style={{ fontSize:22 }}>{cat.icon}</span>
                <span style={{ fontSize:12, fontWeight:600 }}>{cat.displayName}</span>
              </button>
            ))}
          </div>

          {selectedTypes.map(type => (
            <div key={type} style={s.subServiceBox}>
              <div style={{ fontFamily:'Cabinet Grotesk', fontSize:15, fontWeight:800, marginBottom:10, display:'flex', alignItems:'center', gap:6 }}>
                {availableCategories.find(c => c.name === type)?.icon || '🛠️'} {availableCategories.find(c => c.name === type)?.displayName || type}
              </div>

              {type === 'other' && (
                <div style={{ marginBottom:10 }}>
                  <label style={s.label}>What service do you provide? <span style={{color:'#FF4500'}}>*</span></label>
                  <input placeholder="e.g. AC Repair, Painting, Pest Control..."
                    value={customNames[type]||''}
                    onChange={e => setCustomNames(n => ({...n,[type]:e.target.value}))}
                    style={{ ...s.input, marginTop:4 }} />
                </div>
              )}

              <div style={{ fontSize:12, color:'#8A8A8A', marginBottom:8, fontWeight:600 }}>
                Toggle services and set prices <span style={{ color:'#aaa', fontWeight:400 }}>(optional — you can add later)</span>:
              </div>

              {(subServices[type]||[]).map((ss, idx) => (
                <div key={idx} style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                  <input type="checkbox" checked={ss.enabled}
                    onChange={() => toggleSubService(type, idx)}
                    style={{ width:16, height:16, accentColor:'#FF4500', flexShrink:0 }} />
                  <span style={{ flex:2, fontSize:13, color: ss.enabled?'#0D0D0D':'#aaa' }}>{ss.name}</span>
                  <input type="number" placeholder="₹" value={ss.price}
                    onChange={e => setSubServicePrice(type, idx, e.target.value)}
                    disabled={!ss.enabled}
                    style={{ ...s.input, width:72, padding:'8px 10px', fontSize:13, textAlign:'center', opacity:ss.enabled?1:0.4 }}
                    min={1} />
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Experience + Bio */}
        <div style={s.section}>
          <div style={s.sectionTitle}>About you</div>
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            <div>
              <label style={s.label}>Years of experience</label>
              <input type="number" value={experience} onChange={e => setExperience(e.target.value)}
                placeholder="e.g. 5" style={s.input} min={0} />
            </div>
            <div>
              <label style={s.label}>Bio</label>
              <textarea value={bio} onChange={e => setBio(e.target.value)} rows={3}
                placeholder="Tell customers about your experience and work..."
                style={{ ...s.input, resize:'vertical' }} />
            </div>
          </div>
        </div>

        {/* Location */}
        <div style={s.section}>
          <div style={s.sectionTitle}>Service location</div>
          <LocationPicker value={location} onChange={setLocation} placeholder="Where do you operate?" />
        </div>

        <button onClick={handleSave} className="btn-hover" style={s.btn} disabled={loading}>
          {loading ? 'Saving...' : 'Save profile →'}
        </button>

        {/* Document upload */}
        <div style={s.section}>
          <div style={s.sectionTitle}>Identity proof</div>
          {profile?.documents?.length > 0 && (
            <div style={{ marginBottom:16 }}>
              {profile.documents.map((doc, i) => (
                <div key={i} style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 14px', background:'#E8F5E9', borderRadius:10, marginBottom:8, fontSize:13, fontWeight:600, color:'#2E7D32' }}>
                  <span>✅</span> {doc.name} uploaded
                  <button onClick={() => setViewingDoc(doc)}
                    style={{ marginLeft:'auto', color:'#1565C0', fontSize:12, background:'none', border:'none', cursor:'pointer', fontWeight:700, padding:'4px 10px', borderRadius:100, transition:'background 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.background='#E3F2FD'}
                    onMouseLeave={e => e.currentTarget.style.background='none'}
                  >👁 View</button>
                </div>
              ))}
            </div>
          )}
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            <div>
              <label style={s.label}>Document type</label>
              <select value={docName} onChange={e => setDocName(e.target.value)} style={s.input}>
                {['Aadhar Card','PAN Card','Voter ID','Driving Licence','Passport'].map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <label style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:140, borderRadius:16, border:'2px dashed #EDEDED', cursor:'pointer', background:'#FAFAF8', gap:8, transition:'all 0.2s' }}
              onMouseOver={e => e.currentTarget.style.borderColor='#FF4500'}
              onMouseOut={e => e.currentTarget.style.borderColor='#EDEDED'}>
              {docPreview
                ? <img src={docPreview} alt="" style={{ maxHeight:120, maxWidth:'100%', borderRadius:8, objectFit:'cover' }} />
                : <><span style={{ fontSize:32 }}>📄</span><span style={{ fontSize:13, color:'#8A8A8A', fontWeight:500 }}>Upload {docName}</span><span style={{ fontSize:11, color:'#aaa' }}>JPG, PNG or PDF</span></>}
              <input type="file" accept="image/*,application/pdf" style={{ display:'none' }}
                onChange={e => { const f=e.target.files[0]; if(!f)return; setDocFile(f); const r=new FileReader(); r.onload=()=>setDocPreview(r.result); r.readAsDataURL(f); }} />
            </label>
            {docFile && (
              <button onClick={handleDocUpload} className="btn-hover" style={{ ...s.btn, background:'#2E7D32' }} disabled={uploading}>
                {uploading ? 'Uploading...' : 'Upload document →'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const s = {
  page:        { fontFamily:"'Satoshi',sans-serif", background:'#FAFAF8', minHeight:'100vh', paddingBottom:40 },
  header:      { display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', background:'#fff', borderBottom:'1px solid #EDEDED', position:'sticky', top:0, zIndex:10 },
  back:        { background:'none', border:'none', fontSize:14, cursor:'pointer', color:'#0D0D0D', fontFamily:'Satoshi', fontWeight:600 },
  body:        { padding:'16px', maxWidth:560, margin:'0 auto', display:'flex', flexDirection:'column', gap:20 },
  statusCard:  { display:'flex', gap:12, alignItems:'flex-start', borderRadius:16, padding:'16px' },
  section:     { background:'#fff', borderRadius:20, padding:'20px', border:'1px solid #EDEDED', display:'flex', flexDirection:'column', gap:12 },
  sectionTitle:{ fontFamily:'Cabinet Grotesk', fontSize:17, fontWeight:900, color:'#0D0D0D' },
  serviceGrid: { display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8 },
  chip:        { display:'flex', flexDirection:'column', alignItems:'center', gap:6, padding:'12px 8px', borderRadius:14, border:'1.5px solid #EDEDED', background:'#FAFAF8', cursor:'pointer', transition:'all 0.2s', fontFamily:'Satoshi' },
  chipActive:  { border:'1.5px solid #FF4500', background:'#fff5f2', color:'#FF4500' },
  label:       { fontSize:12, fontWeight:700, color:'#8A8A8A', display:'block', marginBottom:6 },
  input:       { width:'100%', padding:'13px 14px', borderRadius:12, border:'1.5px solid #EDEDED', fontSize:14, fontFamily:'Satoshi', outline:'none', background:'#fff', boxSizing:'border-box' },
  btn:         { width:'100%', padding:'16px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:15, fontWeight:700, cursor:'pointer', fontFamily:'Satoshi' },
  subServiceBox:{ background:'#FAFAF8', borderRadius:16, padding:16, border:'1px solid #EDEDED', marginTop: 12 },
};
