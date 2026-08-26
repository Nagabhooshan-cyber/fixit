import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function ContactUs() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [settings, setSettings] = useState(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [sentStatus, setSentStatus] = useState(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    
    // Fetch settings
    api.get('/settings').then(({ data }) => setSettings(data.settings)).catch(console.error);

    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSubmitSupport = async (e) => {
    e.preventDefault();
    if (!name || !email || !subject || !message) {
      alert('Please fill out all fields.');
      return;
    }
    setFormLoading(true);
    setSentStatus(null);
    try {
      await api.post('/settings/contact', { name, email, subject, message });
      setSentStatus('success');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setSentStatus('error');
    } finally {
      setFormLoading(false);
    }
  };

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
           <button onClick={() => navigate('/')} style={{
             padding:'10px 24px', borderRadius:100, border:'1.5px solid #0D0D0D',
             background:'transparent', fontFamily:'Satoshi', fontSize:14, fontWeight:600, cursor:'pointer',
             transition:'all 0.2s', flexShrink:0
           }}
             onMouseOver={e => { e.currentTarget.style.background='#0D0D0D'; e.currentTarget.style.color='#fff'; }}
             onMouseOut={e => { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#0D0D0D'; }}
           ><span className="hide-on-mobile">Return to </span>Home</button>
        </div>
      </nav>

      {/* Main Content */}
      <main style={{ flex:1, padding:'120px 48px 80px', maxWidth:800, margin:'0 auto', width:'100%' }}>
        <h1 className="slide-up" style={{ fontFamily:'Cabinet Grotesk', fontSize:'clamp(40px,6vw,64px)', fontWeight:900, letterSpacing:'-2px', marginBottom:24 }}>
          Contact <span className="gradient-text">Support</span>
        </h1>
        
        {settings ? (
          <div className="slide-up-2">
            <p style={{ fontSize:18, color:'#555', lineHeight:1.7, marginBottom:40 }}>
              <strong>Our Aim:</strong> {settings.aim}
            </p>

            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(300px, 1fr))', gap:24, marginBottom:40 }}>
              {/* Card 1: Emails */}
              <div style={{ background:'#fff', borderRadius:24, padding:32, border:'1px solid #EDEDED', boxShadow:'0 4px 24px rgba(0,0,0,0.04)' }}>
                <div style={{ fontSize:32, marginBottom:16 }}>✉️</div>
                <div style={{ fontSize:13, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase', marginBottom:8 }}>Email Us</div>
                <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                  <div>
                    <span style={{ fontSize:14, color:'#555', marginRight:8 }}>Support:</span>
                    <a href={`mailto:${settings.supportEmail}`} style={{ fontSize:16, color:'#1565C0', fontWeight:600, textDecoration:'none' }}>{settings.supportEmail}</a>
                  </div>
                  <div>
                    <span style={{ fontSize:14, color:'#555', marginRight:8 }}>Contact:</span>
                    <a href={`mailto:${settings.contactEmail}`} style={{ fontSize:16, color:'#1565C0', fontWeight:600, textDecoration:'none' }}>{settings.contactEmail}</a>
                  </div>
                </div>
              </div>

              {/* Card 2: Phone & Socials */}
              <div style={{ background:'#fff', borderRadius:24, padding:32, border:'1px solid #EDEDED', boxShadow:'0 4px 24px rgba(0,0,0,0.04)' }}>
                <div style={{ fontSize:32, marginBottom:16 }}>📞</div>
                <div style={{ fontSize:13, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase', marginBottom:8 }}>Call Us</div>
                <div style={{ fontSize:18, color:'#0D0D0D', fontWeight:700, marginBottom:24 }}>{settings.phone}</div>
                
                <div style={{ fontSize:13, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase', marginBottom:8 }}>Connect</div>
                <div style={{ display:'flex', gap:16 }}>
                  <a href={settings.linkedin} target="_blank" rel="noreferrer" style={{ fontSize:15, color:'#1565C0', fontWeight:600, textDecoration:'none' }}>LinkedIn</a>
                  <a href={settings.twitter} target="_blank" rel="noreferrer" style={{ fontSize:15, color:'#1565C0', fontWeight:600, textDecoration:'none' }}>Twitter / X</a>
                  <a href={settings.facebook} target="_blank" rel="noreferrer" style={{ fontSize:15, color:'#1565C0', fontWeight:600, textDecoration:'none' }}>Facebook</a>
                </div>
              </div>

              {/* Card 3: Address */}
              <div style={{ background:'#fff', borderRadius:24, padding:32, border:'1px solid #EDEDED', boxShadow:'0 4px 24px rgba(0,0,0,0.04)', gridColumn:'1 / -1' }}>
                <div style={{ fontSize:32, marginBottom:16 }}>📍</div>
                <div style={{ fontSize:13, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase', marginBottom:8 }}>Our Office</div>
                <div style={{ fontSize:16, color:'#0D0D0D', fontWeight:600, lineHeight:1.6, whiteSpace:'pre-line', marginBottom:20 }}>
                  {settings.address}
                </div>
                <button onClick={() => navigate('/locate')} className="btn-hover" style={{
                  padding:'12px 24px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:14, fontWeight:700, cursor:'pointer'
                }}>
                  Locate Us on Map →
                </button>
              </div>

              {/* Card 4: Send a Message Form */}
              <div style={{ background:'#fff', borderRadius:24, padding:32, border:'1px solid #EDEDED', boxShadow:'0 10px 30px rgba(0,0,0,0.04)', gridColumn:'1 / -1', marginTop: 12 }}>
                <div style={{ fontSize:32, marginBottom:16 }}>💬</div>
                <div style={{ fontSize:13, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase', marginBottom:8 }}>Send us a Message</div>
                <div style={{ fontFamily:'Cabinet Grotesk', fontSize:22, fontWeight:900, marginBottom:20 }}>Need immediate assistance? Reach our team directly.</div>
                
                {sentStatus === 'success' && (
                  <div style={{ background: '#E8F5E9', color: '#2E7D32', padding: '12px 20px', borderRadius: 12, marginBottom: 20, fontSize: 14, fontWeight: 600 }}>
                    ✅ Your message has been sent successfully to {process.env.REACT_APP_ADMIN_EMAIL || 'the admin team'}! We will get back to you shortly.
                  </div>
                )}
                {sentStatus === 'error' && (
                  <div style={{ background: '#FFEBEE', color: '#C62828', padding: '12px 20px', borderRadius: 12, marginBottom: 20, fontSize: 14, fontWeight: 600 }}>
                    ❌ Failed to send message. Please try again.
                  </div>
                )}

                <form onSubmit={handleSubmitSupport} style={{ display:'flex', flexDirection:'column', gap:16 }}>
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(250px, 1fr))', gap:16 }}>
                    <div>
                      <label style={{ fontSize:12, fontWeight:700, color:'#555', marginBottom:6, display:'block' }}>Full Name</label>
                      <input 
                        type="text" 
                        required 
                        value={name} 
                        onChange={e => setName(e.target.value)} 
                        placeholder="e.g. John Doe"
                        style={{ width:'100%', padding:'12px 16px', borderRadius:12, border:'1.5px solid #EDEDED', fontSize:14, outline:'none', boxSizing:'border-box' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize:12, fontWeight:700, color:'#555', marginBottom:6, display:'block' }}>Email Address</label>
                      <input 
                        type="email" 
                        required 
                        value={email} 
                        onChange={e => setEmail(e.target.value)} 
                        placeholder="e.g. john@example.com"
                        style={{ width:'100%', padding:'12px 16px', borderRadius:12, border:'1.5px solid #EDEDED', fontSize:14, outline:'none', boxSizing:'border-box' }}
                      />
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize:12, fontWeight:700, color:'#555', marginBottom:6, display:'block' }}>Subject</label>
                    <input 
                      type="text" 
                      required 
                      value={subject} 
                      onChange={e => setSubject(e.target.value)} 
                      placeholder="e.g. Booking Cancellation Support / Account Issue"
                      style={{ width:'100%', padding:'12px 16px', borderRadius:12, border:'1.5px solid #EDEDED', fontSize:14, outline:'none', boxSizing:'border-box' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize:12, fontWeight:700, color:'#555', marginBottom:6, display:'block' }}>Message</label>
                    <textarea 
                      required 
                      rows={5} 
                      value={message} 
                      onChange={e => setMessage(e.target.value)} 
                      placeholder="Describe your issue or inquiry in detail..."
                      style={{ width:'100%', padding:'12px 16px', borderRadius:12, border:'1.5px solid #EDEDED', fontSize:14, outline:'none', boxSizing:'border-box', fontFamily:'Satoshi', resize:'vertical' }}
                    />
                  </div>
                  
                  <div>
                    <button 
                      type="submit" 
                      disabled={formLoading}
                      className="btn-hover"
                      style={{
                        padding:'14px 32px', borderRadius:100, border:'none', background:'#0D0D0D', color:'#fff', fontSize:15, fontWeight:700, cursor:'pointer',
                        display:'inline-flex', alignItems:'center', gap:8, opacity: formLoading ? 0.7 : 1
                      }}
                    >
                      {formLoading ? 'Sending...' : 'Send Message ✉️'}
                    </button>
                  </div>
                </form>
              </div>
            </div>

          </div>
        ) : (
          <div style={{ color:'#8A8A8A' }}>Loading support details...</div>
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
