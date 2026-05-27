import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';

export default function VerifyEmail() {
  const { token }  = useParams();
  const navigate   = useNavigate();
  const [status,   setStatus]  = useState('loading'); // loading | success | error
  const [message,  setMessage] = useState('');

  useEffect(() => {
    const verify = async () => {
      try {
        const { data } = await api.get(`/auth/verify-email/${token}`);
        setStatus('success');
        setMessage(data.message);
      } catch (err) {
        setStatus('error');
        setMessage(err.response?.data?.message || 'Verification failed.');
      }
    };
    verify();
  }, [token]);

  return (
    <div style={s.page}>
      <div className="blob-anim" style={{ position:'fixed', width:500, height:500, background:'radial-gradient(circle,rgba(255,69,0,0.07) 0%,transparent 70%)', top:'-10%', right:'-10%', pointerEvents:'none' }} />
      <div className="slide-up" style={s.card}>
        <div style={s.logo} onClick={() => navigate('/')}>Fix<span style={{color:'#FF4500'}}>It</span></div>

        {status === 'loading' && (
          <>
            <div style={{ fontSize:52, textAlign:'center', marginBottom:16, animation:'float 1.5s ease-in-out infinite' }}>⏳</div>
            <h2 style={s.title}>Verifying your email...</h2>
            <p style={s.sub}>Please wait a moment.</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div style={{ fontSize:64, textAlign:'center', marginBottom:16 }}>✅</div>
            <h2 style={{ ...s.title, color:'#1B5E20' }}>Verification successful!</h2>
            <p style={s.sub}>{message}</p>
            <div style={{ background:'#E8F5E9', borderRadius:16, padding:'16px 20px', marginBottom:24, fontSize:14, color:'#2E7D32', textAlign:'center', lineHeight:1.7 }}>
              Your account is now active. Please click the button below to log in.
            </div>
            <button onClick={() => navigate('/login')} className="btn-hover" style={s.btn}>
              Go to Login →
            </button>
          </>
        )}

        {status === 'error' && (
          <>
            <div style={{ fontSize:64, textAlign:'center', marginBottom:16 }}>❌</div>
            <h2 style={{ ...s.title, color:'#B71C1C' }}>Verification Failed</h2>
            <p style={s.sub}>{message}</p>
            <div style={{ background:'#FFEBEE', borderRadius:16, padding:'16px 20px', marginBottom:24, fontSize:14, color:'#C62828', textAlign:'center', lineHeight:1.7 }}>
              The link may be expired or already used. Try registering again or contact support.
            </div>
            <button onClick={() => navigate('/register')} style={s.btn}>Register again</button>
            <button onClick={() => navigate('/login')} style={{ ...s.btn, background:'#f5f5f5', color:'#0D0D0D', marginTop:10 }}>Back to login</button>
          </>
        )}
      </div>
    </div>
  );
}

const s = {
  page:  { minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#FAFAF8', fontFamily:"'Satoshi',sans-serif", padding:24, position:'relative' },
  card:  { width:'100%', maxWidth:420, background:'#fff', borderRadius:24, padding:'48px 40px', boxShadow:'0 8px 48px rgba(0,0,0,0.08)', position:'relative', zIndex:1, textAlign:'center' },
  logo:  { fontFamily:'Cabinet Grotesk', fontSize:26, fontWeight:900, marginBottom:32, cursor:'pointer', display:'inline-block' },
  title: { fontFamily:'Cabinet Grotesk', fontSize:26, fontWeight:900, letterSpacing:'-0.5px', margin:'0 0 8px' },
  sub:   { color:'#8A8A8A', fontSize:15, marginBottom:24, lineHeight:1.6 },
  btn:   { width:'100%', padding:'15px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:15, fontWeight:700, cursor:'pointer', display:'block' },
};
