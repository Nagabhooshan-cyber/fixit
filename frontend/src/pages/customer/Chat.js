import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function Chat() {
  const { bookingId } = useParams();
  const { user }      = useAuth();
  const navigate      = useNavigate();
  const [messages, setMessages] = useState([]);
  const [text,     setText]     = useState('');
  const socketRef  = useRef(null);
  const bottomRef  = useRef(null);

  useEffect(() => {
    // Load existing messages
    api.get(`/chat/${bookingId}`).then(({ data }) => setMessages(data.messages || []));

    // Connect socket
    socketRef.current = io(process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000');
    socketRef.current.emit('join_room', bookingId);
    socketRef.current.on('receive_message', msg => {
      setMessages(prev => [...prev, msg]);
    });
    return () => socketRef.current.disconnect();
  }, [bookingId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = () => {
    if (!text.trim()) return;
    socketRef.current.emit('send_message', { bookingId, senderId: user._id, text });
    setText('');
  };

  const handleKey = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };

  return (
    <div style={s.page}>
      <link href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
      <div style={s.header}>
        <button onClick={() => navigate(-1)} style={s.back}>← Back</button>
        <span style={s.logo}>Fix<span style={{color:'#FF5722'}}>It</span> Chat</span>
      </div>
      <div style={s.messages}>
        {messages.map((m, i) => {
          const mine = String(m.sender) === String(user._id) || m.sender?._id === user._id;
          return (
            <div key={i} style={{display:'flex', justifyContent: mine ? 'flex-end' : 'flex-start', marginBottom:8}}>
              <div style={{...s.bubble, ...(mine ? s.mine : s.theirs)}}>
                {m.text}
                <div style={{fontSize:10, opacity:0.6, marginTop:4, textAlign:'right'}}>
                  {new Date(m.createdAt).toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit'})}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
      <div style={s.inputRow}>
        <input
          value={text} onChange={e => setText(e.target.value)} onKeyDown={handleKey}
          placeholder="Type a message..." style={s.input}
        />
        <button onClick={send} style={s.sendBtn}>Send</button>
      </div>
    </div>
  );
}

const s = {
  page:     { fontFamily:"'DM Sans',sans-serif", background:'#FAFAFA', minHeight:'100vh', display:'flex', flexDirection:'column' },
  header:   { display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 24px', background:'#fff', borderBottom:'1px solid #f0f0f0' },
  back:     { background:'none', border:'none', fontSize:15, cursor:'pointer', color:'#212121' },
  logo:     { fontFamily:'Syne', fontSize:20, fontWeight:800, color:'#212121' },
  messages: { flex:1, padding:'20px 16px', overflowY:'auto', display:'flex', flexDirection:'column' },
  bubble:   { maxWidth:'70%', padding:'10px 14px', borderRadius:16, fontSize:14, lineHeight:1.5 },
  mine:     { background:'#FF5722', color:'#fff', borderBottomRightRadius:4 },
  theirs:   { background:'#fff', color:'#212121', border:'1px solid #f0f0f0', borderBottomLeftRadius:4 },
  inputRow: { padding:'12px 16px', background:'#fff', borderTop:'1px solid #f0f0f0', display:'flex', gap:10 },
  input:    { flex:1, padding:'12px 16px', borderRadius:100, border:'1.5px solid #e0e0e0', fontSize:15, fontFamily:'DM Sans', outline:'none' },
  sendBtn:  { padding:'12px 24px', borderRadius:100, border:'none', background:'#FF5722', color:'#fff', fontSize:14, fontWeight:600, cursor:'pointer' },
};
