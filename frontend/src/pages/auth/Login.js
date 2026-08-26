import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { signInWithGoogle, auth } from '../../services/firebase';
import { signOut } from 'firebase/auth';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function Login() {
  const navigate = useNavigate();
  const { user, loading: authLoading, login } = useAuth();
  const [form,          setForm]          = useState({ email:'', password:'' });
  const [loading,       setLoading]       = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [focused,       setFocused]       = useState('');
  const [showForgot,    setShowForgot]    = useState(false);
  const [forgotEmail,   setForgotEmail]   = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSent,    setForgotSent]    = useState(false);
  const [forgotError,   setForgotError]   = useState('');

  useEffect(() => {
    if (!authLoading && user) {
      if (user.role === 'admin')         navigate('/admin', { replace: true });
      else if (user.role === 'provider') navigate('/provider/dashboard', { replace: true });
      else                               navigate('/home', { replace: true });
    }
  }, [user, authLoading, navigate]);

  const redirectByRole = (role) => {
    if (role === 'admin')         navigate('/admin');
    else if (role === 'provider') navigate('/provider/dashboard');
    else                          navigate('/home');
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', form);
      login(data.token, data.user);
      toast.success(`Welcome back, ${data.user.name}!`);
      redirectByRole(data.user.role);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid email or password');
    } finally { setLoading(false); }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    try {
      const result  = await signInWithGoogle();
      const idToken = await result.user.getIdToken();
      const { data } = await api.post('/auth/google', {
        idToken, name: result.user.displayName,
        email: result.user.email, picture: result.user.photoURL,
      });
      login(data.token, data.user);
      toast.success(data.message || `Welcome, ${data.user.name}!`);
      redirectByRole(data.user.role);
    } catch (err) {
      if (auth) try { await signOut(auth); } catch (_) {}
      const msgs = {
        'auth/popup-closed-by-user':   'Login cancelled',
        'auth/popup-blocked':          'Popup blocked — allow popups for this site',
        'auth/unauthorized-domain':    'Add localhost to Firebase authorized domains',
        'auth/operation-not-allowed':  'Enable Google sign-in in Firebase Console',
      };
      toast.error(msgs[err.code] || err.response?.data?.message || 'Google login failed');
    } finally { setGoogleLoading(false); }
  };

  const handleForgot = async () => {
    setForgotError('');
    if (!forgotEmail) return setForgotError('Enter your email address');
    setForgotLoading(true);
    try {
      // Backend checks if email exists and sends real reset email
      await api.post('/auth/forgot-password', { email: forgotEmail });
      setForgotSent(true);
    } catch (err) {
      if (err.response?.status === 404) {
        setForgotError('Email not registered.');
      } else {
        setForgotError(err.response?.data?.message || 'Something went wrong. Try again.');
      }
    } finally { setForgotLoading(false); }
  };

  return (
    <div style={s.page} className="auth-page">
      {/* Left panel */}
      <div style={s.left} className="auth-left">
        <div className="blob-anim" style={{ position:'absolute', width:400, height:400, background:'radial-gradient(circle,rgba(255,255,255,0.15) 0%,transparent 70%)', top:'5%', right:'-10%', pointerEvents:'none' }} />
        <div style={{ position:'relative', zIndex:1 }}>
          <div className="float" style={{ fontSize:64, marginBottom:24 }}>🔧</div>
          <div style={{ fontFamily:'Cabinet Grotesk', fontSize:36, fontWeight:900, color:'#fff', lineHeight:1.1, letterSpacing:'-1px' }}>
            Fix anything,<br/>fast.
          </div>
          <p style={{ color:'rgba(255,255,255,0.75)', marginTop:16, fontSize:15, lineHeight:1.7 }}>
            500+ verified professionals across India ready to help you today.
          </p>
          <div style={{ display:'flex', gap:10, marginTop:28, flexWrap:'wrap' }}>
            {['🔧 Plumber','⚡ Electrician','🪚 Carpenter','🧹 Cleaner'].map(item => (
              <span key={item} style={{ background:'rgba(255,255,255,0.18)', color:'#fff', padding:'7px 14px', borderRadius:100, fontSize:13, fontWeight:600 }}>{item}</span>
            ))}
          </div>
        </div>
        <div className="float-r" style={{ position:'absolute', bottom:'15%', left:'10%', fontSize:40, opacity:0.35 }}>⚡</div>
        <div className="float-2" style={{ position:'absolute', top:'35%', right:'8%', fontSize:32, opacity:0.25 }}>🪚</div>
      </div>

      {/* Right panel */}
      <div style={s.right} className="auth-right">
        <div className="slide-up auth-card" style={s.card}>
          <div style={s.logo} onClick={() => navigate('/')}>Fix<span style={{color:'#FF4500'}}>It</span></div>

          {!showForgot ? (
            <>
              <h2 style={s.title}>Welcome back</h2>
              <p style={s.sub}>Sign in to your account</p>

              <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:14 }}>
                <div style={s.fieldWrap}>
                  <label style={s.label}>Email</label>
                  <input name="email" type="email" placeholder="you@example.com"
                    value={form.email} onChange={e => setForm({...form, email:e.target.value})}
                    onFocus={() => setFocused('email')} onBlur={() => setFocused('')}
                    style={{ ...s.input, ...(focused==='email' ? s.inputFocused : {}) }} required />
                </div>
                <div style={s.fieldWrap}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <label style={s.label}>Password</label>
                    <button type="button" onClick={() => setShowForgot(true)}
                      style={{ background:'none', border:'none', color:'#FF4500', fontSize:12, fontWeight:600, cursor:'pointer', padding:0 }}>
                      Forgot password?
                    </button>
                  </div>
                  <input name="password" type="password" placeholder="••••••••"
                    value={form.password} onChange={e => setForm({...form, password:e.target.value})}
                    onFocus={() => setFocused('pass')} onBlur={() => setFocused('')}
                    style={{ ...s.input, ...(focused==='pass' ? s.inputFocused : {}) }} required />
                </div>
                <button type="submit" className="btn-hover" style={s.btn} disabled={loading}>
                  {loading ? 'Signing in...' : 'Sign in →'}
                </button>
              </form>

              <div style={s.divider}><div style={s.divLine}/><span style={s.divText}>or continue with</span><div style={s.divLine}/></div>

              <button onClick={handleGoogle} disabled={googleLoading} style={s.socialBtn} className="card-hover">
                {googleLoading
                  ? <><span style={s.spinnerDark} /> Connecting...</>
                  : <><img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="G" width={18}/> Continue with Google</>}
              </button>
              <button onClick={() => navigate('/phone-login')} style={{...s.socialBtn, marginTop:10}} className="card-hover">
                📱 Continue with Phone OTP
              </button>

              <p style={s.footer}>
                No account? <Link to="/register" style={{color:'#FF4500', fontWeight:700}}>Sign up free</Link>
              </p>

              {/* Admin link at bottom */}
              <div style={s.adminLink} onClick={() => {
                toast('Please enter your admin credentials');
                document.querySelector('input[name="email"]')?.focus();
              }}>
                🛡️ Admin login
              </div>

              {/* Return to Home */}
              <button onClick={() => navigate('/')} style={{ ...s.socialBtn, marginTop:10, background:'#FAFAF8', color:'#555', border:'none', fontSize:13 }}>
                ← Return to Home Page
              </button>
            </>
          ) : (
            <>
              <button onClick={() => { setShowForgot(false); setForgotSent(false); setForgotError(''); }}
                style={{ background:'none', border:'none', color:'#8A8A8A', fontSize:14, cursor:'pointer', padding:0, marginBottom:20, fontFamily:'Satoshi' }}>
                ← Back to login
              </button>
              <h2 style={s.title}>Reset password</h2>
              <p style={s.sub}>Enter your registered email and we'll send a reset link.</p>

              {forgotSent ? (
                <div style={{ background:'#E8F5E9', borderRadius:16, padding:'24px 20px', textAlign:'center' }}>
                  <div style={{ fontSize:40, marginBottom:10 }}>✅</div>
                  <div style={{ fontFamily:'Cabinet Grotesk', fontSize:18, fontWeight:900, color:'#1B5E20', marginBottom:8 }}>Reset link sent!</div>
                  <p style={{ color:'#2E7D32', fontSize:14, lineHeight:1.6 }}>
                    Check your inbox at <strong>{forgotEmail}</strong>. The link expires in 10 minutes.
                  </p>
                  <button onClick={() => { setShowForgot(false); setForgotSent(false); }}
                    style={{ marginTop:16, padding:'12px 24px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:14, fontWeight:700, cursor:'pointer' }}>
                    Back to login
                  </button>
                </div>
              ) : (
                <>
                  <div style={s.fieldWrap}>
                    <label style={s.label}>Email address</label>
                    <input type="email" placeholder="you@example.com"
                      value={forgotEmail} onChange={e => { setForgotEmail(e.target.value); setForgotError(''); }}
                      onFocus={() => setFocused('forgot')} onBlur={() => setFocused('')}
                      style={{ ...s.input, ...(focused==='forgot' ? s.inputFocused : {}), ...(forgotError ? { borderColor:'#FF1744' } : {}) }}
                      onKeyDown={e => e.key==='Enter' && handleForgot()} />
                    {forgotError && <div style={{ color:'#FF1744', fontSize:12, marginTop:4 }}>{forgotError}</div>}
                  </div>
                  <button onClick={handleForgot} className="btn-hover" style={{ ...s.btn, marginTop:14 }} disabled={forgotLoading}>
                    {forgotLoading ? 'Checking...' : 'Send reset link →'}
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const s = {
  page:        { display:'flex', minHeight:'100vh', fontFamily:"'Satoshi',sans-serif" },
  left:        { flex:1, background:'linear-gradient(145deg,#FF4500,#CC3700)', padding:'60px 48px', display:'flex', flexDirection:'column', justifyContent:'center', position:'relative', overflow:'hidden' },
  right:       { flex:1, display:'flex', alignItems:'center', justifyContent:'center', padding:'24px', background:'#FAFAF8', overflowY:'auto' },
  card:        { width:'100%', maxWidth:420, background:'#fff', borderRadius:24, padding:'48px 40px', boxShadow:'0 8px 48px rgba(0,0,0,0.08)' },
  logo:        { fontFamily:'Cabinet Grotesk', fontSize:28, fontWeight:900, color:'#0D0D0D', marginBottom:32, cursor:'pointer', letterSpacing:'-0.5px' },
  title:       { fontFamily:'Cabinet Grotesk', fontSize:30, fontWeight:900, letterSpacing:'-0.5px', margin:'0 0 6px' },
  sub:         { color:'#8A8A8A', fontSize:15, marginBottom:28 },
  fieldWrap:   { display:'flex', flexDirection:'column', gap:6 },
  label:       { fontSize:13, fontWeight:600, color:'#3A3A3A' },
  input:       { padding:'14px 16px', borderRadius:12, border:'1.5px solid #EDEDED', fontSize:15, fontFamily:'Satoshi', outline:'none', transition:'all 0.2s', background:'#FAFAF8', color:'#0D0D0D' },
  inputFocused:{ borderColor:'#FF4500', background:'#fff', boxShadow:'0 0 0 3px rgba(255,69,0,0.1)' },
  btn:         { padding:'16px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:16, fontWeight:700, cursor:'pointer', fontFamily:'Satoshi', transition:'all 0.2s' },
  divider:     { display:'flex', alignItems:'center', gap:10, margin:'20px 0' },
  divLine:     { flex:1, height:1, background:'#EDEDED' },
  divText:     { color:'#aaa', fontSize:12, whiteSpace:'nowrap' },
  socialBtn:   { width:'100%', padding:14, borderRadius:14, border:'1.5px solid #EDEDED', background:'#fff', display:'flex', alignItems:'center', justifyContent:'center', gap:10, fontSize:15, fontWeight:600, cursor:'pointer', fontFamily:'Satoshi', transition:'all 0.2s', color:'#0D0D0D' },
  footer:      { textAlign:'center', marginTop:20, color:'#8A8A8A', fontSize:14 },
  spinnerDark: { width:16, height:16, border:'2px solid #EDEDED', borderTop:'2px solid #FF4500', borderRadius:'50%', animation:'spin-slow 0.7s linear infinite', display:'inline-block' },
  adminLink:   { textAlign:'center', marginTop:20, color:'#aaa', fontSize:12, cursor:'pointer', padding:'10px', borderRadius:8, transition:'all 0.2s', borderTop:'1px solid #f5f5f5', paddingTop:16 },
};
