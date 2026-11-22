import { useEffect, useMemo, useState } from 'react';

const ACCENT = '#95d5b2';
const GREEN = '#2d6a4f';
const BG = '#050505';

function money(paise) {
  return `₹${Math.round(Number(paise || 0) / 100).toLocaleString('en-IN')}`;
}

function statusStyle(status) {
  const map = {
    paid: { color: '#95d5b2', bg: '#123323', border: '#2d6a4f55' },
    pending: { color: '#f4c95d', bg: '#30270d', border: '#8d6d1855' },
    failed: { color: '#ff9f9f', bg: '#351616', border: '#7a303055' },
    cancelled: { color: '#aaa', bg: '#171717', border: '#ffffff18' },
  };
  return map[status] || map.pending;
}

export default function AdminBookings({ onBack }) {
  const [adminKey, setAdminKey] = useState(() => sessionStorage.getItem('northbengal_admin_key') || '');
  const [draftKey, setDraftKey] = useState('');
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  async function loadData(key = adminKey) {
    if (!key) return;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ limit: '200' });
      if (search.trim()) params.set('search', search.trim());
      if (status !== 'all') params.set('status', status);
      const response = await fetch(`/api/admin/bookings?${params}`, {
        headers: { 'x-admin-key': key },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.error || 'Could not load bookings.');
      setBookings(data.bookings || []);
      setStats(data.stats || null);
      sessionStorage.setItem('northbengal_admin_key', key);
      setAdminKey(key);
    } catch (err) {
      if (String(err.message).includes('unauthorized')) {
        sessionStorage.removeItem('northbengal_admin_key');
        setAdminKey('');
      }
      setError(err.message || 'Could not load bookings.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (adminKey) loadData(adminKey);
    // Initial admin load only. Search/filter uses the refresh button to avoid
    // making a request on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => bookings, [bookings]);

  async function deleteBooking(reference) {
    if (!window.confirm(`Delete booking ${reference}? This cannot be undone.`)) return;
    setError('');
    try {
      const response = await fetch(`/api/admin/bookings/${encodeURIComponent(reference)}`, {
        method: 'DELETE',
        headers: { 'x-admin-key': adminKey },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.error || 'Could not delete booking.');
      setSelected(null);
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not delete booking.');
    }
  }

  async function changeStatus(reference, nextStatus) {
    setError('');
    try {
      const response = await fetch(`/api/admin/bookings/${encodeURIComponent(reference)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': adminKey },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.error || 'Could not update status.');
      await loadData();
      setSelected(null);
    } catch (err) {
      setError(err.message || 'Could not update status.');
    }
  }

  function exportCsv() {
    const headers = ['Reference','Name','Email','Phone','Package','Travellers','Travel Date','Total','Advance','Status','Payment ID','Created At'];
    const rows = filtered.map(b => [
      b.reference, b.name, b.email, b.phone, b.package, b.travelers, b.travelDate,
      money(b.totalAmount), money(b.advanceAmount), b.status, b.paymentId || '', b.createdAt,
    ]);
    const csv = [headers, ...rows].map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'north-bengal-bookings.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!adminKey) {
    return (
      <div style={{ minHeight:'100vh', background:BG, color:'#fff', fontFamily:"'Inter',sans-serif", display:'grid', placeItems:'center', padding:24 }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800;900&family=Inter:wght@300;400;500;600;700&display=swap'); *{box-sizing:border-box}.admin-input{width:100%;background:#0b0b0b;border:1px solid #ffffff18;color:#fff;border-radius:12px;padding:14px;outline:none;font:inherit}.admin-input:focus{border-color:${GREEN}}`}</style>
        <div style={{ width:'min(460px,100%)', background:'linear-gradient(145deg,#0b0f0c,#080808)', border:'1px solid #ffffff12', borderRadius:24, padding:32 }}>
          <button onClick={onBack} style={{ background:'none', border:0, color:'#777', cursor:'pointer', marginBottom:28 }}>← Back to website</button>
          <div style={{ color:GREEN, fontSize:11, letterSpacing:3, textTransform:'uppercase' }}>North Bengal Tourism</div>
          <h1 style={{ fontFamily:"'Playfair Display',serif", fontSize:42, margin:'10px 0 12px' }}>Admin Bookings</h1>
          <p style={{ color:'#777', lineHeight:1.7, fontSize:14 }}>Enter your admin key to view and manage customer bookings.</p>
          <input className="admin-input" type="password" value={draftKey} onChange={e=>setDraftKey(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){setAdminKey(draftKey);loadData(draftKey)}}} placeholder="Admin API key" />
          {error && <div style={{marginTop:12,color:'#ffb4b4',background:'#351616',border:'1px solid #7a3030',borderRadius:12,padding:12,fontSize:13}}>{error}</div>}
          <button onClick={()=>{setAdminKey(draftKey);loadData(draftKey)}} disabled={!draftKey} style={{width:'100%',marginTop:16,border:0,borderRadius:999,padding:14,color:'#fff',background:`linear-gradient(135deg,${GREEN},#1b4332)`,fontWeight:700,cursor:'pointer'}}>Open Dashboard</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight:'100vh', background:BG, color:'#fff', fontFamily:"'Inter',sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800;900&family=Inter:wght@300;400;500;600;700&display=swap'); *{box-sizing:border-box}.admin-input{background:#0b0b0b;border:1px solid #ffffff18;color:#fff;border-radius:10px;padding:10px 12px;outline:none;font:inherit}.admin-input:focus{border-color:${GREEN}}.admin-btn{border:1px solid #ffffff15;background:#101010;color:#fff;border-radius:10px;padding:10px 14px;cursor:pointer}.admin-btn:hover{border-color:#95d5b244}.admin-table{width:100%;border-collapse:collapse;min-width:980px}.admin-table th{color:#666;font-size:10px;letter-spacing:1.5px;text-transform:uppercase;text-align:left;padding:14px;border-bottom:1px solid #ffffff12}.admin-table td{padding:14px;border-bottom:1px solid #ffffff0b;color:#bbb;font-size:13px}.admin-table tr:hover td{background:#ffffff03}`}</style>
      <nav style={{height:64,padding:'0 5%',display:'flex',alignItems:'center',justifyContent:'space-between',background:'rgba(5,5,5,.92)',backdropFilter:'blur(18px)',borderBottom:'1px solid #ffffff10',position:'sticky',top:0,zIndex:20}}>
        <button onClick={onBack} style={{background:'none',border:0,color:'#fff',cursor:'pointer',display:'flex',alignItems:'center',gap:10,fontWeight:700,letterSpacing:1}}><span style={{width:28,height:28,borderRadius:8,background:'linear-gradient(135deg,#2d6a4f,#95d5b2)',display:'grid',placeItems:'center'}}>🏔</span>NORTH BENGAL</button>
        <button className="admin-btn" onClick={()=>{sessionStorage.removeItem('northbengal_admin_key');setAdminKey('');setDraftKey('');}}>Log out</button>
      </nav>

      <main style={{maxWidth:1300,margin:'0 auto',padding:'70px 5% 100px'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'end',gap:20,flexWrap:'wrap'}}>
          <div><div style={{color:GREEN,fontSize:11,letterSpacing:3,textTransform:'uppercase'}}>Management</div><h1 style={{fontFamily:"'Playfair Display',serif",fontSize:'clamp(40px,6vw,64px)',margin:'8px 0 12px'}}>Booking Dashboard</h1><p style={{color:'#777',margin:0}}>View customer information, payments and trip reservations.</p></div>
          <div style={{display:'flex',gap:10}}><button className="admin-btn" onClick={exportCsv}>Export CSV</button><button className="admin-btn" onClick={()=>loadData()}>↻ Refresh</button></div>
        </div>

        {stats && <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:14,marginTop:36}}>
          {[['Total Bookings',stats.total],['Paid',stats.paid],['Pending',stats.pending],['Advance Collected',money(stats.advanceCollected)]].map(([label,value])=><div key={label} style={{background:'linear-gradient(145deg,#0b0f0c,#080808)',border:'1px solid #ffffff12',borderRadius:18,padding:20}}><div style={{color:'#666',fontSize:10,letterSpacing:1.5,textTransform:'uppercase'}}>{label}</div><div style={{fontSize:28,fontWeight:800,marginTop:8}}>{value}</div></div>)}
        </div>}

        <div style={{display:'flex',gap:10,marginTop:30,flexWrap:'wrap'}}>
          <input className="admin-input" style={{flex:'1 1 280px'}} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, email, phone, reference or package" />
          <select className="admin-input" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All statuses</option><option value="paid">Paid</option><option value="pending">Pending</option><option value="failed">Failed</option><option value="cancelled">Cancelled</option></select>
          <button className="admin-btn" onClick={()=>loadData()}>Apply filters</button>
        </div>

        {error && <div style={{marginTop:16,color:'#ffb4b4',background:'#351616',border:'1px solid #7a3030',borderRadius:12,padding:12,fontSize:13}}>{error}</div>}

        <div style={{marginTop:22,border:'1px solid #ffffff12',borderRadius:18,overflow:'auto',background:'#080808'}}>
          {loading ? <div style={{padding:50,textAlign:'center',color:'#777'}}>Loading bookings…</div> : filtered.length === 0 ? <div style={{padding:50,textAlign:'center',color:'#777'}}>No bookings found.</div> : <table className="admin-table"><thead><tr><th>Reference</th><th>Customer</th><th>Package</th><th>Trip</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>{filtered.map(b=>{const s=statusStyle(b.status);return <tr key={b.reference}><td><strong style={{color:'#fff'}}>{b.reference}</strong><div style={{color:'#555',fontSize:11,marginTop:4}}>{b.createdAt}</div></td><td><strong style={{color:'#fff'}}>{b.name}</strong><div>{b.email}</div><div>{b.phone}</div></td><td>{b.package}</td><td>{b.travelDate}<div style={{color:'#666'}}>{b.travelers} traveller{b.travelers===1?'':'s'}</div></td><td><strong style={{color:'#fff'}}>{money(b.totalAmount)}</strong><div style={{color:ACCENT,fontSize:11}}>Advance {money(b.advanceAmount)}</div></td><td><span style={{display:'inline-block',padding:'6px 9px',borderRadius:999,color:s.color,background:s.bg,border:`1px solid ${s.border}`,fontSize:11,textTransform:'uppercase',letterSpacing:1}}>{b.status}</span></td><td><button className="admin-btn" onClick={()=>setSelected(b)}>View</button></td></tr>})}</tbody></table>}
        </div>
      </main>

      {selected && <div style={{position:'fixed',inset:0,zIndex:50,background:'#000b',display:'grid',placeItems:'center',padding:20}} onClick={()=>setSelected(null)}>
        <div onClick={e=>e.stopPropagation()} style={{width:'min(620px,100%)',maxHeight:'90vh',overflow:'auto',background:'#0b0b0b',border:'1px solid #ffffff18',borderRadius:24,padding:28}}>
          <div style={{display:'flex',justifyContent:'space-between',gap:20}}><div><div style={{color:GREEN,fontSize:11,letterSpacing:2}}>BOOKING</div><h2 style={{fontFamily:"'Playfair Display',serif",fontSize:34,margin:'8px 0'}}>{selected.reference}</h2></div><button className="admin-btn" onClick={()=>setSelected(null)}>Close</button></div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginTop:20}}>{[['Customer',selected.name],['Email',selected.email],['Phone',selected.phone],['Package',selected.package],['Travellers',selected.travelers],['Travel date',selected.travelDate],['Total',money(selected.totalAmount)],['Advance',money(selected.advanceAmount)],['Payment ID',selected.paymentId || '—'],['Created',selected.createdAt]].map(([label,value])=><div key={label} style={{background:'#070707',border:'1px solid #ffffff0d',borderRadius:12,padding:13}}><div style={{color:'#555',fontSize:10,textTransform:'uppercase',letterSpacing:1}}>{label}</div><div style={{color:'#ddd',fontSize:13,marginTop:6,wordBreak:'break-word'}}>{value}</div></div>)}</div>
          <div style={{marginTop:14,background:'#070707',border:'1px solid #ffffff0d',borderRadius:12,padding:13}}><div style={{color:'#555',fontSize:10,textTransform:'uppercase',letterSpacing:1}}>Special requests</div><div style={{color:'#bbb',fontSize:13,marginTop:6,lineHeight:1.6}}>{selected.requests || 'None'}</div></div>
          <div style={{display:'flex',gap:10,marginTop:20,flexWrap:'wrap'}}><select className="admin-input" value={selected.status} onChange={e=>changeStatus(selected.reference,e.target.value)}><option value="pending">Pending</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="cancelled">Cancelled</option></select><button className="admin-btn" style={{color:'#ff9f9f',borderColor:'#7a303055'}} onClick={()=>deleteBooking(selected.reference)}>Delete booking</button></div>
        </div>
      </div>}
    </div>
  );
}
