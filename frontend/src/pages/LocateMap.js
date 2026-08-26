import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function LocateMap() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    
    // Fetch settings
    api.get('/settings').then(({ data }) => setSettings(data.settings)).catch(console.error);

    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div style={{ fontFamily:"'Satoshi',sans-serif", background:'#FAFAF8', color:'#0D0D0D', minHeight:'100vh', display:'flex', flexDirection:'column' }}>
      {/* Sticky nav */}
      <nav className="landing-nav" style={{
        position:'fixed', top:0, left:0, right:0, zIndex:100,
        padding:'0 48px', height:68,
        display:'flex', alignItems:'center', justifyContent:'space-between',
        background: scrolled ? 'rgba(250,250,248,0.92)' : 'transparent',
        backdropFilter: scrolled ? 'blur(16px)' : 'none',
        borderBottom: scrolled ? '1px solid #EDEDED' : 'none',
        transition:'all 0.4s ease',
      }}>
        <div style={{ fontFamily:'Cabinet Grotesk', fontSize:26, fontWeight:900, letterSpacing:'-0.5px', cursor:'pointer' }} onClick={() => navigate('/')}>
          Fix<span style={{ color:'#FF4500' }}>It</span>
        </div>
        <div style={{ display:'flex', gap:12, flexShrink:0 }}>
          <button onClick={() => navigate('/contact')} style={{
            padding:'10px 24px', borderRadius:100, border:'1.5px solid #0D0D0D',
            background:'transparent', fontFamily:'Satoshi', fontSize:14, fontWeight:600, cursor:'pointer',
            transition:'all 0.2s', flexShrink:0
          }}
            onMouseOver={e => { e.currentTarget.style.background='#0D0D0D'; e.currentTarget.style.color='#fff'; }}
            onMouseOut={e => { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#0D0D0D'; }}
          >← Contact <span className="hide-on-mobile">Support</span></button>
          
          <button onClick={() => navigate('/')} className="btn-hover" style={{
            padding:'10px 24px', borderRadius:100, border:'none',
            background:'#FF4500', color:'#fff', fontFamily:'Satoshi', fontSize:14, fontWeight:700, cursor:'pointer',
            flexShrink:0
          }}>Home</button>
        </div>
      </nav>

      {/* Main Content */}
      <main style={{ flex:1, padding:'120px 48px 80px', maxWidth:1000, margin:'0 auto', width:'100%', display:'flex', flexDirection:'column' }}>
        <h1 className="slide-up" style={{ fontFamily:'Cabinet Grotesk', fontSize:'clamp(32px,5vw,52px)', fontWeight:900, letterSpacing:'-1.5px', marginBottom:12 }}>
          Our <span className="gradient-text">Office Location</span>
        </h1>
        
        {settings ? (
          <>
            <div className="slide-up-2" style={{ fontSize:16, color:'#555', marginBottom:32, whiteSpace:'pre-line', display:'flex', alignItems:'center', gap:8 }}>
              <span style={{fontSize:24}}>📍</span> {settings.address}
            </div>

            <div className="slide-up-3" style={{ flex:1, width:'100%', minHeight:500, borderRadius:24, overflow:'hidden', border:'1px solid #EDEDED', boxShadow:'0 8px 32px rgba(0,0,0,0.08)', background:'#fff' }}>
              <iframe
                src={settings.mapIframe}
                width="100%"
                height="100%"
                style={{ border:0, minHeight:500 }}
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Office Location Map"
              ></iframe>
            </div>
          </>
        ) : (
          <div style={{ color:'#8A8A8A' }}>Loading map...</div>
        )}
      </main>

      {/* Footer */}
      <footer style={{ borderTop:'1px solid #EDEDED', padding:'32px 48px', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:16 }}>
        <div style={{ fontFamily:'Cabinet Grotesk', fontSize:24, fontWeight:900, letterSpacing:'-0.5px' }}>
          Fix<span style={{ color:'#FF4500' }}>It</span>
        </div>
        <span style={{ color:'#8A8A8A', fontSize:14 }}>© 2025 FixIt India. Built with ❤️ in India 🇮🇳</span>
      </footer>
    </div>
  );
}
