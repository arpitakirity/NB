import { useState, useEffect, useRef } from "react";
import PlanTrip from "./PlanTrip.jsx";
import AdminBookings from "./AdminBookings.jsx";

const spots = [
  {
    id: 1,
    name: "Darjeeling",
    tagline: "Queen of the Hills",
    desc: "Iconic hill station famed for its tea gardens, sweeping Himalayan vistas, and the legendary Toy Train UNESCO World Heritage ride.",
    img: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d8/Darjeeling_Tea_Garden.jpg/1200px-Darjeeling_Tea_Garden.jpg",
    fallback: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=800",
    tags: ["Hill Station", "Tea Gardens", "UNESCO"],
    color: "#2D6A4F",
    accent: "#95D5B2",
    season: "Oct – May",
    distance: "77 km from Siliguri",
  },
  {
    id: 2,
    name: "Tiger Hill",
    tagline: "Sunrise Over Kanchenjunga",
    desc: "At 2590m, witness the world's third-highest peak bathed in golden dawn light. The sunrise here is among India's most breathtaking spectacles.",
    img: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/33/Kangchenjunga_from_Tiger_Hill.jpg/1200px-Kangchenjunga_from_Tiger_Hill.jpg",
    fallback: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800",
    tags: ["Sunrise", "Trekking", "Viewpoint"],
    color: "#7B3F00",
    accent: "#F4A460",
    season: "Nov – Apr",
    distance: "11 km from Darjeeling",
  },
  {
    id: 3,
    name: "Dooars",
    tagline: "Gateway to Bhutan",
    desc: "A lush corridor of tea estates, dense forests and wildlife sanctuaries stretching to Bhutan's border — home to elephants, leopards and rare birds.",
    img: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Jaldapara_National_Park.jpg/1200px-Jaldapara_National_Park.jpg",
    fallback: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800",
    tags: ["Wildlife", "Forest", "Safari"],
    color: "#1B4332",
    accent: "#74C69D",
    season: "Nov – Jun",
    distance: "120 km from Siliguri",
  },
  {
    id: 4,
    name: "Kalimpong",
    tagline: "City of Flowers",
    desc: "A serene hill town draped in orchids and cacti, scattered with Buddhist monasteries and Tibetan craft markets on the banks of Teesta.",
    img: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/Durpin_Monastery_Kalimpong.jpg/1200px-Durpin_Monastery_Kalimpong.jpg",
    fallback: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800",
    tags: ["Monastery", "Flowers", "Culture"],
    color: "#4A1942",
    accent: "#DA77F2",
    season: "Sep – Jun",
    distance: "50 km from Siliguri",
  },
  {
    id: 5,
    name: "Mirik",
    tagline: "The Emerald Lake",
    desc: "Smiley Lake (Sumendu Lake) mirrors pine-draped hills in perfect stillness. Pedal boats, aromatic tea gardens and cool mists define this gem.",
    img: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Mirik_Lake_WB.jpg/1200px-Mirik_Lake_WB.jpg",
    fallback: "https://images.unsplash.com/photo-1501854140801-50d01698950b?w=800",
    tags: ["Lake", "Boating", "Tea"],
    color: "#023E8A",
    accent: "#90E0EF",
    season: "Sep – Jun",
    distance: "52 km from Darjeeling",
  },
  {
    id: 6,
    name: "Jaldapara",
    tagline: "Rhino Territory",
    desc: "India's second-largest sanctuary for the one-horned rhinoceros. Elephant safaris through tall grasslands and dense sal forests reveal wild Bengal.",
    img: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/One_horned_rhino_grazing.jpg/1200px-One_horned_rhino_grazing.jpg",
    fallback: "https://images.unsplash.com/photo-1564760055775-d63b17a55c44?w=800",
    tags: ["Rhino", "Safari", "National Park"],
    color: "#6B3A2A",
    accent: "#D4956A",
    season: "Oct – Jun",
    distance: "130 km from Siliguri",
  },
  {
    id: 7,
    name: "Sandakphu",
    tagline: "Sleeping Buddha Trek",
    desc: "West Bengal's highest peak at 3636m reveals four of the world's five highest summits in one panoramic sweep — Everest, Kanchenjunga, Lhotse, Makalu.",
    img: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Sandakfu.jpg/1200px-Sandakfu.jpg",
    fallback: "https://images.unsplash.com/photo-1551632811-561732d1e306?w=800",
    tags: ["Trekking", "Peak", "Himalaya"],
    color: "#1A1A2E",
    accent: "#A8DADC",
    season: "Apr – Jun, Oct – Dec",
    distance: "57 km from Darjeeling",
  },
  {
    id: 8,
    name: "Cooch Behar",
    tagline: "Royal Heritage",
    desc: "The Cooch Behar Palace, modelled on Buckingham Palace, stands as a grand reminder of the princely state era amidst lush Terai landscapes.",
    img: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/Coochbehar_Palace.JPG/1200px-Coochbehar_Palace.JPG",
    fallback: "https://images.unsplash.com/photo-1582555172866-f73bb12a2ab3?w=800",
    tags: ["Heritage", "Palace", "History"],
    color: "#5C3317",
    accent: "#D4A96A",
    season: "Oct – Mar",
    distance: "155 km from Siliguri",
  },
  {
    id: 9,
    name: "Neora Valley",
    tagline: "Last Pristine Forest",
    desc: "One of India's richest biodiversity hotspots — dense cloud forests home to the elusive Red Panda, clouded leopard and over 500 bird species.",
    img: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Red_Panda.jpg/1200px-Red_Panda.jpg",
    fallback: "https://images.unsplash.com/photo-1540479859555-17af45c78602?w=800",
    tags: ["Red Panda", "Biodiversity", "Forest"],
    color: "#1A472A",
    accent: "#82C341",
    season: "Mar – May, Oct – Dec",
    distance: "70 km from Darjeeling",
  },
];

const stats = [
  { value: "9+", label: "UNESCO Sites" },
  { value: "3636m", label: "Highest Peak" },
  { value: "500+", label: "Bird Species" },
  { value: "4", label: "Districts" },
];

function useInView(threshold = 0.15) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); obs.disconnect(); } }, { threshold });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return [ref, inView];
}

function ParticleCanvas() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    const pts = Array.from({ length: 60 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2 + 0.5,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      o: Math.random() * 0.5 + 0.1,
    }));
    let raf;
    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pts.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${p.o})`;
        ctx.fill();
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
      });
      raf = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />;
}

function SpotCard({ spot, index }) {
  const [ref, inView] = useInView();
  const [imgError, setImgError] = useState(false);
  const [hovered, setHovered] = useState(false);

  return (
    <div
      ref={ref}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? "translateY(0) scale(1)" : "translateY(40px) scale(0.97)",
        transition: `opacity 0.6s ease ${index * 0.07}s, transform 0.6s ease ${index * 0.07}s`,
        borderRadius: 20,
        overflow: "hidden",
        background: "#0a0a0a",
        border: `1px solid ${hovered ? spot.accent + "66" : "#ffffff18"}`,
        cursor: "pointer",
        position: "relative",
        boxShadow: hovered ? `0 20px 60px ${spot.color}55` : "0 4px 24px #00000055",
        transition2: "box-shadow 0.3s ease, border-color 0.3s ease",
      }}
    >
      {/* Image */}
      <div style={{ height: 220, overflow: "hidden", position: "relative" }}>
        <img
          src={imgError ? spot.fallback : spot.img}
          onError={() => setImgError(true)}
          alt={spot.name}
          style={{
            width: "100%", height: "100%", objectFit: "cover",
            transform: hovered ? "scale(1.08)" : "scale(1)",
            transition: "transform 0.6s ease",
            filter: "brightness(0.82)",
          }}
        />
        <div style={{
          position: "absolute", inset: 0,
          background: `linear-gradient(to top, ${spot.color}ee 0%, transparent 55%)`,
        }} />
        <div style={{
          position: "absolute", bottom: 14, left: 16,
          display: "flex", gap: 6, flexWrap: "wrap",
        }}>
          {spot.tags.map(t => (
            <span key={t} style={{
              background: spot.accent + "33",
              backdropFilter: "blur(8px)",
              border: `1px solid ${spot.accent}55`,
              color: spot.accent,
              fontSize: 10, fontWeight: 700, letterSpacing: 1,
              padding: "3px 9px", borderRadius: 20,
              textTransform: "uppercase",
            }}>{t}</span>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: "18px 20px 22px" }}>
        <div style={{ marginBottom: 4 }}>
          <span style={{ color: spot.accent, fontSize: 11, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase" }}>
            {spot.tagline}
          </span>
        </div>
        <h3 style={{ color: "#fff", fontSize: 22, fontWeight: 800, margin: "0 0 8px", fontFamily: "'Playfair Display', serif" }}>
          {spot.name}
        </h3>
        <p style={{ color: "#aaa", fontSize: 13, lineHeight: 1.7, margin: "0 0 16px" }}>
          {spot.desc}
        </p>
        <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #ffffff12", paddingTop: 14 }}>
          <div>
            <div style={{ color: "#555", fontSize: 10, letterSpacing: 1, textTransform: "uppercase", marginBottom: 2 }}>Best Season</div>
            <div style={{ color: "#ddd", fontSize: 12, fontWeight: 600 }}>{spot.season}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ color: "#555", fontSize: 10, letterSpacing: 1, textTransform: "uppercase", marginBottom: 2 }}>Distance</div>
            <div style={{ color: "#ddd", fontSize: 12, fontWeight: 600 }}>{spot.distance}</div>
          </div>
        </div>
      </div>

      {/* Glow dot */}
      <div style={{
        position: "absolute", top: 16, right: 16,
        width: 8, height: 8, borderRadius: "50%",
        background: spot.accent,
        boxShadow: `0 0 10px ${spot.accent}`,
        opacity: hovered ? 1 : 0.4,
        transition: "opacity 0.3s",
      }} />
    </div>
  );
}

function StatBox({ value, label, delay }) {
  const [ref, inView] = useInView();
  return (
    <div ref={ref} style={{
      textAlign: "center",
      opacity: inView ? 1 : 0,
      transform: inView ? "translateY(0)" : "translateY(20px)",
      transition: `all 0.7s ease ${delay}s`,
    }}>
      <div style={{ fontSize: 42, fontWeight: 900, color: "#fff", fontFamily: "'Playfair Display', serif", lineHeight: 1.1 }}>{value}</div>
      <div style={{ fontSize: 12, color: "#888", letterSpacing: 2, textTransform: "uppercase", marginTop: 4 }}>{label}</div>
    </div>
  );
}

export default function NorthBengal() {
  const [filter, setFilter] = useState("All");
  const [scrollY, setScrollY] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [page, setPage] = useState(window.location.hash);
  const heroRef = useRef(null);

  const allTags = ["All", ...Array.from(new Set(spots.flatMap(s => s.tags)))];
  const filtered = filter === "All" ? spots : spots.filter(s => s.tags.includes(filter));

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY);
    const onHash = () => setPage(window.location.hash);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", onHash);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", onHash);
    };
  }, []);

  if (page === "#plan-trip") {
    return <PlanTrip onBack={() => { window.location.hash = ""; setPage(""); window.scrollTo(0, 0); }} />;
  }

  if (page === "#admin-bookings") {
    return <AdminBookings onBack={() => { window.location.hash = ""; setPage(""); window.scrollTo(0, 0); }} />;
  }

  return (
    <div style={{ background: "#050505", minHeight: "100vh", fontFamily: "'Inter', sans-serif", overflowX: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800;900&family=Inter:wght@300;400;500;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #111; }
        ::-webkit-scrollbar-thumb { background: #2d6a4f; border-radius: 4px; }
        .filter-btn { cursor: pointer; border: 1px solid #333; background: transparent; color: #888; padding: 7px 18px; border-radius: 50px; font-size: 12px; letter-spacing: 1px; text-transform: uppercase; font-family: inherit; transition: all 0.25s; }
        .filter-btn:hover { border-color: #666; color: #ddd; }
        .filter-btn.active { background: #2d6a4f; border-color: #2d6a4f; color: #fff; }
        .explore-btn { cursor: pointer; background: linear-gradient(135deg, #2d6a4f, #1b4332); color: #fff; border: none; padding: 16px 36px; border-radius: 50px; font-size: 15px; font-weight: 600; font-family: inherit; letter-spacing: 0.5px; transition: all 0.3s; box-shadow: 0 4px 30px #2d6a4f55; }
        .explore-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 40px #2d6a4f88; }
        .nav-link { color: #888; text-decoration: none; font-size: 13px; letter-spacing: 1px; text-transform: uppercase; transition: color 0.2s; }
        .nav-link:hover { color: #fff; }
        @keyframes floatUp { from { opacity:0; transform:translateY(60px); } to { opacity:1; transform:translateY(0); } }
        @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
        @keyframes pulse { 0%,100%{ transform:scale(1); } 50%{ transform:scale(1.05); } }
        @keyframes scrollLine { from { transform: scaleY(0); } to { transform: scaleY(1); } }
        @keyframes marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
      `}</style>

      {/* NAV */}
      <nav style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
        background: scrollY > 60 ? "rgba(5,5,5,0.92)" : "transparent",
        backdropFilter: scrollY > 60 ? "blur(20px)" : "none",
        borderBottom: scrollY > 60 ? "1px solid #ffffff10" : "none",
        transition: "all 0.3s",
        padding: "0 5%",
        display: "flex", alignItems: "center", justifyContent: "space-between", height: 64,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, background: "linear-gradient(135deg, #2d6a4f, #95d5b2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ color: "#fff", fontSize: 14 }}>🏔</span>
          </div>
          <span style={{ color: "#fff", fontWeight: 700, fontSize: 14, letterSpacing: 1 }}>NORTH BENGAL</span>
        </div>
        <div style={{ display: "flex", gap: 32 }}>
          {["Destinations", "Nature", "Culture"].map(l => (
            <a key={l} href={l === "Destinations" ? "#destinations" : "#"} className="nav-link">{l}</a>
          ))}
          <a href="#plan-trip" className="nav-link">Plan Trip</a>
        </div>
        <button className="explore-btn" style={{ padding: "9px 22px", fontSize: 12 }} onClick={() => { window.location.hash = "plan-trip"; setPage("#plan-trip"); }}>Book Now</button>
      </nav>

      {/* HERO */}
      <section ref={heroRef} style={{
        minHeight: "100vh", position: "relative", display: "flex", alignItems: "center",
        overflow: "hidden",
      }}>
        {/* Background layers */}
        <div style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(160deg, #071c10 0%, #0a0a0a 40%, #0d1a2e 100%)",
        }} />
        <ParticleCanvas />

        {/* Mountain silhouette SVG */}
        <svg style={{ position: "absolute", bottom: 0, left: 0, right: 0, width: "100%", opacity: 0.18 }} viewBox="0 0 1440 300" preserveAspectRatio="none">
          <path d="M0 300 L0 200 L120 100 L240 160 L380 60 L500 130 L620 40 L740 110 L860 50 L980 140 L1100 80 L1200 150 L1320 90 L1440 170 L1440 300 Z" fill="#2d6a4f" />
          <path d="M0 300 L0 240 L180 180 L300 210 L450 140 L570 190 L680 120 L820 200 L940 160 L1060 210 L1200 170 L1320 210 L1440 180 L1440 300 Z" fill="#1b4332" />
        </svg>

        {/* Floating image collage */}
        <div style={{ position: "absolute", right: "5%", top: "50%", transform: "translateY(-50%)", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, width: 380, opacity: 0.75 }}>
          {[spots[0], spots[4], spots[6], spots[2]].map((s, i) => (
            <div key={s.id} style={{
              borderRadius: 16, overflow: "hidden", height: i === 0 ? 180 : i === 3 ? 180 : 140,
              animation: `floatUp 1s ease ${0.3 + i * 0.15}s both`,
              border: "1px solid #ffffff15",
            }}>
              <img
                src={s.img} alt={s.name}
                onError={(e) => { e.target.src = s.fallback; }}
                style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.7) saturate(0.9)" }}
              />
            </div>
          ))}
        </div>

        {/* Hero text */}
        <div style={{ position: "relative", padding: "0 6%", maxWidth: 680, animation: "floatUp 1s ease 0.1s both" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24 }}>
            <div style={{ width: 32, height: 1, background: "#2d6a4f" }} />
            <span style={{ color: "#2d6a4f", fontSize: 11, letterSpacing: 3, textTransform: "uppercase", fontWeight: 600 }}>West Bengal, India</span>
          </div>
          <h1 style={{
            fontSize: "clamp(44px, 6vw, 80px)", fontWeight: 900, lineHeight: 1.05,
            fontFamily: "'Playfair Display', serif", marginBottom: 24,
            color: "#fff",
          }}>
            Welcome to<br />
            <span style={{ color: "transparent", WebkitTextStroke: "2px #2d6a4f", opacity: 0.5 }}>North</span>{" "}
            <span style={{ background: "linear-gradient(90deg, #95d5b2, #2d6a4f)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Bengal</span>
          </h1>
          <p style={{ color: "#888", fontSize: 17, lineHeight: 1.8, marginBottom: 36, maxWidth: 500 }}>
            Where Himalayan peaks touch monsoon clouds, and ancient forests shelter the last rhinos and red pandas of eastern India.
          </p>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            <button className="explore-btn" onClick={() => document.getElementById("destinations").scrollIntoView({ behavior: "smooth" })}>
              Explore Destinations ↓
            </button>
           
           
          </div>

          {/* Scroll indicator */}
          <div style={{ position: "absolute", bottom: -120, left: "6%", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, opacity: 0.4 }}>
            <div style={{ width: 1, height: 50, background: "#fff", transformOrigin: "top", animation: "scrollLine 1.5s ease-in-out infinite alternate" }} />
            <span style={{ color: "#fff", fontSize: 9, letterSpacing: 3, textTransform: "uppercase", writingMode: "vertical-rl" }}>Scroll</span>
          </div>
        </div>
      </section>

      {/* MARQUEE STRIP */}
      <div style={{ background: "#2d6a4f", padding: "12px 0", overflow: "hidden" }}>
        <div style={{ display: "flex", animation: "marquee 20s linear infinite", whiteSpace: "nowrap" }}>
          {[...Array(2)].map((_, i) => (
            <span key={i} style={{ display: "flex", gap: 40, paddingRight: 40 }}>
              {["Darjeeling Tea Gardens", "Sandakphu Trek", "Jaldapara Rhino Safari", "Dooars Forest", "Mirik Lake", "Kalimpong Monastery", "Tiger Hill Sunrise", "Neora Valley"].map(t => (
                <span key={t} style={{ color: "#95d5b2", fontSize: 13, fontWeight: 600, letterSpacing: 2, textTransform: "uppercase" }}>
                  ✦ {t}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* STATS */}
      <section style={{ padding: "80px 6%", background: "#070707", borderBottom: "1px solid #ffffff08" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 24, maxWidth: 860, margin: "0 auto" }}>
          {stats.map((s, i) => <StatBox key={s.label} {...s} delay={i * 0.1} />)}
        </div>
      </section>

      {/* DESTINATIONS */}
      <section id="destinations" style={{ padding: "100px 6%" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          {/* Section header */}
          <div style={{ marginBottom: 64, display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 24 }}>
            <div>
              <div style={{ color: "#2d6a4f", fontSize: 11, letterSpacing: 3, textTransform: "uppercase", fontWeight: 600, marginBottom: 12 }}>
                ✦ Discover
              </div>
              <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(32px, 4vw, 52px)", color: "#fff", fontWeight: 900, lineHeight: 1.1 }}>
                Iconic Destinations<br />
                <span style={{ color: "#333" }}>of the Himalayas</span>
              </h2>
            </div>

            {/* Filters */}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {["All", "Trekking", "Wildlife", "Lake", "Heritage", "Monastery"].map(f => (
                <button
                  key={f}
                  className={`filter-btn${filter === f ? " active" : ""}`}
                  onClick={() => setFilter(f)}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Cards grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 24 }}>
            {filtered.map((spot, i) => <SpotCard key={spot.id} spot={spot} index={i} />)}
          </div>
        </div>
      </section>

      {/* FEATURED BANNER */}
      <section style={{ margin: "0 6% 100px", borderRadius: 24, overflow: "hidden", position: "relative", minHeight: 400, display: "flex", alignItems: "center" }}>
        <div style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(135deg, #071c10 0%, #0d2d1a 50%, #0a1520 100%)",
        }} />
        {/* Decorative circles */}
        <div style={{ position: "absolute", right: -60, top: -60, width: 400, height: 400, borderRadius: "50%", border: "1px solid #2d6a4f22" }} />
        <div style={{ position: "absolute", right: 40, top: 20, width: 280, height: 280, borderRadius: "50%", border: "1px solid #2d6a4f33" }} />
        <div style={{ position: "absolute", right: 120, top: 80, width: 160, height: 160, borderRadius: "50%", background: "#2d6a4f15" }} />

        <div style={{ position: "relative", padding: "60px", maxWidth: 620 }}>
          <div style={{ color: "#95d5b2", fontSize: 11, letterSpacing: 3, textTransform: "uppercase", marginBottom: 16 }}>✦ Travel Guide</div>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 44, color: "#fff", fontWeight: 900, lineHeight: 1.15, marginBottom: 20 }}>
            Plan Your Perfect<br />North Bengal Journey
          </h2>
          <p style={{ color: "#777", lineHeight: 1.8, marginBottom: 32, fontSize: 15 }}>
            October to May is ideal. Siliguri is the gateway — well connected by rail and air. Carry layers for the hills, and don't miss a sunrise at Tiger Hill.
          </p>
          <div style={{ display: "flex", gap: 40, marginBottom: 36 }}>
            {[["🚂", "Toy Train"], ["🦏", "Jeep Safari"], ["🏔", "Trekking"], ["🍵", "Tea Tasting"]].map(([icon, label]) => (
              <div key={label} style={{ textAlign: "center" }}>
                <div style={{ fontSize: 24, marginBottom: 4 }}>{icon}</div>
                <div style={{ color: "#666", fontSize: 11, letterSpacing: 1, textTransform: "uppercase" }}>{label}</div>
              </div>
            ))}
          </div>
          
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ background: "#030303", padding: "60px 6% 40px", borderTop: "1px solid #ffffff08" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: 48, marginBottom: 48, flexWrap: "wrap" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <div style={{ width: 32, height: 32, borderRadius: 10, background: "linear-gradient(135deg, #2d6a4f, #95d5b2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <span style={{ fontSize: 16 }}>🏔</span>
                </div>
                <span style={{ color: "#fff", fontWeight: 700, fontSize: 15, letterSpacing: 1 }}>NORTH BENGAL</span>
              </div>
              <p style={{ color: "#555", lineHeight: 1.8, fontSize: 13, maxWidth: 280 }}>
                Explore the lap of the Himalayas — from misty tea gardens to wild elephant corridors and ancient royal palaces.
              </p>
            </div>
            {[
              { title: "Destinations", items: ["Darjeeling", "Dooars", "Kalimpong", "Mirik", "Sandakphu"] },
              { title: "Activities", items: ["Trekking", "Safari", "Tea Tours", "Cultural Tours", "Photography"] },
              { title: "Plan", items: ["Best Time", "How to Reach", "Accommodation", "Travel Tips", "Contact"] },
            ].map(col => (
              <div key={col.title}>
                <h4 style={{ color: "#fff", fontSize: 12, letterSpacing: 2, textTransform: "uppercase", marginBottom: 16, fontWeight: 600 }}>{col.title}</h4>
                {col.items.map(item => (
                  <a key={item} href="#" style={{ display: "block", color: "#555", fontSize: 13, textDecoration: "none", marginBottom: 8, transition: "color 0.2s" }}
                    onMouseEnter={e => e.target.style.color = "#95d5b2"}
                    onMouseLeave={e => e.target.style.color = "#555"}>
                    {item}
                  </a>
                ))}
              </div>
            ))}
          </div>
          <div style={{ borderTop: "1px solid #ffffff08", paddingTop: 24, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
            <p style={{ color: "#333", fontSize: 12 }}>© 2025 Welcome to North Bengal. Crafted with ♥ for the Himalayas.</p>
            <p style={{ color: "#333", fontSize: 12 }}>Made in West Bengal, India 🇮🇳</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
