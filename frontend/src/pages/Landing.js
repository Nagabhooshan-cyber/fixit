import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const SERVICES = [
  { icon:'🔧', label:'Plumber',     color:'#1565C0' },
  { icon:'⚡', label:'Electrician', color:'#E65100' },
  { icon:'🪚', label:'Carpenter',   color:'#4E342E' },
  { icon:'🧹', label:'Cleaner',     color:'#1B5E20' },
];

const STATS = [
  { value:'10K+', label:'Happy customers' },
  { value:'500+', label:'Verified pros' },
  { value:'4.9★', label:'Avg rating' },
  { value:'50+',  label:'Cities' },
];

const MARQUEE_ITEMS = ['Plumber','Electrician','Carpenter','Cleaner','Painter','AC Repair','Pest Control','Appliance Repair'];

export default function Landing() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [supportOpen, setSupportOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    const onMouse  = e => setMousePos({ x: e.clientX, y: e.clientY });
    window.addEventListener('scroll', onScroll);
    window.addEventListener('mousemove', onMouse);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('mousemove', onMouse); };
  }, []);

  const parallaxX = (mousePos.x / window.innerWidth - 0.5) * 20;
  const parallaxY = (mousePos.y / window.innerHeight - 0.5) * 20;

  return (
    <div className="landing-page" style={{ fontFamily:"'Satoshi',sans-serif", background:'#FAFAF8', color:'#0D0D0D', overflowX:'hidden' }}>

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
        <div style={{ fontFamily:'Cabinet Grotesk', fontSize:26, fontWeight:900, letterSpacing:'-0.5px' }}>
          Fix<span style={{ color:'#FF4500' }}>It</span>
          <span style={{ fontSize:8, background:'#FF4500', color:'#fff', padding:'2px 6px', borderRadius:4, marginLeft:6, verticalAlign:'middle', fontWeight:700, letterSpacing:'0.05em' }}>BETA</span>
        </div>
        <div style={{ display:'flex', gap:12 }}>
          <button onClick={() => navigate('/login')} style={{
            padding:'10px 24px', borderRadius:100, border:'1.5px solid #0D0D0D',
            background:'transparent', fontFamily:'Satoshi', fontSize:14, fontWeight:600, cursor:'pointer',
            transition:'all 0.2s',
          }}
            onMouseOver={e => { e.target.style.background='#0D0D0D'; e.target.style.color='#fff'; }}
            onMouseOut={e => { e.target.style.background='transparent'; e.target.style.color='#0D0D0D'; }}
          >Log in</button>
          <button onClick={() => navigate('/register')} className="btn-hover" style={{
            padding:'10px 24px', borderRadius:100, border:'none',
            background:'#FF4500', color:'#fff', fontFamily:'Satoshi', fontSize:14, fontWeight:700, cursor:'pointer',
          }}>Get started →</button>
        </div>
      </nav>

      {/* Hero */}
      <section style={{
        minHeight:'100vh', position:'relative', overflow:'hidden',
        display:'flex', alignItems:'center', justifyContent:'center',
        background:'#FAFAF8',
      }}>
        {/* Animated blobs */}
        <div className="blob-anim" style={{
          position:'absolute', width:600, height:600,
          background:'radial-gradient(circle, rgba(255,69,0,0.12) 0%, transparent 70%)',
          top:'-10%', right:'-5%', pointerEvents:'none',
          transform:`translate(${parallaxX * 0.5}px, ${parallaxY * 0.5}px)`,
          transition:'transform 0.1s ease',
        }} />
        <div className="blob-anim" style={{
          position:'absolute', width:400, height:400,
          background:'radial-gradient(circle, rgba(255,140,0,0.08) 0%, transparent 70%)',
          bottom:'5%', left:'-5%', pointerEvents:'none', animationDelay:'4s',
          transform:`translate(${parallaxX * -0.3}px, ${parallaxY * -0.3}px)`,
          transition:'transform 0.1s ease',
        }} />

        {/* Floating service icons */}
        <div className="float" style={{ position:'absolute', top:'15%', right:'8%', fontSize:52, filter:'drop-shadow(0 8px 16px rgba(0,0,0,0.12))', transform:`translate(${parallaxX * 1}px, ${parallaxY * 0.8}px)` }}>🔧</div>
        <div className="float-r" style={{ position:'absolute', top:'25%', left:'5%', fontSize:40, filter:'drop-shadow(0 8px 16px rgba(0,0,0,0.12))', transform:`translate(${parallaxX * -1}px, ${parallaxY * 0.6}px)` }}>⚡</div>
        <div className="float-2" style={{ position:'absolute', bottom:'20%', right:'12%', fontSize:36, filter:'drop-shadow(0 8px 16px rgba(0,0,0,0.1))', transform:`translate(${parallaxX * 0.8}px, ${parallaxY * -0.6}px)` }}>🪚</div>
        <div className="float-3" style={{ position:'absolute', bottom:'30%', left:'8%', fontSize:44, filter:'drop-shadow(0 8px 16px rgba(0,0,0,0.1))', transform:`translate(${parallaxX * -0.6}px, ${parallaxY * -0.4}px)` }}>🧹</div>
        <div className="float" style={{ position:'absolute', top:'60%', right:'3%', fontSize:30, transform:`translate(${parallaxX}px, ${parallaxY * 0.5}px)`, animationDelay:'3s' }}>🛠️</div>

        {/* Spinning ring decoration */}
        <div className="spin-slow" style={{
          position:'absolute', width:700, height:700, borderRadius:'50%',
          border:'1px dashed rgba(255,69,0,0.15)', top:'50%', left:'50%',
          transform:'translate(-50%,-50%)', pointerEvents:'none',
        }} />

        {/* Hero content */}
        <div className="landing-hero-content" style={{ textAlign:'center', zIndex:2, padding:'120px 24px 80px', width:'100%', maxWidth:'100%', boxSizing:'border-box' }}>
          <div className="slide-up" style={{
            display:'inline-flex', alignItems:'center', gap:8,
            background:'linear-gradient(135deg,#fff5f2,#fff)',
            border:'1px solid rgba(255,69,0,0.2)', borderRadius:100,
            padding:'8px 20px', fontSize:13, fontWeight:600, color:'#FF4500',
            marginBottom:28, letterSpacing:'0.02em',
          }}>
            <span className="pulse-anim" style={{ width:8, height:8, borderRadius:'50%', background:'#FF4500', display:'inline-block' }} />
            Now live across 50+ Indian cities
          </div>

          <h1 className="slide-up-2" style={{
            fontFamily:'Cabinet Grotesk', fontSize:'clamp(52px,9vw,100px)',
            fontWeight:900, lineHeight:0.95, letterSpacing:'-3px',
            maxWidth:800, margin:'0 auto 24px',
          }}>
            Home services,<br/>
            <span className="gradient-text">fixed fast.</span>
          </h1>

          <p className="slide-up-3" style={{
            fontSize:'clamp(16px,2vw,20px)', color:'#8A8A8A',
            maxWidth:480, margin:'0 auto 40px', lineHeight:1.7,
          }}>
            Book verified plumbers, electricians, carpenters & cleaners near you — in minutes.
          </p>

          <div className="slide-up-4 landing-hero-cta" style={{ display:'flex', gap:12, justifyContent:'center', flexWrap:'wrap' }}>
            <button onClick={() => navigate('/register')} className="btn-hover" style={{
              padding:'18px 40px', borderRadius:100, border:'none',
              background:'#FF4500', color:'#fff', fontSize:17, fontWeight:700,
              cursor:'pointer', letterSpacing:'-0.2px',
            }}>Book a service →</button>
            <button onClick={() => navigate('/register')} style={{
              padding:'18px 40px', borderRadius:100,
              border:'1.5px solid #0D0D0D', background:'transparent',
              fontSize:17, fontWeight:600, cursor:'pointer', transition:'all 0.2s',
            }}
              onMouseOver={e => { e.currentTarget.style.background='#0D0D0D'; e.currentTarget.style.color='#fff'; }}
              onMouseOut={e => { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#0D0D0D'; }}
            >Become a provider</button>
          </div>

          {/* Service pills */}
          <div className="slide-up-5 landing-service-pills" style={{ display:'flex', gap:10, justifyContent:'center', flexWrap:'wrap', marginTop:48 }}>
            {SERVICES.map(s => (
              <div key={s.label} className="card-hover" style={{
                display:'flex', alignItems:'center', gap:8,
                background:'#fff', border:'1px solid #EDEDED', borderRadius:100,
                padding:'10px 20px', fontSize:14, fontWeight:600,
                boxShadow:'0 2px 12px rgba(0,0,0,0.06)',
              }}>
                <span style={{ fontSize:18 }}>{s.icon}</span>{s.label}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Marquee strip */}
      <div style={{ background:'#FF4500', padding:'16px 0', overflow:'hidden' }}>
        <div style={{ display:'flex', animation:'marquee 20s linear infinite', width:'max-content' }}>
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
            <span key={i} style={{ color:'#fff', fontSize:15, fontWeight:700, padding:'0 32px', opacity: i%2===0?1:0.7, letterSpacing:'0.04em', textTransform:'uppercase' }}>
              {item} <span style={{ opacity:0.5, margin:'0 8px' }}>✦</span>
            </span>
          ))}
        </div>
      </div>

      {/* Stats */}
      <section className="landing-stats" style={{ background:'#0D0D0D', padding:'64px 48px' }}>
        <div style={{ maxWidth:900, margin:'0 auto', display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:32, textAlign:'center' }}>
          {STATS.map(s => (
            <div key={s.label} className="slide-up">
              <div style={{ fontFamily:'Cabinet Grotesk', fontSize:48, fontWeight:900, color:'#FF4500', letterSpacing:'-2px' }}>{s.value}</div>
              <div style={{ color:'#8A8A8A', fontSize:14, marginTop:4, fontWeight:500 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="landing-how" style={{ padding:'96px 48px', maxWidth:1100, margin:'0 auto' }}>
        <div style={{ display:'flex', flexDirection:'column', alignItems:'center', marginBottom:64 }}>
          <div style={{ fontFamily:'Cabinet Grotesk', fontSize:'clamp(36px,5vw,64px)', fontWeight:900, textAlign:'center', letterSpacing:'-2px', lineHeight:1 }}>
            Three steps.<br/><span className="gradient-text">Any job done.</span>
          </div>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))', gap:24 }}>
          {[
            { n:'01', icon:'🔍', title:'Search a service', desc:'Pick exactly what you need from our list of 50+ verified service categories.' },
            { n:'02', icon:'🧑‍🔧', title:'Choose a pro',    desc:'Compare real ratings, pricing per hour, and verified reviews near you.' },
            { n:'03', icon:'✅', title:'Book & relax',    desc:'Instant booking. Pay before or after. Real-time tracking included.' },
          ].map((step, i) => (
            <div key={i} className="card-hover" style={{
              background:'#fff', borderRadius:24, padding:'40px 32px',
              border:'1px solid #EDEDED', position:'relative', overflow:'hidden',
            }}>
              <div style={{
                position:'absolute', top:16, right:20,
                fontFamily:'Cabinet Grotesk', fontSize:72, fontWeight:900,
                color:'rgba(255,69,0,0.06)', lineHeight:1, userSelect:'none',
              }}>{step.n}</div>
              <div style={{ fontSize:36, marginBottom:16 }}>{step.icon}</div>
              <div style={{ fontFamily:'Cabinet Grotesk', fontSize:22, fontWeight:800, marginBottom:10, letterSpacing:'-0.5px' }}>{step.title}</div>
              <p style={{ color:'#8A8A8A', lineHeight:1.7, fontSize:15 }}>{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="landing-cta" style={{ margin:'0 24px 96px', borderRadius:32, background:'#0D0D0D', padding:'80px 48px', textAlign:'center', position:'relative', overflow:'hidden' }}>
        <div className="blob-anim" style={{ position:'absolute', width:500, height:500, background:'radial-gradient(circle, rgba(255,69,0,0.15) 0%, transparent 70%)', top:'50%', left:'50%', transform:'translate(-50%,-50%)', pointerEvents:'none' }} />
        <h2 style={{ fontFamily:'Cabinet Grotesk', fontSize:'clamp(32px,5vw,60px)', fontWeight:900, color:'#fff', letterSpacing:'-2px', marginBottom:16, position:'relative' }}>
          Ready to fix it?
        </h2>
        <p style={{ color:'#8A8A8A', fontSize:17, marginBottom:40, position:'relative' }}>Join 10,000+ customers who trust FixIt across India.</p>
        <button onClick={() => navigate('/register')} className="btn-hover" style={{
          padding:'20px 56px', borderRadius:100, border:'none',
          background:'#FF4500', color:'#fff', fontSize:18, fontWeight:700,
          cursor:'pointer', position:'relative',
        }}>Create free account →</button>
      </section>

      {/* Footer */}
      <footer className="landing-footer" style={{ borderTop:'1px solid #EDEDED', padding:'32px 48px', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:16 }}>
        <div style={{ fontFamily:'Cabinet Grotesk', fontSize:24, fontWeight:900, letterSpacing:'-0.5px' }}>
          Fix<span style={{ color:'#FF4500' }}>It</span>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:24 }}>
          <button onClick={() => navigate('/contact')} style={{ background:'none', border:'none', color:'#FF4500', fontSize:15, fontWeight:700, cursor:'pointer', fontFamily:'Satoshi' }}>
            Contact Support
          </button>
          <span style={{ color:'#8A8A8A', fontSize:14 }}>© 2025 FixIt India. Built with ❤️ in India 🇮🇳</span>
        </div>
      </footer>
    </div>
  );
}
