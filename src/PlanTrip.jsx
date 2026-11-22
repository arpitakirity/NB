import { useEffect, useMemo, useState } from 'react';

const ACCENT = '#95d5b2';
const GREEN = '#2d6a4f';
const BG = '#050505';

function money(paise) {
  return `₹${Math.round(Number(paise || 0) / 100).toLocaleString('en-IN')}`;
}

async function loadRazorpay() {
  if (window.Razorpay) return true;
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = resolve;
    script.onerror = reject;
    document.body.appendChild(script);
  });
  return !!window.Razorpay;
}

export default function PlanTrip() {
  const [packages, setPackages] = useState([]);
  const [advanceRate, setAdvanceRate] = useState(0.25);
  const [selectedPackage, setSelectedPackage] = useState('');
  const [form, setForm] = useState({
    fullName: '', email: '', phone: '', travelers: 1, travelDate: '', requests: ''
  });
  const [booking, setBooking] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(null);
  const [activeSection, setActiveSection] = useState('best-time');

  useEffect(() => {
    fetch('/api/packages')
      .then(r => r.json())
      .then(data => {
        setPackages(data.packages || []);
        setAdvanceRate(data.advanceRate ?? 0.25);
        if (data.packages?.length) setSelectedPackage(data.packages[0].id);
      })
      .catch(() => setMessage('Could not load travel packages. Make sure the backend is running on port 3000.'));
  }, []);

  const selected = useMemo(
    () => packages.find(p => p.id === selectedPackage),
    [packages, selectedPackage]
  );

  const totalRupees = selected ? selected.price * Number(form.travelers || 1) : 0;
  const advanceRupees = Math.round(totalRupees * advanceRate);

  function update(name, value) {
    setForm(prev => ({ ...prev, [name]: value }));
    setMessage('');
  }

  function scrollToSection(id) {
    const element = document.getElementById(id);
    if (!element) return;

    element.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });

    // Keep the URL/hash in sync without causing a route/navigation change.
    window.history.replaceState(null, '', `#${id}`);
    setActiveSection(id);
  }

  useEffect(() => {
    const sections = ['best-time', 'reach', 'packages', 'booking']
      .map(id => document.getElementById(id))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      entries => {
        const visible = entries
          .filter(entry => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible[0]) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        root: null,
        rootMargin: '-90px 0px -55% 0px',
        threshold: [0.1, 0.25, 0.5, 0.75]
      }
    );

    sections.forEach(section => observer.observe(section));

    const initialHash = window.location.hash.replace('#', '');
    if (sections.some(section => section.id === initialHash)) {
      setActiveSection(initialHash);
      setTimeout(() => {
        document.getElementById(initialHash)?.scrollIntoView({
          behavior: 'auto',
          block: 'start'
        });
      }, 0);
    }

    return () => observer.disconnect();
  }, []);

  async function startBooking(e) {
    e.preventDefault();
    setMessage('');
    setBusy(true);
    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          travelers: Number(form.travelers),
          packageId: selectedPackage,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        const first = data.fields ? Object.values(data.fields)[0] : data.message;
        throw new Error(first || 'Booking could not be created.');
      }
      setBooking(data);
      if (data.demoMode) {
        setBusy(false);
        return;
      }
      await openRazorpay(data);
    } catch (err) {
      setMessage(err.message || 'Something went wrong.');
      setBusy(false);
    }
  }

  async function openRazorpay(data) {
    try {
      await loadRazorpay();
      const options = {
        key: data.razorpayKeyId,
        amount: data.order.amount,
        currency: data.order.currency,
        name: 'North Bengal Tourism',
        description: data.booking.packageName,
        order_id: data.order.id,
        prefill: data.prefill,
        theme: { color: GREEN },
        handler: async (response) => {
          await verifyPayment(response.razorpay_order_id, response.razorpay_payment_id, response.razorpay_signature);
        },
        modal: { ondismiss: () => setBusy(false) },
      };
      const rz = new window.Razorpay(options);
      rz.open();
    } catch {
      setMessage('Payment checkout could not be loaded. Your booking order was created; please try again.');
      setBusy(false);
    }
  }

  async function verifyPayment(orderId, paymentId = 'pay_demo_local', signature = 'demo') {
    setBusy(true);
    try {
      const response = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: signature,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.error || 'Payment verification failed.');
      setSuccess(data);
      setBooking(null);
    } catch (err) {
      setMessage(err.message || 'Payment verification failed.');
    } finally {
      setBusy(false);
    }
  }

  function downloadReceipt() {
    if (!success) return;
    const text = [
      'NORTH BENGAL TOURISM',
      'BOOKING RECEIPT',
      '-----------------------------',
      `Reference: ${success.reference}`,
      `Package: ${success.packageName}`,
      `Advance Paid: ${money(success.advanceAmount)}`,
      `Balance Due: ${money(success.balanceDue)}`,
      '',
      'Payment status: VERIFIED',
      'Thank you for choosing North Bengal Tourism.'
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${success.reference}-receipt.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div style={{ minHeight: '100vh', background: BG, color: '#fff', fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800;900&family=Inter:wght@300;400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        html { scroll-behavior: smooth; }
        section[id] { scroll-margin-top: 82px; }
        .plan-input { width:100%; background:#0b0b0b; border:1px solid #ffffff18; color:#fff; border-radius:12px; padding:13px 14px; outline:none; font:inherit; }
        .plan-input:focus { border-color:#2d6a4f; box-shadow:0 0 0 3px #2d6a4f22; }
        .plan-btn { cursor:pointer; border:0; border-radius:999px; padding:13px 22px; color:#fff; background:linear-gradient(135deg,#2d6a4f,#1b4332); font-weight:700; letter-spacing:.3px; }
        .plan-btn:disabled { opacity:.55; cursor:not-allowed; }
        .plan-card { background:linear-gradient(145deg,#0b0f0c,#080808); border:1px solid #ffffff12; border-radius:20px; padding:24px; transition:.25s; }
        .plan-card:hover { transform:translateY(-4px); border-color:#95d5b244; }
        .plan-link { color:#888; text-decoration:none; font-size:12px; letter-spacing:1.5px; text-transform:uppercase; }
        .plan-link:hover { color:#fff; }
        .plan-link.active { color:#95d5b2; }
        .plan-link.active::after { content:''; display:block; width:100%; height:2px; margin-top:5px; border-radius:999px; background:#95d5b2; }
      `}</style>

      <nav style={{ position:'sticky', top:0, zIndex:20, height:64, padding:'0 5%', display:'flex', alignItems:'center', justifyContent:'space-between', background:'rgba(5,5,5,.9)', backdropFilter:'blur(18px)', borderBottom:'1px solid #ffffff10' }}>
        <a
          href="#top"
          onClick={e => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }}
          style={{ background:'none', border:0, color:'#fff', cursor:'pointer', display:'flex', alignItems:'center', gap:10, fontWeight:700, letterSpacing:1, textDecoration:'none' }}
        >
          <span style={{ width:28, height:28, borderRadius:8, background:'linear-gradient(135deg,#2d6a4f,#95d5b2)', display:'grid', placeItems:'center' }}>🏔</span>
          NORTH BENGAL
        </a>

        <div style={{ display:'flex', gap:24, alignItems:'center' }}>
          {[
            ['best-time', 'Best Time'],
            ['reach', 'How to Reach'],
            ['packages', 'Packages'],
            ['booking', 'Booking']
          ].map(([id, label]) => (
            <a
              key={id}
              className={`plan-link ${activeSection === id ? 'active' : ''}`}
              href={`#${id}`}
              onClick={e => {
                e.preventDefault();
                scrollToSection(id);
              }}
            >
              {label}
            </a>
          ))}
        </div>
      </nav>

      <header id="top" style={{ padding:'110px 6% 80px', position:'relative', overflow:'hidden', background:'radial-gradient(circle at 80% 20%, #1b433233, transparent 35%), linear-gradient(160deg,#071c10,#050505 55%,#0d1a2e)' }}>
        <div style={{ maxWidth:850, margin:'0 auto', textAlign:'center' }}>
          <div style={{ color:GREEN, fontSize:11, letterSpacing:4, textTransform:'uppercase', marginBottom:18 }}>✦ Travel Guide</div>
          <h1 style={{ fontFamily:"'Playfair Display',serif", fontSize:'clamp(44px,7vw,78px)', lineHeight:1.02, margin:'0 0 24px' }}>
            Plan Your <span style={{ color:'transparent', WebkitTextStroke:'1px #95d5b2' }}>North Bengal</span> Journey
          </h1>
          <p style={{ color:'#888', maxWidth:650, margin:'0 auto', lineHeight:1.9, fontSize:16 }}>
            Everything you need in one place — when to visit, how to reach, curated travel packages and a secure booking flow connected to your backend.
          </p>
        </div>
      </header>

      <main style={{ maxWidth:1200, margin:'0 auto', padding:'0 6% 100px' }}>
        <section id="best-time" style={{ padding:'90px 0 30px' }}>
          <div style={{ color:GREEN, fontSize:11, letterSpacing:3, textTransform:'uppercase', marginBottom:12 }}>01 · Best Time</div>
          <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:'clamp(32px,4vw,50px)', margin:'0 0 18px' }}>Choose the season that fits your trip</h2>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))', gap:18, marginTop:30 }}>
            {[
              ['Oct — Nov','Clear mountain views','Excellent for Darjeeling, heritage trips and trekking.'],
              ['Dec — Feb','Cold & crisp hills','Great for winter atmosphere; pack warm layers.'],
              ['Mar — May','Flowers & pleasant weather','A strong all-round period for hills and nature.'],
              ['Jun — Sep','Monsoon','Lush landscapes, but rain can affect hill travel plans.'],
            ].map(([season,title,text]) => <div className="plan-card" key={season}>
              <div style={{ color:ACCENT, fontSize:11, letterSpacing:2, textTransform:'uppercase' }}>{season}</div>
              <h3 style={{ fontSize:20, margin:'12px 0 8px' }}>{title}</h3>
              <p style={{ color:'#777', lineHeight:1.7, fontSize:13 }}>{text}</p>
            </div>)}
          </div>
        </section>

        <section id="reach" style={{ padding:'90px 0 30px' }}>
          <div style={{ color:GREEN, fontSize:11, letterSpacing:3, textTransform:'uppercase', marginBottom:12 }}>02 · How to Reach</div>
          <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:'clamp(32px,4vw,50px)', margin:'0 0 18px' }}>Start from Siliguri, the gateway</h2>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(250px,1fr))', gap:18, marginTop:30 }}>
            {[
              ['✈','By Air','Bagdogra Airport is the main airport gateway. From there, taxis and buses connect to major North Bengal destinations.'],
              ['🚆','By Train','New Jalpaiguri (NJP) is the major rail gateway, with road connections onward to the hills and Dooars.'],
              ['🚙','By Road','Shared taxis, buses and private cars connect Siliguri with Darjeeling, Kalimpong, Mirik and the Dooars.'],
            ].map(([icon,title,text]) => <div className="plan-card" key={title}>
              <div style={{ fontSize:28 }}>{icon}</div><h3 style={{ margin:'14px 0 8px', fontSize:20 }}>{title}</h3>
              <p style={{ color:'#777', lineHeight:1.75, fontSize:13 }}>{text}</p>
            </div>)}
          </div>
        </section>

        <section id="packages" style={{ padding:'90px 0 30px' }}>
          <div style={{ color:GREEN, fontSize:11, letterSpacing:3, textTransform:'uppercase', marginBottom:12 }}>03 · Travel Packages</div>
          <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:'clamp(32px,4vw,50px)', margin:'0 0 18px' }}>Curated journeys</h2>
          <p style={{ color:'#777', lineHeight:1.8 }}>These packages are loaded directly from your Express backend, so prices stay controlled by the server.</p>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(250px,1fr))', gap:18, marginTop:30 }}>
            {packages.map(p => <div className="plan-card" key={p.id}>
              <div style={{ fontSize:30 }}>{p.icon}</div>
              <div style={{ color:ACCENT, fontSize:11, letterSpacing:2, marginTop:14 }}>{p.duration} · {p.elevation}</div>
              <h3 style={{ fontSize:20, margin:'10px 0' }}>{p.name}</h3>
              <p style={{ color:'#777', lineHeight:1.7, fontSize:13, minHeight:66 }}>{p.desc}</p>
              <div style={{ marginTop:18, fontSize:22, fontWeight:800 }}>₹{p.price.toLocaleString('en-IN')} <span style={{ color:'#555', fontSize:11, fontWeight:400 }}>/ person</span></div>
              <button className="plan-btn" style={{ marginTop:16, padding:'10px 16px' }} onClick={() => { setSelectedPackage(p.id); scrollToSection('booking'); }}>Choose Package</button>
            </div>)}
          </div>
        </section>

        <section id="booking" style={{ padding:'90px 0 20px' }}>
          <div style={{ color:GREEN, fontSize:11, letterSpacing:3, textTransform:'uppercase', marginBottom:12 }}>04 · Booking & Payment</div>
          <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:'clamp(32px,4vw,50px)', margin:'0 0 18px' }}>Reserve your journey</h2>
          <p style={{ color:'#777', lineHeight:1.8, marginBottom:28 }}>Pay a 25% advance. The final amount is calculated by the backend from its package catalogue.</p>

          <div style={{ display:'grid', gridTemplateColumns:'minmax(0,1.15fr) minmax(280px,.85fr)', gap:24, alignItems:'start' }}>
            <form onSubmit={startBooking} className="plan-card">
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
                <label>Full name<input className="plan-input" required value={form.fullName} onChange={e=>update('fullName',e.target.value)} placeholder="Your name" /></label>
                <label>Email<input className="plan-input" type="email" required value={form.email} onChange={e=>update('email',e.target.value)} placeholder="you@example.com" /></label>
                <label>Phone<input className="plan-input" required value={form.phone} onChange={e=>update('phone',e.target.value)} placeholder="+91 9876543210" /></label>
                <label>Travel date<input className="plan-input" type="date" required value={form.travelDate} onChange={e=>update('travelDate',e.target.value)} /></label>
                <label style={{ gridColumn:'1 / -1' }}>Package<select className="plan-input" value={selectedPackage} onChange={e=>setSelectedPackage(e.target.value)} required>{packages.map(p=><option key={p.id} value={p.id}>{p.name} — ₹{p.price.toLocaleString('en-IN')}/person</option>)}</select></label>
                <label>Travellers<input className="plan-input" type="number" min="1" max="20" value={form.travelers} onChange={e=>update('travelers',e.target.value)} /></label>
                <label>Special requests<input className="plan-input" value={form.requests} onChange={e=>update('requests',e.target.value)} placeholder="Optional" /></label>
              </div>
              {message && <div style={{ marginTop:16, color:'#ffb4b4', background:'#351616', border:'1px solid #7a3030', borderRadius:12, padding:12, fontSize:13 }}>{message}</div>}
              <button className="plan-btn" disabled={busy || !selected} style={{ width:'100%', marginTop:20 }}>{busy ? 'Processing…' : `Continue to Payment · ₹${advanceRupees.toLocaleString('en-IN')} advance`}</button>
            </form>

            <aside className="plan-card" style={{ position:'sticky', top:90 }}>
              <div style={{ color:ACCENT, fontSize:11, letterSpacing:2, textTransform:'uppercase' }}>Your trip</div>
              <h3 style={{ fontSize:22, margin:'12px 0 20px' }}>{selected?.name || 'Select a package'}</h3>
              <div style={{ display:'grid', gap:12, color:'#888', fontSize:14 }}>
                <div style={{ display:'flex', justifyContent:'space-between' }}><span>Travellers</span><strong style={{color:'#fff'}}>{form.travelers}</strong></div>
                <div style={{ display:'flex', justifyContent:'space-between' }}><span>Total</span><strong style={{color:'#fff'}}>₹{totalRupees.toLocaleString('en-IN')}</strong></div>
                <div style={{ height:1, background:'#ffffff12' }} />
                <div style={{ display:'flex', justifyContent:'space-between' }}><span>Advance ({Math.round(advanceRate*100)}%)</span><strong style={{color:ACCENT}}>{money(advanceRupees*100)}</strong></div>
              </div>
              <p style={{ color:'#555', fontSize:12, lineHeight:1.7, marginTop:20 }}>Payment is currently in DEMO mode when Razorpay keys are not configured. No real money is charged in demo mode.</p>
            </aside>
          </div>
        </section>
      </main>

      {booking?.demoMode && <div style={{ position:'fixed', inset:0, zIndex:50, background:'#000b', display:'grid', placeItems:'center', padding:20 }}>
        <div style={{ width:'min(480px,100%)', background:'#0b0b0b', border:'1px solid #ffffff18', borderRadius:24, padding:28, boxShadow:'0 30px 100px #000' }}>
          <div style={{ color:ACCENT, fontSize:11, letterSpacing:3, textTransform:'uppercase' }}>Demo Payment</div>
          <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:34, margin:'12px 0' }}>Confirm advance payment</h2>
          <p style={{ color:'#777', lineHeight:1.7 }}>Reference <strong style={{color:'#fff'}}>{booking.reference}</strong></p>
          <div style={{ fontSize:32, fontWeight:800, margin:'18px 0 24px' }}>{money(booking.order.amount)}</div>
          <button className="plan-btn" disabled={busy} style={{ width:'100%' }} onClick={() => verifyPayment(booking.order.id)}>{busy ? 'Verifying…' : 'Simulate Successful Payment'}</button>
          <button onClick={()=>{setBooking(null);setBusy(false)}} style={{ width:'100%', marginTop:10, background:'transparent', border:0, color:'#666', padding:10, cursor:'pointer' }}>Cancel</button>
        </div>
      </div>}

      {success && <div style={{ position:'fixed', inset:0, zIndex:60, background:'#000b', display:'grid', placeItems:'center', padding:20 }}>
        <div style={{ width:'min(500px,100%)', background:'#0b0b0b', border:'1px solid #95d5b233', borderRadius:24, padding:30, textAlign:'center' }}>
          <div style={{ fontSize:48 }}>✓</div>
          <div style={{ color:ACCENT, letterSpacing:3, fontSize:11, textTransform:'uppercase' }}>Booking Confirmed</div>
          <h2 style={{ fontFamily:"'Playfair Display',serif", fontSize:36, margin:'10px 0' }}>{success.reference}</h2>
          <p style={{ color:'#777', lineHeight:1.7 }}>{success.packageName}</p>
          <p style={{ color:'#aaa' }}>Advance paid: <strong style={{color:'#fff'}}>{money(success.advanceAmount)}</strong></p>
          <p style={{ color:'#777', fontSize:13 }}>Balance due: {money(success.balanceDue)}</p>
          <div style={{ display:'flex', gap:10, marginTop:24 }}>
            <button className="plan-btn" style={{ flex:1 }} onClick={downloadReceipt}>Download Receipt</button>
            <button className="plan-btn" style={{ flex:1, background:'#111', border:'1px solid #ffffff18' }} onClick={()=>setSuccess(null)}>Close</button>
          </div>
        </div>
      </div>}
    </div>
  );
}
