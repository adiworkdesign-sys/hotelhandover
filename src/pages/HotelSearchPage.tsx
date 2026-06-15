'use client';
import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { DS, layout } from '../lib/ds';
import { HOTEL_PHOTOS } from '../lib/photos';
import { DatePicker, GuestPicker } from '../components/FormControls';
import { HOTEL_SEARCH_OPTIONS, normalizeHotelSearch } from '../lib/hotels';

const HOME_CONTAINER_MAX = layout.container['2xl'];

/* ─── Icons ─── */
const Search = ({ size = 18, strokeWidth = 2.5 }: { size?: number; strokeWidth?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);
const MapPin = ({ size = 18, color = 'currentColor' }: { size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
  </svg>
);
const Building2 = ({ size = 20, color = 'currentColor' }: { size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v8h4"/><path d="M18 9h2a2 2 0 0 1 2 2v11h-4"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>
  </svg>
);
const ChevronRight = ({ size = 24, color = 'currentColor', style: s }: { size?: number; color?: string; style?: React.CSSProperties }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={s}>
    <polyline points="9 18 15 12 9 6" />
  </svg>
);
const Star = ({ size = 12, fill = 'none', color = 'currentColor', strokeWidth = 1.5 }: { size?: number; fill?: string; color?: string; strokeWidth?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);
const X = ({ size = 18, color = 'currentColor' }: { size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

/* ─── Responsive Hook (SSR-safe: always start 1024 to match SSR) ─── */
function useBreakpoint() {
  const [w, setW] = useState(1024);
  useEffect(() => {
    setW(window.innerWidth);
    const fn = () => setW(window.innerWidth);
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);
  return { isMobile: w < 768, isTablet: w >= 768 && w < 1024, isDesktop: w >= 1024, w };
}

/* ─── Data ─── */
const DESTINATIONS = [
  { name: 'Bali',       count: '2,847', img: HOTEL_PHOTOS.destBali },
  { name: 'Jakarta',    count: '5,120', img: HOTEL_PHOTOS.destJakarta },
  { name: 'Yogyakarta', count: '1,830', img: HOTEL_PHOTOS.destYogya },
  { name: 'Bandung',    count: '1,560', img: HOTEL_PHOTOS.destBandungGedungSate },
  { name: 'Lombok',     count: '940',   img: HOTEL_PHOTOS.destLombok },
  { name: 'Surabaya',   count: '1,980', img: HOTEL_PHOTOS.destSurabaya },
];

const PROMO_HOTELS = [
  { id:1, name:'The Layar Seminyak',   loc:'Seminyak, Bali',  stars:5, rating:9.4, reviews:1284, price:1850000, img: HOTEL_PHOTOS.promoLayar },
  { id:2, name:'Alaya Resort Ubud',    loc:'Ubud, Bali',      stars:4, rating:9.1, reviews:876,  price:920000,  img: HOTEL_PHOTOS.promoAlaya },
  { id:3, name:'Nusa Dua Grand Hyatt', loc:'Nusa Dua, Bali',  stars:5, rating:9.6, reviews:3201, price:3200000, img: HOTEL_PHOTOS.promoNusaDua },
  { id:4, name:'Sanur Paradise Plaza', loc:'Sanur, Bali',     stars:4, rating:8.3, reviews:1102, price:520000,  img: HOTEL_PHOTOS.promoSanur },
];

const TRUST_BADGES = [
  ['🔒','Pembayaran Aman'],
  ['💯','Harga Terbaik'],
  ['⚡','Konfirmasi Instan'],
  ['🎁','Cashback & Reward'],
];

/* ─── SearchParams type ─── */
export interface SearchParams {
  destination: string;
  checkIn: Date | null;
  checkOut: Date | null;
  rooms: number;
  adults: number;
  children: number;
  childAges: number[];
}

/* ─── SearchBox ─── */
function SearchBox({ onSearch }: { onSearch: (p: SearchParams) => void }) {
  const { isMobile, isTablet } = useBreakpoint();
  const isCompact = isMobile || isTablet;
  const [dest, setDest] = useState('');
  const [checkIn, setCheckIn] = useState<Date>(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), today.getDate());
  });
  const [checkOut, setCheckOut] = useState<Date | null>(null);
  const [checkOutOpenSignal, setCheckOutOpenSignal] = useState(0);
  const [rooms, setRooms] = useState(1);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [childAges, setChildAges] = useState<number[]>([]);
  const [show, setShow] = useState(false);
  const [destError, setDestError] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  const query = normalizeHotelSearch(dest);
  const filtered = HOTEL_SEARCH_OPTIONS
    .map(item => {
      const name = normalizeHotelSearch(item.name);
      const sub = normalizeHotelSearch(item.sub);
      const score = !query ? 2 : name.startsWith(query) ? 0 : name.includes(query) ? 1 : sub.includes(query) ? 2 : 9;
      return { ...item, score };
    })
    .filter(item => item.score < 9)
    .sort((a, b) => a.score - b.score || (a.type === 'city' ? -1 : 1))
    .slice(0, 8);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setShow(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const handleSearch = () => {
    if (!dest.trim()) { setDestError('Pilih kota atau hotel dulu.'); setShow(true); return; }
    if (!checkOut) { setCheckOutOpenSignal(s => s + 1); return; }
    onSearch({ destination: dest.trim(), checkIn, checkOut, rooms, adults, children, childAges });
  };

  const pickDestination = (name: string) => { setDest(name); setDestError(''); setShow(false); };

  const todayDate = new Date();
  const todayFloor = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
  const minCheckOut = (() => {
    const base = checkIn ? new Date(checkIn) : new Date(todayFloor);
    base.setDate(base.getDate() + 1);
    return base;
  })();

  const DestField = (
    <div ref={ref} style={{
      position: 'relative',
      borderBottom: isCompact ? `1px solid ${DS.n100}` : 'none',
      padding: isCompact ? '14px 16px' : '0 20px',
      flex: isCompact ? 'none' : '2.2 1 280px',
      minHeight: isCompact ? 'auto' : 64,
      display: 'flex', alignItems: 'center',
    }}>
      <div style={{ cursor: 'text', width: '100%' }} onClick={() => setShow(true)}>
        <div style={{ fontSize: 11, fontWeight: 700, color: DS.white, marginBottom: 4, fontFamily: DS.fontBody, textTransform: 'uppercase', letterSpacing: '.05em' }}>Tujuan</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <MapPin size={18} color={DS.white} />
          <input
            value={dest}
            onChange={e => { setDest(e.target.value); setDestError(''); setShow(true); }}
            onFocus={() => setShow(true)}
            placeholder="Kota atau Hotel"
            className="search-dest-input"
            style={{ border: 'none', outline: 'none', fontFamily: DS.fontBody, fontWeight: 700, fontSize: 14, color: dest ? DS.white : DS.dark, background: 'none', width: '100%' }}
          />
          {dest && <button onClick={() => { setDest(''); setDestError(''); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: DS.n300, fontSize: 18, lineHeight: 1, padding: 0, flexShrink: 0 }}>x</button>}
        </div>
        {destError && <div style={{ fontFamily: DS.fontBody, fontSize: 11, color: DS.error, marginTop: 6 }}>{destError}</div>}
      </div>
      {show && (
        isCompact ? createPortal(
          <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', flexDirection: 'column', background: DS.surface }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px', background: DS.white, borderBottom: `1px solid ${DS.n200}` }}>
              <button onClick={() => setShow(false)} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}>
                <ChevronRight size={24} color={DS.dark} style={{ transform: 'rotate(180deg)' }} />
              </button>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', background: DS.n50, borderRadius: 8, padding: '0 12px', height: 40 }}>
                <MapPin size={18} color={DS.n500} />
                <input
                  autoFocus
                  value={dest}
                  onChange={e => { setDest(e.target.value); setDestError(''); }}
                  placeholder="Cari kota atau nama hotel"
                  style={{ width: '100%', height: '100%', border: 0, background: 'transparent', outline: 'none', fontFamily: DS.fontBody, fontSize: 14, marginLeft: 8 }}
                />
                {dest && <button onClick={() => { setDest(''); setDestError(''); }} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}><X size={18} color={DS.n400} /></button>}
              </div>
            </div>
            {destError && <div style={{ padding: '8px 16px', fontFamily: DS.fontBody, fontSize: 12, color: DS.error, background: DS.white }}>{destError}</div>}
            <div style={{ flex: 1, overflowY: 'auto', background: DS.white }}>
              {filtered.length > 0 ? filtered.map((it, i) => (
                <button key={i} type="button" onMouseDown={() => pickDestination(it.name)}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', cursor: 'pointer', border: 0, borderBottom: `1px solid ${DS.n100}`, background: 'transparent', textAlign: 'left' }}>
                  <span style={{ width: 40, height: 40, borderRadius: 10, background: it.type === 'hotel' ? '#EAF2FF' : DS.primaryLight, color: DS.primary, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {it.type === 'hotel' ? <Building2 size={20} color={DS.primary} /> : <MapPin size={20} color={DS.primary} />}
                  </span>
                  <span>
                    <span style={{ display: 'block', fontFamily: DS.fontBody, fontWeight: 700, fontSize: 15, color: DS.dark, marginBottom: 2 }}>{it.name}</span>
                    <span style={{ display: 'block', fontFamily: DS.fontBody, fontSize: 13, color: DS.n500 }}>{it.sub}</span>
                  </span>
                </button>
              )) : (
                <div style={{ padding: '32px 16px', textAlign: 'center', fontFamily: DS.fontBody, fontSize: 14, color: DS.n500 }}>Hasil tidak ditemukan</div>
              )}
            </div>
          </div>,
          document.body
        ) : filtered.length > 0 ? (
          <div style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 999, background: DS.white, borderRadius: 14, padding: '8px 0', boxShadow: '0 12px 40px rgba(0,0,0,0.15)', border: `1px solid ${DS.n100}`, maxHeight: 300, overflowY: 'auto' }}>
            {filtered.map((it, i) => (
              <div key={i} onMouseDown={() => pickDestination(it.name)}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px', cursor: 'pointer' }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = DS.n50}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'none'}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: it.type === 'hotel' ? '#EAF2FF' : DS.primaryLight, color: DS.primary, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {it.type === 'hotel' ? <Building2 size={18} color={DS.primary} /> : <MapPin size={18} color={DS.primary} />}
                </div>
                <div>
                  <div style={{ fontFamily: DS.fontBody, fontWeight: 700, fontSize: 14, color: DS.dark }}>{it.name}</div>
                  <div style={{ fontFamily: DS.fontBody, fontSize: 12, color: DS.n500 }}>{it.sub}</div>
                </div>
              </div>
            ))}
          </div>
        ) : null
      )}
    </div>
  );

  const CheckInField = (
    <div style={{
      borderBottom: isCompact ? `1px solid ${DS.n100}` : 'none',
      padding: isCompact ? '14px 16px' : '0 18px',
      flex: isCompact ? 'none' : '1 1 172px',
      minHeight: isCompact ? 'auto' : 64,
      display: 'flex', alignItems: 'center',
    }}>
      <DatePicker label="Check-in" value={checkIn} minDate={todayFloor} onChange={d => {
        setCheckIn(d);
        const nextDay = new Date(d);
        nextDay.setDate(nextDay.getDate() + 1);
        if (!checkOut || checkOut <= d) setCheckOut(nextDay);
      }} />
    </div>
  );

  const CheckOutField = (
    <div style={{
      borderBottom: isCompact ? `1px solid ${DS.n100}` : 'none',
      padding: isCompact ? '14px 16px' : '0 18px',
      flex: isCompact ? 'none' : '1 1 172px',
      minHeight: isCompact ? 'auto' : 64,
      display: 'flex', alignItems: 'center',
    }}>
      <DatePicker label="Check-out" value={checkOut} onChange={setCheckOut} openSignal={checkOutOpenSignal} minDate={minCheckOut} />
    </div>
  );

  const GuestsField = (
    <div style={{
      borderBottom: isCompact ? `1px solid ${DS.n100}` : 'none',
      padding: isCompact ? '14px 16px' : '0 18px',
      flex: isCompact ? 'none' : '1.2 1 204px',
      minHeight: isCompact ? 'auto' : 64,
      display: 'flex', alignItems: 'center',
    }}>
      <GuestPicker rooms={rooms} adults={adults} children={children} childAges={childAges}
        onChange={(r, a, c, ages) => { setRooms(r); setAdults(a); setChildren(c); setChildAges(ages || []); }} />
    </div>
  );

  const SearchBtn = (
    <div style={{ padding: isCompact ? '12px 16px' : '8px 8px 8px 12px', display: 'flex', alignItems: isCompact ? 'stretch' : 'center', flex: '0 0 auto' }}>
      <button onClick={handleSearch} className="ds-btn ds-btn--primary ds-btn--lg" style={{
        width: isCompact ? '100%' : 'auto',
        minWidth: isCompact ? '100%' : 148,
        paddingLeft: isCompact ? undefined : 24,
        paddingRight: isCompact ? undefined : 24,
        borderRadius: DS.radiusFull,
        height: isCompact ? 52 : 56,
        whiteSpace: 'nowrap',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
      }}>
        <Search size={18} strokeWidth={2.5} />
        Cari Hotel
      </button>
    </div>
  );

  const VDivider = <div style={{ width: 1, background: 'rgba(148,163,184,0.20)', margin: '12px 0', alignSelf: 'stretch', flexShrink: 0, display: isCompact ? 'none' : 'block' }} />;

  return (
    <div style={{
      position: 'relative', zIndex: 100,
      display: 'flex',
      flexDirection: isCompact ? 'column' : 'row',
      alignItems: 'stretch',
      background: 'rgba(255,255,255,0.25)',
      backdropFilter: 'blur(30px) saturate(180%)',
      WebkitBackdropFilter: 'blur(30px) saturate(180%)',
      border: '1px solid rgba(255,255,255,0.35)',
      borderRadius: 18,
      overflow: 'visible',
      minHeight: isCompact ? 'auto' : 64,
      boxShadow: '0 8px 32px rgba(0,0,0,0.40), 0 2px 8px rgba(0,0,0,0.20), inset 0 1px 0 rgba(255,255,255,0.60)',
    }}>
      {DestField}
      {VDivider}
      {CheckInField}
      {VDivider}
      {CheckOutField}
      {VDivider}
      {GuestsField}
      {SearchBtn}
    </div>
  );
}

/* ─── DestCard ─── */
function DestCard({ dest, onSearch }: { dest: { name: string; count: string; img: string }; onSearch: (p: SearchParams) => void }) {
  const [hov, setHov] = useState(false);
  return (
    <div
      onClick={() => onSearch({ destination: dest.name, checkIn: null, checkOut: null, rooms: 1, adults: 2, children: 0, childAges: [] })}
      style={{ borderRadius: 16, overflow: 'hidden', cursor: 'pointer', position: 'relative', aspectRatio: '4/3',
        boxShadow: hov ? '0 12px 32px rgba(0,0,0,0.2)' : '0 2px 12px rgba(0,0,0,0.1)',
        transform: hov ? 'translateY(-4px)' : 'none', transition: 'all 0.25s' }}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}>
      <img src={dest.img} alt={dest.name} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: hov ? 'scale(1.08)' : 'scale(1)', transition: 'transform 0.4s ease' }} />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.1) 60%, transparent 100%)' }} />
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '14px 16px' }}>
        <div style={{ fontFamily: DS.fontBody, fontWeight: 700, fontSize: 16, color: DS.white }}>{dest.name}</div>
        <div style={{ fontFamily: DS.fontBody, fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 }}>{dest.count} properti</div>
      </div>
    </div>
  );
}

/* ─── PromoCard ─── */
function PromoCard({ hotel, onClick }: { hotel: { name: string; loc: string; rating: number; reviews: number; price: number; img: string }; onClick: () => void }) {
  const [hov, setHov] = useState(false);
  return (
    <div onClick={onClick}
      style={{ borderRadius: 24, overflow: 'hidden', cursor: 'pointer', position: 'relative', minHeight: 390, aspectRatio: '9 / 14',
        background: DS.n900, border: '1px solid rgba(255,255,255,0.16)',
        boxShadow: hov ? '0 18px 42px rgba(15,23,42,0.28)' : '0 8px 24px rgba(15,23,42,0.16)',
        transform: hov ? 'translateY(-4px)' : 'none', transition: 'all 0.25s' }}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}>
      <img src={hotel.img} alt={hotel.name} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: hov ? 'scale(1.05)' : 'scale(1)', transition: 'transform 0.45s ease' }} />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.18) 42%, rgba(0,0,0,0.78) 100%)' }} />
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 82% 18%, rgba(255,255,255,0.22), transparent 28%)' }} />

      <div style={{ position: 'absolute', top: 30, left: 22, right: 22 }}>
        <div style={{ fontFamily: DS.fontBody, fontSize: 14, lineHeight: 1.35, color: 'rgba(255,255,255,0.86)', marginBottom: 4 }}>{hotel.loc}</div>
        <div style={{ fontFamily: DS.fontBody, fontWeight: 700, fontSize: 24, lineHeight: 1.08, color: DS.white, textTransform: 'uppercase', textShadow: '0 2px 14px rgba(0,0,0,0.35)' }}>{hotel.name}</div>
      </div>

      <div style={{ position: 'absolute', left: 22, right: 22, bottom: 20, textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 5, marginBottom: 14, padding: '7px 10px', borderRadius: 12, background: 'rgba(0,0,0,0.28)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: DS.fontBody, fontWeight: 700, fontSize: 12, color: DS.white, lineHeight: 1 }}>
            <Star size={12} fill={DS.warning} color={DS.warning} strokeWidth={1.5} />
            {hotel.rating.toFixed(1)}
          </span>
          <span style={{ fontFamily: DS.fontBody, fontWeight: 700, fontSize: 10, color: 'rgba(255,255,255,0.72)', lineHeight: 1 }}>{hotel.reviews.toLocaleString()} ulasan</span>
        </div>
        <div style={{ fontFamily: DS.fontBody, fontSize: 10, color: 'rgba(255,255,255,0.74)', marginBottom: 4 }}>Mulai dari</div>
        <div style={{ fontFamily: DS.fontBody, fontWeight: 700, fontSize: 23, lineHeight: 1.1, color: DS.white, letterSpacing: '.01em', textShadow: '0 2px 14px rgba(0,0,0,0.45)' }}>
          Rp {hotel.price.toLocaleString('id-ID')}
        </div>
        <div style={{ fontFamily: DS.fontBody, fontSize: 11, color: 'rgba(255,255,255,0.72)', marginTop: 6 }}>/malam</div>
      </div>
    </div>
  );
}

/* ─── Section Header ─── */
function SectionHeader({ emoji, title, subtitle, actionLabel, onAction }: {
  emoji: string; title: string; subtitle?: string; actionLabel?: string; onAction?: () => void;
}) {
  const { isMobile, isTablet } = useBreakpoint();
  const isCompact = isMobile || isTablet;
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: isCompact ? 'center' : 'flex-start', marginBottom: 20, gap: 12 }}>
      <div style={{ minWidth: 0 }}>
        <h2 style={{ fontFamily: DS.fontBody, fontWeight: 700, fontSize: isCompact ? 18 : 22, lineHeight: 1.25, color: DS.dark, margin: '0 0 4px 0' }}>{emoji} {title}</h2>
        {subtitle && <p style={{ fontFamily: DS.fontBody, fontSize: 13, color: DS.n500, margin: 0 }}>{subtitle}</p>}
      </div>
      {actionLabel && onAction && (
        <button onClick={onAction}
          className="ds-btn ds-btn--secondary ds-btn--sm"
          style={{ borderRadius: 10, whiteSpace: 'nowrap', flexShrink: 0, padding: isCompact ? '8px 10px' : undefined, fontSize: isCompact ? 12 : undefined, display: 'flex', alignItems: 'center', gap: 4 }}>
          {actionLabel} <ChevronRight size={14} />
        </button>
      )}
    </div>
  );
}

/* ─── Main Page ─── */
export default function HotelSearchPage({ onSearch }: { onSearch: (p: SearchParams) => void }) {
  const { isMobile, isTablet } = useBreakpoint();
  const isCompact = isMobile || isTablet;
  const px = isCompact ? 16 : 48;

  const promoHotelCols = isMobile ? '1fr' : isTablet ? 'repeat(2, minmax(0, 1fr))' : 'repeat(4,1fr)';
  const destCols       = isCompact ? 'repeat(2,1fr)' : 'repeat(6,1fr)';

  return (
    <div style={{ minHeight: '100vh', background: DS.surface }}>

      {/* HERO */}
      <div style={{ position: 'relative', minHeight: isCompact ? 'auto' : 440, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
        <img src={HOTEL_PHOTOS.heroBg} alt="Hero" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.52) 0%, rgba(0,8,32,0.88) 100%)' }} />

        <div style={{ position: 'relative', maxWidth: HOME_CONTAINER_MAX, margin: '0 auto', width: '100%', padding: isCompact ? `80px ${px}px 32px` : `0 ${px}px 48px` }}>
          <div style={{ marginBottom: 16 }}>
            <h1 style={{ fontFamily: DS.fontBody, fontWeight: 700, fontSize: isCompact ? 28 : 42, color: DS.white, margin: '0 0 8px 0', lineHeight: 1.2, textShadow: '0 2px 12px rgba(0,0,0,0.3)' }}>
              Temukan Hotel Impianmu
            </h1>
            <p style={{ fontFamily: DS.fontBody, fontSize: isCompact ? 13 : 16, color: 'rgba(255,255,255,0.85)', margin: 0 }}>
              10.000+ properti di seluruh Indonesia, harga terbaik dijamin
            </p>
          </div>

          <SearchBox onSearch={onSearch} />

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: isCompact ? '8px 16px' : 24, marginTop: 16 }}>
            {TRUST_BADGES.map(([icon, label]) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 13 }}>{icon}</span>
                <span style={{ fontFamily: DS.fontBody, fontSize: isCompact ? 11 : 12, color: 'rgba(255,255,255,0.85)', fontWeight: 500 }}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CONTENT */}
      <div style={{ maxWidth: HOME_CONTAINER_MAX, margin: '0 auto', padding: isCompact ? `28px ${px}px 0` : `40px ${px}px 0` }}>

        {/* Promo Hotels */}
        <div style={{ marginBottom: isCompact ? 32 : 48 }}>
          <SectionHeader
            emoji="🔥" title="Penawaran Terbaik Hari Ini"
            subtitle="Dapatkan harga terbaik sebelum kehabisan"
            actionLabel="Lihat Semua"
            onAction={() => onSearch({ destination: 'Bali', checkIn: null, checkOut: null, rooms: 1, adults: 2, children: 0, childAges: [] })}
          />
          <div style={{ display: 'grid', gridTemplateColumns: promoHotelCols, gap: isMobile ? 12 : isTablet ? 16 : 18 }}>
            {PROMO_HOTELS.map(h => (
              <PromoCard key={h.id} hotel={h}
                onClick={() => onSearch({ destination: h.loc.split(',')[0], checkIn: null, checkOut: null, rooms: 1, adults: 2, children: 0, childAges: [] })} />
            ))}
          </div>
        </div>

        {/* Destinations */}
        <div style={{ marginBottom: isCompact ? 40 : 60 }}>
          <SectionHeader emoji="🗺️" title="Destinasi Populer" subtitle="Jelajahi kota-kota favorit wisatawan Indonesia" />
          <div style={{ display: 'grid', gridTemplateColumns: destCols, gap: isCompact ? 10 : 14 }}>
            {DESTINATIONS.map(d => <DestCard key={d.name} dest={d} onSearch={onSearch} />)}
          </div>
        </div>

      </div>
    </div>
  );
}
