import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';

const STATUS_BADGE = {
  pending:     { bg:'#FFF8E1', color:'#E65100' },
  accepted:    { bg:'#E3F2FD', color:'#1565C0' },
  in_progress: { bg:'#E8F5E9', color:'#2E7D32' },
  completed:   { bg:'#E8F5E9', color:'#1B5E20' },
  rejected:    { bg:'#FFEBEE', color:'#C62828' },
  cancelled:   { bg:'#F5F5F5', color:'#757575' },
};
const SERVICE_ICONS = { plumber:'🔧', electrician:'⚡', carpenter:'🪚', cleaner:'🧹', other:'🛠️' };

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
      display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
      padding:20
    }}>
      {/* Toolbar */}
      <div onClick={e => e.stopPropagation()} style={{
        display:'flex', alignItems:'center', justifyContent:'space-between',
        width:'100%', maxWidth:900, padding:'12px 20px',
        background:'#1a1a1a', borderRadius:'16px 16px 0 0', gap:12
      }}>
        <div style={{ fontFamily:'Cabinet Grotesk', color:'#fff', fontWeight:700, fontSize:16, flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
          🪪 {doc.name || 'Document'}
        </div>
        <button onClick={downloadDoc} style={{
          padding:'8px 18px', borderRadius:100, border:'none',
          background:'#FF4500', color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer', flexShrink:0
        }}>⬇ Download</button>
        <button onClick={onClose} style={{
          width:36, height:36, borderRadius:'50%', border:'none',
          background:'rgba(255,255,255,0.15)', color:'#fff', fontSize:22, cursor:'pointer',
          display:'flex', alignItems:'center', justifyContent:'center', lineHeight:1, flexShrink:0
        }}>×</button>
      </div>

      {/* Viewer */}
      <div onClick={e => e.stopPropagation()} style={{
        width:'100%', maxWidth:900, background:'#111',
        borderRadius:'0 0 16px 16px', overflow:'hidden',
        display:'flex', alignItems:'center', justifyContent:'center',
        minHeight:300, maxHeight:'75vh'
      }}>
        {isPDF(doc.url) ? (
          <iframe src={doc.url} title="Document Preview"
            style={{ width:'100%', height:'75vh', border:'none', background:'#fff' }} />
        ) : isImage ? (
          <img src={doc.url} alt={doc.name}
            style={{ maxWidth:'100%', maxHeight:'75vh', objectFit:'contain', display:'block' }} />
        ) : (
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:16, padding:60, color:'#aaa' }}>
            <div style={{ fontSize:64 }}>📄</div>
            <div style={{ fontSize:15, textAlign:'center' }}>Cannot preview this file type in the browser.</div>
            <button onClick={downloadDoc} style={{
              padding:'12px 24px', borderRadius:100, background:'#FF4500',
              color:'#fff', border:'none', fontWeight:700, fontSize:14, cursor:'pointer'
            }}>⬇ Download to View</button>
          </div>
        )}
      </div>

      <div style={{ color:'rgba(255,255,255,0.4)', fontSize:12, marginTop:12 }}>Click outside to close</div>
    </div>
  );
}

export default function ProviderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [provider, setProvider] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewingDoc, setViewingDoc] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => { loadProvider(); }, [id]);

  const loadProvider = () => {
    api.get(`/admin/providers/${id}`)
      .then(res => {
        setProvider(res.data.provider);
        setBookings(res.data.bookings || []);
      })
      .catch(() => toast.error('Failed to load provider details'))
      .finally(() => setLoading(false));
  };

  const verifyProvider = async () => {
    try {
      await api.put(`/admin/providers/${id}/verify`);
      toast.success('Provider verified ✅');
      loadProvider();
    } catch { toast.error('Failed'); }
  };

  const rejectProvider = async () => {
    try {
      await api.put(`/admin/providers/${id}/reject`);
      toast.success('Provider revoked/rejected');
      loadProvider();
    } catch { toast.error('Failed'); }
  };

  const deleteProvider = async () => {
    if (!window.confirm('Delete this provider? This will remove their provider profile and associated user account. This cannot be undone.')) return;
    try {
      await api.delete(`/admin/providers/${id}`);
      toast.success('Provider deleted successfully');
      navigate('/admin');
    } catch { toast.error('Failed to delete provider'); }
  };

  if (loading) return <div style={{ padding:40, fontFamily:'Satoshi', fontSize:18, color:'#8A8A8A' }}>Loading provider details...</div>;
  if (!provider) return <div style={{ padding:40, fontFamily:'Satoshi' }}>Provider not found</div>;

  const totalEarnings = bookings.reduce((sum, b) => b.paymentStatus === 'paid' ? sum + b.amount : sum, 0);
  const completedServices = bookings.filter(b => b.status === 'completed').length;

  return (
    <div className="admin-container" style={{ display:'flex', minHeight:'100vh', fontFamily:"'Satoshi',sans-serif", background:'#FAFAF8' }}>

      {/* Document Viewer Overlay */}
      {viewingDoc && <DocViewer doc={viewingDoc} onClose={() => setViewingDoc(null)} />}

      {/* Mobile Header */}
      <div className="admin-mobile-header">
        <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:900, color:'#fff' }}>
          Fix<span style={{color:'#FF4500'}}>It</span> Admin
        </div>
        <button onClick={() => setSidebarOpen(!sidebarOpen)} className="admin-menu-toggle">
          {sidebarOpen ? '✕' : '☰'}
        </button>
      </div>

      {/* Sidebar */}
      <div className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`} style={{ width:220, background:'#0D0D0D', padding:'28px 16px', display:'flex', flexDirection:'column', gap:4, position:'sticky', top:0, height:'100vh', overflowY:'auto' }}>
        <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:900, color:'#fff', marginBottom:8, padding:'0 8px' }}>
          Fix<span style={{color:'#FF4500'}}>It</span> Admin
        </div>
        <div style={{ fontSize:11, color:'#555', padding:'0 8px', marginBottom:20 }}>{process.env.REACT_APP_ADMIN_EMAIL || 'Administrator'}</div>
        <button onClick={() => navigate('/admin')} style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 12px', borderRadius:12, border:'none', cursor:'pointer', fontFamily:'Satoshi', fontSize:14, fontWeight:600, textAlign:'left', background:'rgba(255,255,255,0.1)', color:'#fff' }}>
          ← Return to Dashboard
        </button>
      </div>

      {/* Main Content */}
      <div className="admin-main" style={{ flex:1, padding:'36px 32px', overflowY:'auto' }}>

        {/* Header */}
        <div className="admin-details-header" style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:32, flexWrap:'wrap', gap:20 }}>
          <div className="admin-details-profile" style={{ display:'flex', gap:20, alignItems:'center' }}>
            <div style={{ width:80, height:80, borderRadius:'50%', background:'linear-gradient(135deg,#FF4500,#CC3700)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:36, color:'#fff', fontWeight:700, overflow:'hidden', flexShrink:0 }}>
              {provider.user?.avatar
                ? <img src={provider.user.avatar} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>
                : provider.user?.name?.[0]}
            </div>
            <div>
              <div style={{ fontFamily:'Cabinet Grotesk', fontSize:32, fontWeight:900, letterSpacing:'-1px' }}>{provider.user?.name}</div>
              <div style={{ fontSize:15, color:'#555', marginTop:4 }}>
                {provider.user?.email} {provider.user?.phone ? `· ${provider.user.phone}` : ''}
              </div>
              <div style={{ display:'flex', gap:10, marginTop:10, flexWrap:'wrap' }}>
                <span style={{ fontSize:12, padding:'4px 10px', borderRadius:100, background:'#F3E5F5', color:'#4A148C', fontWeight:600 }}>Provider</span>
                <span style={{ fontSize:12, padding:'4px 10px', borderRadius:100, fontWeight:600, background: provider.isVerified ? '#E8F5E9' : '#FFF8E1', color: provider.isVerified ? '#2E7D32' : '#E65100' }}>
                  {provider.isVerified ? '✅ Verified' : `⏳ ${provider.status}`}
                </span>
                <span style={{ fontSize:12, padding:'4px 10px', borderRadius:100, background:'#F5F5F5', color:'#555', fontWeight:600 }}>
                  ID: {provider._id}
                </span>
              </div>
            </div>
          </div>
          <div className="admin-details-actions" style={{ display:'flex', gap:12 }}>
            {!provider.isVerified && provider.status !== 'rejected' && (
              <button onClick={verifyProvider} style={{ padding:'10px 20px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:14, fontWeight:700, cursor:'pointer' }}>✅ Verify Provider</button>
            )}
            {provider.status === 'rejected' && (
              <button onClick={verifyProvider} style={{ padding:'10px 20px', borderRadius:100, border:'none', background:'#1565C0', color:'#fff', fontSize:14, fontWeight:700, cursor:'pointer' }}>✅ Re-verify Provider</button>
            )}
            {provider.isVerified && (
              <button onClick={rejectProvider} style={{ padding:'10px 20px', borderRadius:100, border:'1.5px solid #EDEDED', background:'#fff', color:'#555', fontSize:14, fontWeight:700, cursor:'pointer' }}>❌ Revoke/Suspend</button>
            )}
            <button onClick={deleteProvider} style={{ padding:'10px 20px', borderRadius:100, border:'1.5px solid #FFCDD2', background:'#FFEBEE', color:'#C62828', fontSize:14, fontWeight:700, cursor:'pointer' }}>
              🗑️ Delete Provider
            </button>
          </div>
        </div>

        {/* Info Grid */}
        <div className="admin-details-grid" style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(300px, 1fr))', gap:24, marginBottom:32 }}>
          {/* Account Details */}
          <div style={{ background:'#fff', borderRadius:20, padding:24, border:'1px solid #EDEDED' }}>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:800, marginBottom:16 }}>Account Information</div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
              <div>
                <div style={{ fontSize:12, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase' }}>Registration Date</div>
                <div style={{ fontSize:15, fontWeight:600 }}>{new Date(provider.createdAt).toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'})}</div>
              </div>
              <div>
                <div style={{ fontSize:12, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase' }}>Verified At</div>
                <div style={{ fontSize:15, fontWeight:600 }}>{provider.verifiedAt ? new Date(provider.verifiedAt).toLocaleDateString('en-IN') : 'N/A'}</div>
              </div>
              <div>
                <div style={{ fontSize:12, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase' }}>Experience</div>
                <div style={{ fontSize:15, fontWeight:600 }}>{provider.experience} years</div>
              </div>
              <div>
                <div style={{ fontSize:12, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase' }}>Rating</div>
                <div style={{ fontSize:15, fontWeight:600 }}>⭐ {provider.rating} ({provider.totalReviews} reviews)</div>
              </div>
              <div style={{ gridColumn:'1 / -1' }}>
                <div style={{ fontSize:12, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase' }}>Location</div>
                <div style={{ fontSize:15, fontWeight:600 }}>{provider.location?.address || 'Not provided'}</div>
              </div>
              <div style={{ gridColumn:'1 / -1' }}>
                <div style={{ fontSize:12, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase' }}>Bio</div>
                <div style={{ fontSize:14, color:'#555', lineHeight:1.5 }}>{provider.bio || 'No bio provided'}</div>
              </div>
            </div>
          </div>

          {/* Business & Services */}
          <div style={{ background:'#fff', borderRadius:20, padding:24, border:'1px solid #EDEDED', display:'flex', flexDirection:'column' }}>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:800, marginBottom:16 }}>Business & Earnings</div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:20 }}>
              <div>
                <div style={{ fontSize:12, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase' }}>Completed Services</div>
                <div style={{ fontSize:15, fontWeight:600 }}>{completedServices}</div>
              </div>
              <div>
                <div style={{ fontSize:12, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase' }}>Total Earnings</div>
                <div style={{ fontSize:15, fontWeight:600, color:'#2E7D32' }}>₹{totalEarnings}</div>
              </div>
            </div>
            <div style={{ fontSize:12, color:'#8A8A8A', fontWeight:700, textTransform:'uppercase', marginBottom:8 }}>Services Offered</div>
            <div style={{ display:'flex', flexDirection:'column', gap:8, flex:1, overflowY:'auto', maxHeight:200 }}>
              {provider.services?.map((svc, i) => (
                <div key={i} style={{ background:'#FAFAF8', border:'1px solid #EDEDED', borderRadius:12, padding:'10px 14px' }}>
                  <div style={{ fontWeight:700, textTransform:'capitalize', marginBottom:6 }}>
                    {SERVICE_ICONS[svc.type]||'🛠️'} {svc.type} {svc.customName && `(${svc.customName})`}
                  </div>
                  {svc.subServices?.map((ss, idx) => (
                    <div key={idx} style={{ display:'flex', justifyContent:'space-between', fontSize:13, color:'#555', marginLeft:24, padding:'2px 0' }}>
                      <span>{ss.name}</span>
                      <span style={{fontWeight:700}}>₹{ss.price}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Documents Section ── */}
        <div style={{ background:'#fff', borderRadius:20, padding:24, border:'1px solid #EDEDED', marginBottom:32 }}>
          <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:800, marginBottom:4 }}>Verification Documents</div>
          <p style={{ fontSize:13, color:'#8A8A8A', marginBottom:20 }}>
            {provider.documents?.length > 0
              ? 'Click any document thumbnail to view it in full screen.'
              : 'No documents uploaded yet.'}
          </p>

          {provider.documents?.length > 0 ? (
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(200px, 1fr))', gap:16 }}>
              {provider.documents.map((doc, i) => {
                const isImg = doc.url?.startsWith('data:image') || /\.(jpg|jpeg|png|gif|webp)$/i.test(doc.url || '');
                return (
                  <div key={i} onClick={() => setViewingDoc(doc)}
                    style={{ borderRadius:16, border:'2px solid #EDEDED', overflow:'hidden', cursor:'pointer', transition:'border-color 0.2s, box-shadow 0.2s', background:'#FAFAF8' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor='#FF4500'; e.currentTarget.style.boxShadow='0 4px 20px rgba(255,69,0,0.15)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor='#EDEDED'; e.currentTarget.style.boxShadow='none'; }}
                  >
                    {/* Thumbnail preview */}
                    <div style={{ height:150, background:'linear-gradient(135deg,#E3F2FD,#F3E5F5)', display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden' }}>
                      {isImg ? (
                        <img src={doc.url} alt={doc.name}
                          style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                      ) : (
                        <span style={{ fontSize:56 }}>{isPDF(doc.url) ? '📄' : '🪪'}</span>
                      )}
                    </div>
                    {/* Label */}
                    <div style={{ padding:'10px 14px', borderTop:'1px solid #EDEDED' }}>
                      <div style={{ fontWeight:700, fontSize:13, color:'#0D0D0D', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{doc.name || `Document ${i+1}`}</div>
                      <div style={{ fontSize:11, color:'#FF4500', fontWeight:600, marginTop:2 }}>👁 Click to view</div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ background:'#FFF8E1', borderRadius:16, padding:'20px 24px', border:'1px solid #FFE082', display:'flex', alignItems:'center', gap:16 }}>
              <span style={{ fontSize:32 }}>⚠️</span>
              <div>
                <div style={{ fontFamily:'Cabinet Grotesk', fontWeight:800, fontSize:15, color:'#E65100' }}>No Documents Uploaded</div>
                <div style={{ fontSize:13, color:'#BF360C', marginTop:4 }}>This provider has not uploaded any ID proof yet. You may still verify them manually.</div>
              </div>
            </div>
          )}
        </div>

        {/* Booking History */}
        <div style={{ background:'#fff', borderRadius:20, padding:24, border:'1px solid #EDEDED' }}>
          <div style={{ fontFamily:'Cabinet Grotesk', fontSize:20, fontWeight:800, marginBottom:20 }}>Booking & Transaction History</div>
          {bookings.length === 0 ? (
            <div style={{ color:'#8A8A8A', padding:'20px 0', textAlign:'center' }}>No bookings found for this provider.</div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              {bookings.map(b => {
                const st = STATUS_BADGE[b.status] || STATUS_BADGE.pending;
                return (
                  <div key={b._id} style={{ display:'flex', alignItems:'center', gap:16, background:'#FAFAF8', borderRadius:16, padding:'16px 20px', border:'1px solid #EDEDED' }}>
                    <div style={{ width:48, height:48, borderRadius:12, background:'#FBE9E7', display:'flex', alignItems:'center', justifyContent:'center', fontSize:24, flexShrink:0 }}>
                      {SERVICE_ICONS[b.service]||'🛠️'}
                    </div>
                    <div style={{ flex:1 }}>
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:8 }}>
                        <div>
                          <div style={{ fontFamily:'Cabinet Grotesk', fontWeight:800, fontSize:16, textTransform:'capitalize' }}>{b.service}</div>
                          <div style={{ fontSize:13, color:'#555', marginTop:2 }}>
                            Customer: <span onClick={()=>navigate(`/admin/users/${b.customer?._id}`)} style={{color:'#1565C0', cursor:'pointer', fontWeight:600, textDecoration:'underline'}}>{b.customer?.name}</span>
                          </div>
                          <div style={{ fontSize:12, color:'#8A8A8A', marginTop:6 }}>
                            📅 {new Date(b.scheduledAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}
                          </div>
                          <div style={{ fontSize:12, color:'#8A8A8A', marginTop:2 }}>📍 {b.address}</div>
                        </div>
                        <div style={{ display:'flex', flexDirection:'column', gap:8, alignItems:'flex-end' }}>
                          <div style={{ fontSize:18, fontWeight:800, fontFamily:'Cabinet Grotesk' }}>₹{b.amount}</div>
                          <div style={{ display:'flex', gap:6 }}>
                            <span style={{ padding:'4px 10px', borderRadius:100, fontSize:11, fontWeight:700, background:st.bg, color:st.color, textTransform:'capitalize' }}>
                              {b.status?.replace('_',' ')}
                            </span>
                            <span style={{ fontSize:11, background: b.paymentStatus==='paid'?'#E8F5E9':'#FFF8E1', color:b.paymentStatus==='paid'?'#2E7D32':'#E65100', padding:'4px 10px', borderRadius:100, fontWeight:700 }}>
                              {b.paymentStatus==='paid'?'✅ Paid':'⏳ Unpaid'}
                            </span>
                          </div>
                          <div style={{ fontSize:11, color:'#8A8A8A' }}>Mode: {b.paymentMode}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
