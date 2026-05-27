import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import api, { initiateRazorpayPayment } from '../../services/api';
import LocationPicker from '../../components/common/LocationPicker';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { calculateBookingPricing, formatMoney } from '../../utils/pricing';

const BHK_PACKAGES = {
  cleaner: [
    { name: '1 BHK Deep Cleaning Package', price: 1899 },
    { name: '2 BHK Deep Cleaning Package', price: 2699 },
    { name: '3 BHK Deep Cleaning Package', price: 3499 },
  ],
  painter: [
    { name: '1 BHK Full House Painting', price: 8999 },
    { name: '2 BHK Full House Painting', price: 13999 },
    { name: '3 BHK Full House Painting', price: 18999 },
  ]
};

export default function BookingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const locationState = useLocation();
  const { user } = useAuth();
  const selectedLocationRef = useRef(null);
  const [debugInfo, setDebugInfo] = useState(null);
  
  const passedCartItems = locationState.state?.cartItems || [];
  const [provider, setProvider] = useState(null);
  const [loading, setLoading] = useState(false);
  const [payLoading, setPayLoading] = useState(false);
  const [cartItems, setCartItems] = useState(passedCartItems);
  const [form, setForm] = useState({
    service: '', description: '', scheduledAt: '',
    paymentMode: 'upfront', hours: 1, location: null,
  });

  useEffect(() => {
    api.get(`/providers/${id}`).then(({ data }) => {
      setProvider(data.provider);
      const firstSrv = data.provider.services?.[0];
      setForm(f => ({ ...f, service: firstSrv?.type || '' }));
    });
  }, [id]);

  useEffect(() => {
    if (provider && cartItems.length === 0) {
      const firstSrv = provider.services?.[0];
      const firstSub = firstSrv?.subServices?.[0];
      if (firstSrv && firstSub) {
        setCartItems([{ serviceType: firstSrv.type, name: firstSub.name, price: firstSub.price, qty: 1 }]);
      }
    }
  }, [provider]);

  const baseAmount = cartItems.reduce((sum, item) => sum + (item.price * item.qty), 0) * parseInt(form.hours || 1);
  const pricing = calculateBookingPricing(baseAmount, form.paymentMode);

  const addBhkPackage = (pkg) => {
    setCartItems(prev => {
      const idx = prev.findIndex(item => item.name === pkg.name);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx].qty += 1;
        return copy;
      }
      const type = provider?.services?.some(s => s.type === 'cleaner' || s.type === 'painter')
        ? (provider.services.find(s => s.type === 'cleaner' || s.type === 'painter')?.type)
        : 'other';
      return [...prev, { serviceType: type, name: pkg.name, price: pkg.price, qty: 1 }];
    });
    toast.success(`${pkg.name} added to cart!`);
  };

  const handleBook = async () => {
    const locToUse = form.location || selectedLocationRef.current;
    // fallback service selection: prefer form, then provider default, then cart item
    const serviceToUse = form.service || provider?.services?.[0]?.type || cartItems[0]?.serviceType || '';
    console.log('BOOKING_SUBMIT', { form, cartItems, location: locToUse, address: locToUse?.address, coords: locToUse?.coords, serviceToUse });
    if (cartItems.length === 0)
      return toast.error('Please add at least one service to your booking');
    if (!serviceToUse || !form.scheduledAt || !locToUse?.address || !locToUse?.coords?.lat || !locToUse?.coords?.lon) {
      setDebugInfo({ at: new Date().toISOString(), form, locToUse, serviceToUse });
      return toast.error('Please fill all required fields and select a valid location');
    }

    setLoading(true);
    try {
      const { data } = await api.post('/bookings', {
        providerId: id,
        service: serviceToUse,
        subService: cartItems[0]?.name || '',
        subServices: cartItems.map(item => ({ name: item.name, price: item.price, qty: item.qty })),
        hours: parseInt(form.hours) || 1,
        description: form.description,
        scheduledAt: form.scheduledAt,
        address: locToUse.address,
        amount: baseAmount,
        paymentMode: form.paymentMode,
        location: {
          type: 'Point',
          coordinates: [locToUse.coords.lon, locToUse.coords.lat],
        },
      });

      const bookingId = data.booking?._id || data._id;

      if ((form.paymentMode === 'upfront' || form.paymentMode === 'token_deposit') && pricing.finalPaidAmount > 0) {
        // Initiate Razorpay
        setLoading(false);
        setPayLoading(true);
        try {
          const orderRes = await api.post('/payments/create-order', { bookingId });
          const { orderId, amount: orderAmount, currency, keyId } = orderRes.data;

          initiateRazorpayPayment({
            orderId, amount: orderAmount, currency, keyId, bookingId,
            userName: user?.name || '',
            userEmail: user?.email || '',
            onSuccess: async (response) => {
              try {
                await api.post('/payments/verify', {
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  bookingId,
                });
                toast.success('Payment successful! Booking confirmed 🎉');
                setPayLoading(false);
                navigate('/my-bookings');
              } catch {
                toast.error('Payment verified but confirmation failed. Check My Bookings.');
                setPayLoading(false);
                navigate('/my-bookings');
              }
            },
            onFailure: (msg) => {
              toast.error(msg || 'Payment cancelled');
              setPayLoading(false);
            },
          });
        } catch (err) {
          toast.error(err.response?.data?.message || 'Could not initiate payment');
          setPayLoading(false);
        }
      } else {
        toast.success('Booking created! 🎉 You pay after the service.');
        navigate('/my-bookings');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed');
      setLoading(false);
    }
  };

  if (!provider) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Satoshi' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 40, marginBottom: 12, animation: 'float 2s ease-in-out infinite' }}>🔧</div>
        <div style={{ color: '#8A8A8A' }}>Loading provider...</div>
      </div>
    </div>
  );

  const isProcessing = loading || payLoading;

  return (
    <div style={s.page} className="fade-in-page">
      {debugInfo && (
        <div style={{ position: 'fixed', top: 16, right: 16, zIndex: 99999, background: '#fff', border: '1px solid #FF4500', padding: 12, borderRadius: 8, width: 360, boxShadow: '0 8px 30px rgba(0,0,0,0.12)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong style={{ color: '#CC3700' }}>Debug — location validation failed</strong>
            <button onClick={() => setDebugInfo(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>✕</button>
          </div>
          <div style={{ fontSize: 12, color: '#333', maxHeight: 220, overflow: 'auto', fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}>
            {JSON.stringify(debugInfo, null, 2)}
          </div>
        </div>
      )}
      {/* Razorpay processing overlay */}
      {payLoading && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
          <div style={{ fontSize: 48 }}>💳</div>
          <div style={{ fontFamily: 'Cabinet Grotesk', fontSize: 20, fontWeight: 800, color: '#fff' }}>Opening payment gateway...</div>
          <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)' }}>Please complete payment in the Razorpay window</div>
        </div>
      )}

      {/* Header */}
      <div style={s.header}>
        <button onClick={() => navigate(-1)} style={s.back}>←</button>
        <div style={{ fontFamily: 'Cabinet Grotesk', fontSize: 18, fontWeight: 900 }}>Book Service</div>
        <div style={{ width: 36 }} />
      </div>

      <div style={s.body}>
        {/* Provider card */}
        <div style={s.providerCard}>
          <div style={s.providerAvatar}>
            {provider.user?.avatar
              ? <img src={provider.user.avatar} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
              : <span style={{ fontFamily: 'Cabinet Grotesk', fontSize: 24, fontWeight: 900, color: '#fff' }}>{provider.user?.name?.[0]}</span>}
          </div>
          <div>
            <div style={{ fontFamily: 'Cabinet Grotesk', fontSize: 17, fontWeight: 900 }}>{provider.user?.name}</div>
            <div style={{ fontSize: 13, color: '#8A8A8A', marginTop: 2, textTransform: 'capitalize' }}>
              {provider.services?.map(s => s.customName || s.type).join(', ')}
            </div>
            <div style={{ fontSize: 13, color: '#FF4500', fontWeight: 700, marginTop: 4 }}>⭐ {provider.rating || 'New'} provider</div>
          </div>
        </div>

        {/* Selected Services Cart */}
        <div style={s.section}>
          <div style={s.sectionTitle}>Selected Services <span style={{ color: '#FF4500' }}>*</span></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {cartItems.map((item, idx) => (
              <div key={idx} style={{ ...s.serviceOption, border: '1px dashed #FF4500', background: '#fff5f2' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 20 }}>🛠️</span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{item.name}</div>
                    <div style={{ fontSize: 11, color: '#8A8A8A' }}>₹{item.price} each</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff', border: '1px solid #EDEDED', borderRadius: 100, padding: '3px 8px' }}>
                    <button onClick={() => {
                      setCartItems(prev => {
                        const copy = [...prev];
                        copy[idx].qty -= 1;
                        if (copy[idx].qty <= 0) copy.splice(idx, 1);
                        return copy;
                      });
                    }} style={{ background: 'none', border: 'none', color: '#FF4500', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>-</button>
                    <span style={{ fontSize: 13, fontWeight: 700, minWidth: 14, textAlign: 'center' }}>{item.qty}</span>
                    <button onClick={() => {
                      setCartItems(prev => {
                        const copy = [...prev];
                        copy[idx].qty += 1;
                        return copy;
                      });
                    }} style={{ background: 'none', border: 'none', color: '#FF4500', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>+</button>
                  </div>
                  <div style={{ fontFamily: 'Cabinet Grotesk', fontSize: 15, fontWeight: 800, color: '#FF4500' }}>
                    ₹{item.price * item.qty}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* BHK Packages Selector */}
        {provider.services?.some(s => s.type === 'cleaner' || s.type === 'painter') && (
          <div style={s.section}>
            <div style={s.sectionTitle}>Add BHK Cleaning/Painting Packages</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {(provider.services?.some(s => s.type === 'cleaner') ? BHK_PACKAGES.cleaner : BHK_PACKAGES.painter).map((pkg, idx) => (
                <div key={idx} onClick={() => addBhkPackage(pkg)} style={{ border: '1px solid #EDEDED', background: '#fff', borderRadius: 12, padding: 12, cursor: 'pointer', transition: 'all 0.2s', textAlign: 'center', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }} className="btn-hover">
                  <div style={{ fontSize: 11, color: '#FF4500', fontWeight: 700, marginBottom: 4 }}>PACKAGE</div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#0D0D0D', minHeight: 32 }}>{pkg.name}</div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#FF4500', marginTop: 6 }}>₹{pkg.price}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Description */}
        <div style={s.section}>
          <div style={s.sectionTitle}>Describe the problem</div>
          <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            placeholder="e.g. Kitchen tap leaking since 2 days, needs replacement..."
            rows={3} style={s.textarea} />
        </div>

        {/* Date + Hours */}
        <div style={s.section}>
          <div style={s.sectionTitle}>Schedule <span style={{ color: '#FF4500' }}>*</span></div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 2 }}>
              <label style={s.label}>Date & time</label>
              <input type="datetime-local" value={form.scheduledAt}
                onChange={e => setForm(f => ({ ...f, scheduledAt: e.target.value }))}
                min={new Date().toISOString().slice(0, 16)}
                style={s.input} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={s.label}>Hours</label>
              <select value={form.hours} onChange={e => setForm(f => ({ ...f, hours: e.target.value }))} style={s.input}>
                {[1, 2, 3, 4, 5, 6].map(h => <option key={h} value={h}>{h}h</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Location */}
        <div style={s.section}>
          <div style={s.sectionTitle}>Service location <span style={{ color: '#FF4500' }}>*</span></div>
          <LocationPicker
            value={form.location}
            onChange={loc => { selectedLocationRef.current = loc; setForm(f => ({ ...f, location: loc })); }}
            placeholder="Where should the pro come?"
          />
        </div>

        {/* Payment mode */}
        <div style={s.section}>
          <div style={s.sectionTitle}>Payment</div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {[
              ['upfront', '💳 Pay 100% Upfront'],
              ['token_deposit', '🔒 Pay 15% Token Deposit'],
              ['post_service', '💵 Pay after job']
            ].map(([val, lbl]) => (
              <div key={val} onClick={() => setForm(f => ({ ...f, paymentMode: val }))}
                style={{ ...s.payOption, ...(form.paymentMode === val ? s.payActive : {}), minWidth: '120px' }}>
                {lbl}
              </div>
            ))}
          </div>
          <div style={{ fontSize: 12, color: '#8A8A8A', marginTop: 8 }}>
            {form.paymentMode === 'upfront' && '💡 Pay full amount now via Razorpay — safe, secured, and covered.'}
            {form.paymentMode === 'token_deposit' && '💡 Pay 15% booking deposit now to secure slot, balance paid post-service.'}
            {form.paymentMode === 'post_service' && '💡 Pay 100% after the job is done to your satisfaction.'}
          </div>
        </div>

        {/* Price summary */}
        <div style={s.priceSummary}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: 'rgba(255,255,255,0.8)', marginBottom: 6 }}>
            <span>Cart Items ({form.hours} hour{form.hours > 1 ? 's' : ''})</span>
            <span>{baseAmount > 0 ? formatMoney(baseAmount) : '-'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
            <span>Other Fees (5%)</span>
            <span>{pricing.platformFee > 0 ? formatMoney(pricing.platformFee) : '-'}</span>
          </div>
          {form.paymentMode === 'post_service' ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 6 }}>
              <span>Pay after Service Fee</span>
              <span>{pricing.paymentProcessingFee > 0 ? formatMoney(pricing.paymentProcessingFee) : '-'}</span>
            </div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 6 }}>
              <span>Payment Processing Fee</span>
              <span>{pricing.paymentProcessingFee > 0 ? formatMoney(pricing.paymentProcessingFee) : '-'}</span>
            </div>
          )}

          {form.paymentMode === 'token_deposit' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 6, fontWeight: 'bold' }}>
                <span>Booking Token (15%)</span>
                <span>{formatMoney(pricing.finalPaidAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: '#FFA07A', marginTop: 4 }}>
                <span>Balance Due Later</span>
                <span>{formatMoney(pricing.balanceDue)}</span>
              </div>
            </>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.3)' }}>
            <span style={{ fontFamily: 'Cabinet Grotesk', fontSize: 16, fontWeight: 700, color: 'rgba(255,255,255,0.8)' }}>
              {form.paymentMode === 'upfront' && 'Total Payable Now'}
              {form.paymentMode === 'token_deposit' && 'Token Deposit Now'}
              {form.paymentMode === 'post_service' && 'Pay After Service'}
            </span>
            <span style={{ fontFamily: 'Cabinet Grotesk', fontSize: 28, fontWeight: 900, color: '#fff' }}>
              {pricing.finalPaidAmount > 0 ? formatMoney(pricing.finalPaidAmount) : '-'}
            </span>
          </div>
        </div>

        <button onClick={handleBook} disabled={isProcessing} className="btn-hover" style={{ ...s.bookBtn, opacity: isProcessing ? 0.7 : 1 }}>
          {loading ? 'Creating booking...' : payLoading ? 'Processing payment...' :
            (form.paymentMode === 'upfront' || form.paymentMode === 'token_deposit') && pricing.finalPaidAmount > 0
              ? `Pay ${formatMoney(pricing.finalPaidAmount)} & Confirm ->`
              : `Confirm booking ->${pricing.finalPaidAmount > 0 ? ` ${formatMoney(pricing.finalPaidAmount)}` : ''}`}
        </button>
      </div>
    </div>
  );
}

const s = {
  page: { fontFamily: "'Satoshi',sans-serif", background: '#FAFAF8', minHeight: '100vh', paddingBottom: 40 },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', background: '#fff', borderBottom: '1px solid #EDEDED', position: 'sticky', top: 0, zIndex: 10 },
  back: { width: 36, height: 36, borderRadius: '50%', border: '1.5px solid #EDEDED', background: '#fff', fontSize: 16, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  body: { padding: '16px', maxWidth: 600, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 },
  providerCard: { display: 'flex', gap: 14, background: '#fff', borderRadius: 20, padding: '16px', border: '1px solid #EDEDED', alignItems: 'center' },
  providerAvatar: { width: 56, height: 56, borderRadius: '50%', background: 'linear-gradient(135deg,#FF4500,#CC3700)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' },
  section: { display: 'flex', flexDirection: 'column', gap: 10 },
  sectionTitle: { fontFamily: 'Cabinet Grotesk', fontSize: 16, fontWeight: 900 },
  serviceOption: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', borderRadius: 16, border: '1.5px solid #EDEDED', background: '#fff', cursor: 'pointer', transition: 'all 0.2s' },
  serviceOptionActive: { border: '1.5px solid #FF4500', background: '#fff5f2' },
  label: { fontSize: 12, fontWeight: 700, color: '#8A8A8A', marginBottom: 6, display: 'block' },
  input: { width: '100%', padding: '13px 14px', borderRadius: 12, border: '1.5px solid #EDEDED', fontSize: 14, fontFamily: 'Satoshi', outline: 'none', background: '#fff', boxSizing: 'border-box' },
  textarea: { width: '100%', padding: '13px 14px', borderRadius: 12, border: '1.5px solid #EDEDED', fontSize: 14, fontFamily: 'Satoshi', outline: 'none', resize: 'vertical', background: '#fff' },
  payOption: { flex: 1, padding: '12px', borderRadius: 12, border: '1.5px solid #EDEDED', textAlign: 'center', cursor: 'pointer', fontSize: 13, fontWeight: 600, transition: 'all 0.2s', background: '#fff' },
  payActive: { border: '1.5px solid #FF4500', background: '#fff5f2', color: '#FF4500' },
  priceSummary: { background: 'linear-gradient(135deg,#FF4500,#CC3700)', borderRadius: 20, padding: '20px 20px' },
  bookBtn: { width: '100%', padding: '18px', borderRadius: 100, border: 'none', background: '#0D0D0D', color: '#fff', fontSize: 17, fontWeight: 700, cursor: 'pointer', fontFamily: 'Satoshi' },
};
