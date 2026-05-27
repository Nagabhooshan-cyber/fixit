import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function ReviewPage() {
  const { bookingId } = useParams();
  const navigate      = useNavigate();
  const [rating,   setRating]   = useState(0);
  const [hovered,  setHovered]  = useState(0);
  const [comment,  setComment]  = useState('');
  const [loading,  setLoading]  = useState(false);

  const handleSubmit = async () => {
    if (!rating) return toast.error('Please select a rating');
    setLoading(true);
    try {
      await api.post('/reviews', { bookingId, rating, comment });
      toast.success('Review submitted! Thank you ⭐');
      navigate('/my-bookings');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally { setLoading(false); }
  };

  const labels = ['','Terrible','Bad','Okay','Good','Excellent'];

  return (
    <div style={s.page}>
      <div style={s.header}>
        <button onClick={() => navigate(-1)} style={s.back}>←</button>
        <div style={{ fontFamily:'Cabinet Grotesk', fontSize:18, fontWeight:900 }}>Leave a Review</div>
        <div style={{ width:36 }} />
      </div>
      <div style={s.body}>
        <div className="slide-up" style={s.card}>
          <div style={{ textAlign:'center', marginBottom:32 }}>
            <div style={{ fontSize:56, marginBottom:12 }}>⭐</div>
            <div style={{ fontFamily:'Cabinet Grotesk', fontSize:24, fontWeight:900 }}>How was the service?</div>
            <div style={{ color:'#8A8A8A', fontSize:14, marginTop:6 }}>Your feedback helps other customers</div>
          </div>

          {/* Star rating */}
          <div style={{ display:'flex', justifyContent:'center', gap:8, marginBottom:12 }}>
            {[1,2,3,4,5].map(n => (
              <span key={n}
                onMouseEnter={() => setHovered(n)}
                onMouseLeave={() => setHovered(0)}
                onClick={() => setRating(n)}
                style={{ fontSize:44, cursor:'pointer', transition:'transform 0.15s', color:(hovered||rating)>=n?'#FF4500':'#EDEDED', transform:(hovered||rating)>=n?'scale(1.15)':'scale(1)' }}>
                ★
              </span>
            ))}
          </div>
          {(hovered || rating) > 0 && (
            <div style={{ textAlign:'center', fontFamily:'Cabinet Grotesk', fontSize:18, fontWeight:700, color:'#FF4500', marginBottom:24 }}>
              {labels[hovered || rating]}
            </div>
          )}

          {/* Comment */}
          <div style={{ marginBottom:20 }}>
            <label style={{ fontSize:13, fontWeight:700, color:'#3A3A3A', display:'block', marginBottom:8 }}>
              Add a comment (optional)
            </label>
            <textarea value={comment} onChange={e => setComment(e.target.value)} rows={4}
              placeholder="Share your experience with this provider..."
              style={{ width:'100%', padding:'14px', borderRadius:14, border:'1.5px solid #EDEDED', fontSize:15, fontFamily:'Satoshi', outline:'none', resize:'vertical', boxSizing:'border-box', background:'#FAFAF8' }} />
          </div>

          <button onClick={handleSubmit} className="btn-hover" style={s.btn} disabled={loading || !rating}>
            {loading ? 'Submitting...' : 'Submit Review →'}
          </button>
          <button onClick={() => navigate('/my-bookings')} style={s.skipBtn}>Skip for now</button>
        </div>
      </div>
    </div>
  );
}

const s = {
  page:    { fontFamily:"'Satoshi',sans-serif", background:'#FAFAF8', minHeight:'100vh' },
  header:  { display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', background:'#fff', borderBottom:'1px solid #EDEDED' },
  back:    { width:36, height:36, borderRadius:'50%', border:'1.5px solid #EDEDED', background:'#fff', fontSize:16, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' },
  body:    { padding:'24px 16px', maxWidth:480, margin:'0 auto' },
  card:    { background:'#fff', borderRadius:24, padding:'32px 28px', border:'1px solid #EDEDED', boxShadow:'0 8px 32px rgba(0,0,0,0.06)' },
  btn:     { width:'100%', padding:'16px', borderRadius:100, border:'none', background:'#FF4500', color:'#fff', fontSize:16, fontWeight:700, cursor:'pointer', marginBottom:10 },
  skipBtn: { width:'100%', padding:'14px', borderRadius:100, border:'1.5px solid #EDEDED', background:'#fff', fontSize:14, cursor:'pointer', color:'#8A8A8A', fontFamily:'Satoshi' },
};
