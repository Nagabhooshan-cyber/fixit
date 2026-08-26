import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { signInWithGoogle } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';
import LocationPicker from '../../components/common/LocationPicker';


export default function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [role, setRole] = useState('customer');
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState('');
  const [basic, setBasic] = useState({ name: '', email: '', password: '', phone: '' });

  // Provider data
  const [selectedTypes, setSelectedTypes] = useState([]); // ['plumber','electrician',...]
  const [subServices, setSubServices] = useState({}); // { plumber: [{name,price},...] }
  const [customNames, setCustomNames] = useState({}); // { other: 'AC Repair' }
  const [bio, setBio] = useState('');
  const [experience, setExperience] = useState('');
  const [location, setLocation] = useState(null);
  const [docFile, setDocFile] = useState(null);
  const [docName, setDocName] = useState('Aadhar Card');
  const [docPreview, setDocPreview] = useState(null);
  const [createdUser, setCreatedUser] = useState(null);

  const [availableCategories, setAvailableCategories] = useState([]);

  React.useEffect(() => {
    api.get('/services').then(res => setAvailableCategories(res.data.services)).catch(console.error);
  }, []);

  const handleBasicChange = e => setBasic({ ...basic, [e.target.name]: e.target.value });

  const toggleType = (type) => {
    setSelectedTypes(prev => {
      if (prev.includes(type)) {
        const next = prev.filter(t => t !== type);
        setSubServices(s => { const c = { ...s }; delete c[type]; return c; });
        return next;
      }
      // Initialize with empty sub-services list (provider adds custom ones)
      setSubServices(s => ({ ...s, [type]: [] }));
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

  // Build services array for API
  const buildServicesPayload = () => {
    return selectedTypes.map(type => ({
      type,
      customName: customNames[type] || undefined,
      subServices: (subServices[type] || [])
        .filter(ss => ss.enabled && ss.name && ss.price > 0)
        .map(ss => ({ name: ss.name, price: Number(ss.price) })),
    }));
  };

  const handleStep0 = async () => {
    if (!basic.name || !basic.email || !basic.password) return toast.error('Fill all required fields');
    if (basic.password.length < 6) return toast.error('Password must be at least 6 characters');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', { ...basic, role });
      if (role === 'customer') {
        login(data.token, data.user);
        toast.success('Account created! Check your email to verify. 🎉');
        navigate('/home');
      } else {
        setCreatedUser(data);
        localStorage.setItem('fixit_token', data.token);
        setStep(1);
        toast.success('Account created! Now set up your services.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally { setLoading(false); }
  };

  const handleStep1 = async () => {
    if (selectedTypes.length === 0) return toast.error('Select at least one service');
    if (!location) return toast.error('Please select your service location');
    const services = buildServicesPayload();
    // Sub-services are optional — provider can configure them in their profile later
    setLoading(true);
    try {
      await api.put('/providers/profile', {
        services, bio, experience,
        location: { type: 'Point', coordinates: [location.coords.lon, location.coords.lat], address: location.address },
      });
      setStep(2);
      toast.success('Services saved!');
    } catch { toast.error('Failed to save services'); }
    finally { setLoading(false); }
  };

  const handleStep2 = async (skip = false) => {
    if (skip) {
      login(createdUser.token, createdUser.user);
      toast.success('Profile created! Check email to verify. Await admin verification.');
      navigate('/provider/dashboard');
      return;
    }
    if (!docFile) return toast.error('Select a document to upload');
    setLoading(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result.split(',')[1];
        await api.post('/providers/upload-document', { documentName: docName, fileBase64: base64, mimeType: docFile.type });
        login(createdUser.token, createdUser.user);
        toast.success('ID uploaded! Admin will verify you soon.');
        navigate('/provider/dashboard');
      };
      reader.readAsDataURL(docFile);
    } catch { toast.error('Upload failed.'); }
    finally { setLoading(false); }
  };

  const handleGoogle = async () => {
    try {
      const result = await signInWithGoogle();
      const idToken = await result.user.getIdToken();
      const { data } = await api.post('/auth/google', { idToken, role, name: result.user.displayName, email: result.user.email });
      login(data.token, data.user);
      toast.success('Welcome to FixIt! 🎉');
      if (data.user.role === 'provider') navigate('/provider/dashboard');
      else navigate('/home');
    } catch (err) {
      toast.error('Google signup failed: ' + (err.code || err.message));
    }
  };

  const inp = (name, type, label, required) => (
    <div style={s.fieldWrap}>
      <label style={s.label}>{label}{required && <span style={{ color: '#FF4500' }}> *</span>}</label>
      <input name={name} type={type} placeholder={label}
        value={basic[name]} onChange={handleBasicChange}
        onFocus={() => setFocused(name)} onBlur={() => setFocused('')}
        style={{ ...s.input, ...(focused === name ? s.inputFocused : {}) }} />
    </div>
  );

  return (
    <div style={s.page} className="auth-page">
      {/* Left */}
      <div style={s.left} className="auth-left">
        <div className="blob-anim" style={{ position: 'absolute', width: 500, height: 500, background: 'radial-gradient(circle,rgba(255,255,255,0.1) 0%,transparent 70%)', top: '-20%', left: '-20%', pointerEvents: 'none' }} />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ fontFamily: 'Cabinet Grotesk', fontSize: 36, fontWeight: 900, color: '#fff', lineHeight: 1.1, letterSpacing: '-1.5px', marginBottom: 16 }}>
            {role === 'customer' ? 'Get help\ninstantly.' : 'Start earning\ntoday.'}
          </div>
          <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 15, lineHeight: 1.7, maxWidth: 260 }}>
            {role === 'customer' ? 'Trusted pros at your door. Fixed prices. Real-time tracking.' : 'Join 500+ professionals earning on FixIt across India.'}
          </p>
          {role === 'provider' && (
            <div style={{ marginTop: 32 }}>
              <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 12 }}>Setup progress</div>
              {['Basic Info', 'Your Services', 'Upload ID'].map((label, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <div style={{ width: 26, height: 26, borderRadius: '50%', background: step > i ? '#fff' : step === i ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: step > i ? '#FF4500' : '#fff', flexShrink: 0 }}>
                    {step > i ? '✓' : i + 1}
                  </div>
                  <div style={{ color: step >= i ? '#fff' : 'rgba(255,255,255,0.4)', fontSize: 14, fontWeight: step === i ? 700 : 400 }}>{label}</div>
                </div>
              ))}
            </div>
          )}
          <div className="float" style={{ fontSize: 56, marginTop: 32 }}>
            {step === 0 ? (role === 'customer' ? '🙋' : '👷') : step === 1 ? '🔧' : '🪪'}
          </div>
        </div>
        <div className="float-r" style={{ position: 'absolute', bottom: '10%', right: '5%', fontSize: 36, opacity: 0.25 }}>⚡</div>
      </div>

      {/* Right */}
      <div style={s.right} className="auth-right">
        <div className="slide-up auth-card" style={s.card}>
          <div style={s.logo} onClick={() => navigate('/')}>Fix<span style={{ color: '#FF4500' }}>It</span></div>

          {/* Step 0 */}
          {step === 0 && (
            <>
              <h2 style={s.title}>Create account</h2>
              <p style={s.sub}>Join thousands of users across India</p>
              <div style={s.roleRow}>
                {[['customer', '🙋 I need help'], ['provider', '🔧 I provide help']].map(([r, l]) => (
                  <button key={r} type="button" onClick={() => setRole(r)}
                    style={{ ...s.roleBtn, ...(role === r ? s.roleActive : {}) }}>{l}</button>
                ))}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {inp('name', 'text', 'Full name', true)}
                {inp('email', 'email', 'Email address', true)}
                {inp('phone', 'tel', 'Phone number', false)}
                {inp('password', 'password', 'Password (min 6 chars)', true)}
                <button onClick={handleStep0} className="btn-hover" style={s.btn} disabled={loading}>
                  {loading ? 'Creating...' : role === 'provider' ? 'Next: Services →' : 'Create account →'}
                </button>
              </div>
              <div style={s.divider}><div style={s.divLine} /><span style={s.divText}>or</span><div style={s.divLine} /></div>
              <button onClick={handleGoogle} style={s.socialBtn} className="card-hover">
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="G" width={18} />
                Continue with Google
              </button>
              <button onClick={() => navigate('/phone-login')} style={{ ...s.socialBtn, marginTop: 10 }} className="card-hover">
                📱 Continue with Phone OTP
              </button>
              <p style={s.footer}>Already have an account? <Link to="/login" style={{ color: '#FF4500', fontWeight: 700 }}>Log in</Link></p>
            </>
          )}

          {/* Step 1 — Services with sub-services */}
          {step === 1 && (
            <>
              <h2 style={s.title}>Your services</h2>
              <p style={s.sub}>Select services and add specific offerings with prices</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxHeight: '60vh', overflowY: 'auto', paddingRight: 4 }}>

                {/* Service type chips */}
                <div>
                  <label style={s.label}>Service categories <span style={{ color: '#FF4500' }}>*</span></label>
                  <div style={s.serviceGrid} className="auth-service-grid">
                    {availableCategories.map(cat => (
                      <button key={cat.name} type="button" onClick={() => toggleType(cat.name)}
                        style={{ ...s.chip, ...(selectedTypes.includes(cat.name) ? s.chipActive : {}) }}>
                        <span style={{ fontSize: 20 }}>{cat.icon}</span>
                        <span style={{ fontSize: 12, fontWeight: 600 }}>{cat.displayName}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sub-services for each selected type */}
                {selectedTypes.map(type => (
                  <div key={type} style={s.subServiceBox}>
                    <div style={{ fontFamily: 'Cabinet Grotesk', fontSize: 15, fontWeight: 800, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                      {availableCategories.find(c => c.name === type)?.icon || '🛠️'} {availableCategories.find(c => c.name === type)?.displayName || type}
                    </div>

                    {/* Custom name for "other" */}
                    {type === 'other' && (
                      <div style={{ marginBottom: 10 }}>
                        <label style={s.label}>What service do you provide? <span style={{ color: '#FF4500' }}>*</span></label>
                        <input placeholder="e.g. AC Repair, Painting, Pest Control..."
                          value={customNames[type] || ''}
                          onChange={e => setCustomNames(n => ({ ...n, [type]: e.target.value }))}
                          style={{ ...s.input, marginTop: 4 }} />
                      </div>
                    )}

                    <div style={{ fontSize: 12, color: '#8A8A8A', marginBottom: 8, fontWeight: 600 }}>
                      Toggle services you offer and set price (₹) per job/hour:
                    </div>

                    {(subServices[type] || []).map((ss, idx) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <input type="checkbox" checked={ss.enabled}
                          onChange={() => toggleSubService(type, idx)}
                          style={{ width: 16, height: 16, accentColor: '#FF4500', flexShrink: 0 }} />
                        {ss.custom ? (
                          <input placeholder="Service name" value={ss.name}
                            onChange={e => setCustomSubServiceName(type, idx, e.target.value)}
                            style={{ ...s.input, flex: 2, padding: '8px 10px', fontSize: 13 }} />
                        ) : (
                          <span style={{ flex: 2, fontSize: 13, color: ss.enabled ? '#0D0D0D' : '#aaa' }}>{ss.name}</span>
                        )}
                        <input type="number" placeholder="₹" value={ss.price}
                          onChange={e => setSubServicePrice(type, idx, e.target.value)}
                          disabled={!ss.enabled}
                          style={{ ...s.input, width: 72, padding: '8px 10px', fontSize: 13, textAlign: 'center', opacity: ss.enabled ? 1 : 0.4 }}
                          min={1} />
                      </div>
                    ))}
                    <button type="button" onClick={() => addCustomSubService(type)}
                      style={{ fontSize: 12, color: '#FF4500', fontWeight: 600, background: 'none', border: '1px dashed #FF4500', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', marginTop: 4 }}>
                      + Add custom service
                    </button>
                  </div>
                ))}

                {/* Experience + Bio */}
                <div style={{ display: 'flex', gap: 12 }}>
                  <div style={{ ...s.fieldWrap, flex: 1 }}>
                    <label style={s.label}>Experience (yrs)</label>
                    <input type="number" placeholder="3" value={experience} onChange={e => setExperience(e.target.value)} style={s.input} min={0} />
                  </div>
                </div>
                <div style={s.fieldWrap}>
                  <label style={s.label}>Bio (optional)</label>
                  <textarea rows={2} placeholder="Tell customers about yourself..." value={bio} onChange={e => setBio(e.target.value)} style={{ ...s.input, resize: 'vertical' }} />
                </div>
                <div>
                  <label style={{ ...s.label, display: 'block', marginBottom: 6 }}>Service location <span style={{ color: '#FF4500' }}>*</span></label>
                  <LocationPicker value={location} onChange={setLocation} placeholder="Select your service area" />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                <button onClick={() => setStep(0)} style={{ ...s.btn, background: '#f5f5f5', color: '#0D0D0D', flex: 0.4, border: '1.5px solid #EDEDED' }}>← Back</button>
                <button onClick={handleStep1} className="btn-hover" style={{ ...s.btn, flex: 1 }} disabled={loading}>
                  {loading ? 'Saving...' : 'Next: Upload ID →'}
                </button>
              </div>
            </>
          )}

          {/* Step 2 — Document upload */}
          {step === 2 && (
            <>
              <h2 style={s.title}>Upload ID proof</h2>
              <p style={s.sub}>Admin verifies your document before you appear in search results</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={s.fieldWrap}>
                  <label style={s.label}>Document type</label>
                  <select value={docName} onChange={e => setDocName(e.target.value)} style={s.input}>
                    {['Aadhar Card', 'PAN Card', 'Voter ID', 'Driving Licence', 'Passport'].map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 150, borderRadius: 16, border: '2px dashed #EDEDED', cursor: 'pointer', background: '#FAFAF8', gap: 8, transition: 'all 0.2s' }}
                  onMouseOver={e => e.currentTarget.style.borderColor = '#FF4500'}
                  onMouseOut={e => e.currentTarget.style.borderColor = '#EDEDED'}>
                  {docPreview
                    ? <img src={docPreview} alt="" style={{ maxHeight: 130, maxWidth: '100%', borderRadius: 8, objectFit: 'cover' }} />
                    : <><span style={{ fontSize: 32 }}>📄</span><span style={{ fontSize: 13, color: '#8A8A8A', fontWeight: 500 }}>Upload {docName}</span><span style={{ fontSize: 11, color: '#aaa' }}>JPG, PNG or PDF</span></>}
                  <input type="file" accept="image/*,application/pdf" style={{ display: 'none' }}
                    onChange={e => { const f = e.target.files[0]; if (!f) return; setDocFile(f); const r = new FileReader(); r.onload = () => setDocPreview(r.result); r.readAsDataURL(f); }} />
                </label>
                <div style={{ background: '#FFF8E1', borderRadius: 12, padding: '12px 14px', fontSize: 13, color: '#E65100' }}>
                  ⚠️ You will only appear in search results after admin verifies your document.
                </div>
                <button onClick={() => handleStep2(false)} className="btn-hover" style={s.btn} disabled={loading}>
                  {loading ? 'Uploading...' : 'Upload & Finish →'}
                </button>
                <button onClick={() => handleStep2(true)} style={{ ...s.btn, background: '#f5f5f5', color: '#8A8A8A', border: '1.5px solid #EDEDED' }}>
                  Skip for now (upload later from Profile)
                </button>
              </div>
            </>          )}

          {/* Return to Home */}
          <button onClick={() => navigate('/')} style={{ ...s.socialBtn, marginTop:20, background:'#FAFAF8', color:'#555', border:'none', fontSize:13 }}>
            ← Return to Home Page
          </button>

        </div>
      </div>
    </div>
  );
}

const s = {
  page: { display: 'flex', minHeight: '100vh', fontFamily: "'Satoshi',sans-serif" },
  left: { flex: 1, background: 'linear-gradient(145deg,#FF4500,#CC3700)', padding: '60px 40px', display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'relative', overflow: 'hidden' },
  right: { flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', background: '#FAFAF8', overflowY: 'auto' },
  card: { width: '100%', maxWidth: 480, background: '#fff', borderRadius: 24, padding: '40px 36px', boxShadow: '0 8px 48px rgba(0,0,0,0.08)', margin: '24px 0' },
  logo: { fontFamily: 'Cabinet Grotesk', fontSize: 26, fontWeight: 900, marginBottom: 28, cursor: 'pointer' },
  title: { fontFamily: 'Cabinet Grotesk', fontSize: 26, fontWeight: 900, letterSpacing: '-0.5px', margin: '0 0 6px' },
  sub: { color: '#8A8A8A', fontSize: 14, marginBottom: 20, lineHeight: 1.5 },
  roleRow: { display: 'flex', gap: 8, marginBottom: 18 },
  roleBtn: { flex: 1, padding: '10px 8px', borderRadius: 12, border: '1.5px solid #EDEDED', background: '#FAFAF8', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'Satoshi', transition: 'all 0.2s' },
  roleActive: { border: '1.5px solid #FF4500', background: '#fff5f2', color: '#FF4500' },
  fieldWrap: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: 600, color: '#3A3A3A' },
  input: { padding: '13px 14px', borderRadius: 12, border: '1.5px solid #EDEDED', fontSize: 14, fontFamily: 'Satoshi', outline: 'none', transition: 'all 0.2s', background: '#FAFAF8', width: '100%', boxSizing: 'border-box', color: '#0D0D0D' },
  inputFocused: { borderColor: '#FF4500', background: '#fff', boxShadow: '0 0 0 3px rgba(255,69,0,0.1)' },
  btn: { padding: '14px', borderRadius: 100, border: 'none', background: '#FF4500', color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'Satoshi', width: '100%' },
  divider: { display: 'flex', alignItems: 'center', gap: 10, margin: '16px 0' },
  divLine: { flex: 1, height: 1, background: '#EDEDED' },
  divText: { color: '#aaa', fontSize: 12 },
  socialBtn: { width: '100%', padding: 13, borderRadius: 14, border: '1.5px solid #EDEDED', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'Satoshi', transition: 'all 0.2s' },
  footer: { textAlign: 'center', marginTop: 16, color: '#8A8A8A', fontSize: 13 },
  serviceGrid: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginTop: 8 },
  chip: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, padding: '12px 6px', borderRadius: 12, border: '1.5px solid #EDEDED', background: '#FAFAF8', cursor: 'pointer', transition: 'all 0.2s', fontFamily: 'Satoshi' },
  chipActive: { border: '1.5px solid #FF4500', background: '#fff5f2', color: '#FF4500' },
  subServiceBox: { background: '#FAFAF8', borderRadius: 16, padding: 16, border: '1px solid #EDEDED' },
};
