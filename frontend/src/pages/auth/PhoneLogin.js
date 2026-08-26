import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { setupRecaptcha, sendOtp } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function PhoneLogin() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [step,    setStep]    = useState('phone');
  const [phone,   setPhone]   = useState('');
  const [otp,     setOtp]     = useState(['','','','','','']);
  const [loading, setLoading] = useState(false);
  const confirmRef = useRef(null);
  const otpRefs    = useRef([]);

  // Cleanup reCAPTCHA when component unmounts
  useEffect(() => {
    return () => {
      if (window.recaptchaVerifier) {
        try { window.recaptchaVerifier.clear(); } catch {}
        window.recaptchaVerifier = null;
      }
    };
  }, []);

  const handleSendOtp = async () => {
    if (phone.length < 10) return toast.error('Enter a valid 10-digit number');
    setLoading(true);
    try {
      // setupRecaptcha clears any existing one before creating new
      const recaptcha = setupRecaptcha('recaptcha-container');
      await recaptcha.render(); // render explicitly before use
      const result = await sendOtp(`+91${phone}`, recaptcha);
      confirmRef.current = result;
      setStep('otp');
      toast.success(`OTP sent to +91 ${phone}`);
    } catch (err) {
      console.error('OTP error:', err);
      // Clear on error so next attempt starts fresh
      if (window.recaptchaVerifier) {
        try { window.recaptchaVerifier.clear(); } catch {}
        window.recaptchaVerifier = null;
      }
      const msg = err.code === 'auth/invalid-phone-number'
        ? 'Invalid phone number format'
        : err.code === 'auth/too-many-requests'
        ? 'Too many attempts. Wait a few minutes.'
        : err.code === 'auth/operation-not-allowed'
        ? 'Phone auth not enabled in Firebase Console'
        : err.message || 'Failed to send OTP';
      toast.error(msg);
    } finally { setLoading(false); }
  };

  const handleOtpChange = (i, val) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...otp];
    next[i] = val;
    setOtp(next);
    if (val && i < 5) otpRefs.current[i + 1]?.focus();
    if (!val && i > 0) otpRefs.current[i - 1]?.focus();
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length !== 6) return toast.error('Enter all 6 digits');
    setLoading(true);
    try {
      const result  = await confirmRef.current.confirm(code);
      const idToken = await result.user.getIdToken();
      const { data } = await api.post('/auth/firebase', { idToken, phone: `+91${phone}` });
      login(data.token, data.user);
      toast.success('Logged in successfully!');
      if (data.user.role === 'provider') navigate('/provider/dashboard');
      else navigate('/home');
    } catch (err) {
      const msg = err.code === 'auth/invalid-verification-code'
        ? 'Wrong OTP. Please try again.'
        : err.code === 'auth/code-expired'
        ? 'OTP expired. Go back and resend.'
        : 'Verification failed. Try again.';
      toast.error(msg);
      setOtp(['','','','','','']);
      otpRefs.current[0]?.focus();
    } finally { setLoading(false); }
  };

  const handleResend = () => {
    setStep('phone');
    setOtp(['','','','','','']);
    confirmRef.current = null;
  };

  return (
    <div style={s.page}>
      {/* This div is where Firebase invisibly mounts reCAPTCHA */}
      <div id="recaptcha-container" style={{ position:'absolute', bottom:0, opacity:0, pointerEvents:'none' }} />

      <div className="blob-anim" style={{ position:'fixed', width:500, height:500, background:'radial-gradient(circle,rgba(255,69,0,0.07) 0%,transparent 70%)', top:'-10%', right:'-10%', pointerEvents:'none' }} />

      <div className="slide-up" style={s.card}>
        <div style={s.logo} onClick={() => navigate('/')}>
          Fix<span style={{ color:'#FF4500' }}>It</span>
        </div>

        {step === 'phone' ? (
          <>
            <div style={s.iconWrap}>
              <div className="float" style={{ fontSize:52 }}>📱</div>
            </div>
            <h2 style={s.title}>Phone login</h2>
            <p style={s.sub}>Enter your Indian mobile number. We'll send a one-time password.</p>

            <div style={s.phoneBox}>
              <div style={s.cc}>🇮🇳 +91</div>
              <input
                type="tel"
                placeholder="10-digit number"
                value={phone}
                onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
                maxLength={10}
                style={s.phoneInput}
                onKeyDown={e => e.key === 'Enter' && phone.length === 10 && handleSendOtp()}
                autoFocus
              />
            </div>

            {phone.length === 10 && (
              <div style={{ fontSize:13, color:'#8A8A8A', marginBottom:12, textAlign:'center' }}>
                Sending to: <strong>+91 {phone}</strong>
              </div>
            )}

            <button
              onClick={handleSendOtp}
              className="btn-hover"
              style={{ ...s.btn, opacity: phone.length < 10 ? 0.5 : 1, cursor: phone.length < 10 ? 'not-allowed' : 'pointer' }}
              disabled={loading || phone.length < 10}
            >
              {loading ? (
                <span style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
                  <span style={s.spinner} /> Sending OTP...
                </span>
              ) : 'Send OTP →'}
            </button>

            <div style={{ marginTop:16, padding:'12px 16px', background:'#FFF8E1', borderRadius:12, fontSize:12, color:'#E65100' }}>
              ⚠️ Make sure <strong>Phone Authentication</strong> is enabled in Firebase Console → Authentication → Sign-in method
            </div>
          </>
        ) : (
          <>
            <div style={s.iconWrap}>
              <div className="pulse-anim" style={{ width:64, height:64, borderRadius:'50%', background:'linear-gradient(135deg,#FF4500,#FF8C00)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:28 }}>
                ✉️
              </div>
            </div>
            <h2 style={s.title}>Enter OTP</h2>
            <p style={s.sub}>6-digit code sent to <strong>+91 {phone}</strong></p>

            <div style={s.otpRow}>
              {otp.map((d, i) => (
                <input
                  key={i}
                  ref={el => otpRefs.current[i] = el}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={d}
                  onChange={e => handleOtpChange(i, e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Backspace' && !d && i > 0) otpRefs.current[i-1]?.focus();
                    if (e.key === 'Enter' && otp.join('').length === 6) handleVerify();
                  }}
                  style={{ ...s.otpBox, ...(d ? s.otpFilled : {}) }}
                  autoFocus={i === 0}
                />
              ))}
            </div>

            <button
              onClick={handleVerify}
              className="btn-hover"
              style={{ ...s.btn, opacity: otp.join('').length < 6 ? 0.5 : 1, cursor: otp.join('').length < 6 ? 'not-allowed' : 'pointer' }}
              disabled={loading || otp.join('').length < 6}
            >
              {loading ? (
                <span style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
                  <span style={s.spinner} /> Verifying...
                </span>
              ) : 'Verify OTP →'}
            </button>

            <div style={{ display:'flex', gap:10, marginTop:10 }}>
              <button onClick={handleResend} style={{ ...s.backBtn, flex:1 }}>
                ← Change number
              </button>
              <button onClick={handleSendOtp} style={{ ...s.backBtn, flex:1, color:'#FF4500', borderColor:'#FF4500' }} disabled={loading}>
                Resend OTP
              </button>
            </div>
          </>
        )}

        <p style={s.footer}>
          <Link to="/login" style={{ color:'#FF4500', fontWeight:600 }}>← Back to login</Link>
        </p>
      </div>
    </div>
  );
}

const s = {
  page:       { minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#FAFAF8', fontFamily:"'Satoshi',sans-serif", padding:24, position:'relative', overflow:'hidden' },
  card:       { width:'100%', maxWidth:400, background:'#fff', borderRadius:28, padding:'44px 36px', boxShadow:'0 16px 64px rgba(0,0,0,0.1)', position:'relative', zIndex:1 },
  logo:       { fontFamily:'Cabinet Grotesk', fontSize:26, fontWeight:900, marginBottom:28, cursor:'pointer' },
  iconWrap:   { display:'flex', justifyContent:'center', marginBottom:16 },
  title:      { fontFamily:'Cabinet Grotesk', fontSize:28, fontWeight:900, textAlign:'center', margin:'0 0 8px', letterSpacing:'-0.5px' },
  sub:        { color:'#8A8A8A', fontSize:14, textAlign:'center', lineHeight:1.6, marginBottom:24 },
  phoneBox:   { display:'flex', border:'1.5px solid #EDEDED', borderRadius:14, overflow:'hidden', marginBottom:14, transition:'all 0.2s' },
  cc:         { display:'flex', alignItems:'center', gap:6, padding:'0 14px', background:'#FAFAF8', borderRight:'1px solid #EDEDED', fontSize:14, fontWeight:600, whiteSpace:'nowrap', color:'#3A3A3A' },
  phoneInput: { flex:1, padding:'16px', border:'none', fontSize:16, fontFamily:'Satoshi', outline:'none', background:'transparent', color:'#0D0D0D' },
  btn:        { width:'100%', padding:'16px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:15, fontWeight:700, cursor:'pointer', fontFamily:'Satoshi', transition:'all 0.2s' },
  backBtn:    { padding:'13px', borderRadius:100, border:'1.5px solid #EDEDED', background:'#fff', fontSize:13, cursor:'pointer', fontFamily:'Satoshi', fontWeight:500, color:'#8A8A8A' },
  otpRow:     { display:'flex', gap:8, justifyContent:'center', marginBottom:20 },
  otpBox:     { width:46, height:56, borderRadius:12, border:'1.5px solid #EDEDED', textAlign:'center', fontSize:22, fontWeight:700, fontFamily:'Cabinet Grotesk', outline:'none', transition:'all 0.2s', background:'#FAFAF8', color:'#0D0D0D' },
  otpFilled:  { border:'1.5px solid #FF4500', background:'#fff5f2', color:'#FF4500', boxShadow:'0 0 0 3px rgba(255,69,0,0.1)' },
  footer:     { textAlign:'center', marginTop:20, color:'#8A8A8A', fontSize:13 },
  spinner:    { width:16, height:16, border:'2px solid rgba(255,255,255,0.3)', borderTop:'2px solid #fff', borderRadius:'50%', animation:'spin-slow 0.7s linear infinite', display:'inline-block' },
};
