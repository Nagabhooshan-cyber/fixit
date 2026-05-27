import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function ResetPassword() {
  const { token }  = useParams();
  const navigate   = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm,  setConfirm]  = useState('');
  const [loading,  setLoading]  = useState(false);
  const [done,     setDone]     = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    if (password.length < 6) return toast.error('Password must be at least 6 characters');
    if (password !== confirm)  return toast.error('Passwords do not match');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', { token, newPassword: password });
      setDone(true);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed. Link may be expired.');
    } finally { setLoading(false); }
  };

  return (
    <div style={s.page}>
      <div className="blob-anim" style={{ position:'fixed', width:500, height:500, background:'radial-gradient(circle,rgba(255,69,0,0.07) 0%,transparent 70%)', top:'-10%', right:'-10%', pointerEvents:'none' }} />
      <div className="slide-up" style={s.card}>
        <div style={s.logo} onClick={() => navigate('/')}>Fix<span style={{color:'#FF4500'}}>It</span></div>

        {done ? (
          <>
            <div style={{ fontSize:56, textAlign:'center', marginBottom:16 }}>🎉</div>
            <h2 style={s.title}>Password Reset!</h2>
            <p style={s.sub}>Your password has been updated successfully.</p>
            <button onClick={() => navigate('/login')} className="btn-hover" style={s.btn}>Go to Login →</button>
          </>
        ) : (
          <>
            <div style={{ fontSize:48, textAlign:'center', marginBottom:16 }}>🔐</div>
            <h2 style={s.title}>Set new password</h2>
            <p style={s.sub}>Enter your new password below.</p>
            <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:14 }}>
              <div style={s.fieldWrap}>
                <label style={s.label}>New password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="Min 6 characters" style={s.input} required minLength={6} />
              </div>
              <div style={s.fieldWrap}>
                <label style={s.label}>Confirm password</label>
                <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)}
                  placeholder="Repeat password" style={s.input} required />
              </div>
              <button type="submit" className="btn-hover" style={s.btn} disabled={loading}>
                {loading ? 'Resetting...' : 'Reset password →'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

const s = {
  page:      { minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#FAFAF8', fontFamily:"'Satoshi',sans-serif", padding:24, position:'relative' },
  card:      { width:'100%', maxWidth:400, background:'#fff', borderRadius:24, padding:'48px 36px', boxShadow:'0 8px 48px rgba(0,0,0,0.08)', position:'relative', zIndex:1 },
  logo:      { fontFamily:'Cabinet Grotesk', fontSize:26, fontWeight:900, marginBottom:28, cursor:'pointer', display:'block' },
  title:     { fontFamily:'Cabinet Grotesk', fontSize:26, fontWeight:900, letterSpacing:'-0.5px', margin:'0 0 8px', textAlign:'center' },
  sub:       { color:'#8A8A8A', fontSize:14, marginBottom:24, lineHeight:1.6, textAlign:'center' },
  fieldWrap: { display:'flex', flexDirection:'column', gap:6 },
  label:     { fontSize:13, fontWeight:600, color:'#3A3A3A' },
  input:     { padding:'14px 16px', borderRadius:12, border:'1.5px solid #EDEDED', fontSize:15, fontFamily:'Satoshi', outline:'none', background:'#FAFAF8' },
  btn:       { padding:'15px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:15, fontWeight:700, cursor:'pointer', width:'100%' },
};
