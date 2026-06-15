'use client';
import React, { useState, useEffect, useMemo } from 'react';
import { DS, layout } from '../lib/ds';
import { HOTELS } from '../lib/hotels';
import { MapPin, Star, ChevronUp, ChevronDown, Zap, SlidersHorizontal, ArrowLeft, Filter } from 'lucide-react';

/* ─── Responsive Hook ─────────────────────────────────── */
function useBreakpoint() {
  const [w, setW] = useState(1024);
  useEffect(() => {
    setW(window.innerWidth);
    const fn = () => setW(window.innerWidth);
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);
  return { isMobile: w < 1024, isTablet: w >= 768 && w < 1024, isDesktop: w >= 1024, w };
}

/* ─── Types ───────────────────────────────────────────── */
interface Hotel {
  id: number; name: string; type: string; stars: number; rating: number;
  reviews: number; loc: string; dist: string; price: number; was: number | null;
  amenities: string[]; badge: string | null; roomsLeft: number | null;
  tag: string | null; refundable: boolean; breakfast: boolean; img: string;
}

interface Props {
  dest: string;
  checkin: Date;
  checkout: Date;
  guests: { rooms: number; adults: number; children: number; childAges: number[] };
  onBack: () => void;
  onSelectHotel: (hotel: Hotel) => void;
}

interface Filters {
  maxPrice: number;
  stars: number[];
  types: string[];
  amenities: string[];
  refundable: boolean;
  breakfast: boolean;
}

function normalizeHotelSearch(str: string) {
  return str.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
}

/* ─── Components ──────────────────────────────────────── */
function FilterSection({ title, open, onToggle, children }: { title: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <div style={{ borderBottom: `1px solid ${DS.n100}`, paddingBottom: 16, marginBottom: 16 }}>
      <button onClick={onToggle} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 0', outline: 'none' }}>
        <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 14, color: DS.dark }}>{title}</span>
        {open ? <ChevronUp size={18} color={DS.n400} /> : <ChevronDown size={18} color={DS.n400} />}
      </button>
      {open && <div style={{ paddingTop: 12 }}>{children}</div>}
    </div>
  );
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label onClick={onChange} style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', marginBottom: 12, padding: '4px 0' }}>
      <div style={{ width: 20, height: 20, borderRadius: 6, border: `2px solid ${checked ? DS.primary : DS.n200}`, background: checked ? DS.primary : DS.white, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s', flexShrink: 0 }}>
        {checked && <svg width="12" height="9" viewBox="0 0 12 9"><path d="M1 4.5l3 3 6-7" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>}
      </div>
      <span style={{ fontFamily: 'Helvetica Neue', fontSize: 14, color: DS.n700 }}>{label}</span>
    </label>
  );
}

function FilterContent({ filters, onFiltersChange, onApply }: { filters: Filters; onFiltersChange: (f: Filters) => void; onApply?: () => void }) {
  const [sections, setSections] = useState({ price: true, stars: true, type: true, policy: true, amenity: true });

  const toggle = (s: keyof typeof sections) => setSections(p => ({ ...p, [s]: !p[s] }));
  const update = (patch: Partial<Filters>) => onFiltersChange({ ...filters, ...patch });
  const toggleArr = (key: 'stars' | 'types' | 'amenities', val: any) => {
    const current = filters[key] as any[];
    update({ [key]: current.includes(val) ? current.filter((x: any) => x !== val) : [...current, val] } as any);
  };

  return (
    <div style={{ padding: '16px' }}>
      <FilterSection title="Rentang Harga" open={sections.price} onToggle={() => toggle('price')}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
          <span style={{ fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.n500 }}>Rp 0</span>
          <span style={{ fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.primary, fontWeight: 700 }}>Rp {filters.maxPrice.toLocaleString('id-ID')}</span>
        </div>
        <div style={{ padding: '0 4px', position: 'relative', marginBottom: 8 }}>
          <style>{`
            .price-slider { -webkit-appearance: none; width: 100%; height: 6px; background: ${DS.n200}; border-radius: 4px; outline: none; margin: 0; }
            .price-slider::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 24px; height: 24px; border-radius: 50%; background: ${DS.white}; border: 2px solid ${DS.primary}; cursor: pointer; box-shadow: 0 2px 6px rgba(0,0,0,0.15); transition: transform 0.1s; }
          `}</style>
          <input
            type="range" min="0" max="5000000" step="100000" value={filters.maxPrice}
            onChange={e => update({ maxPrice: Number(e.target.value) })}
            className="price-slider"
            style={{ background: `linear-gradient(to right, ${DS.primary} ${(filters.maxPrice / 5000000) * 100}%, ${DS.n200} ${(filters.maxPrice / 5000000) * 100}%)` }}
          />
        </div>
      </FilterSection>

      <FilterSection title="Bintang Hotel" open={sections.stars} onToggle={() => toggle('stars')}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[5, 4, 3, 2, 1].map(s => (
            <label key={s} onClick={() => toggleArr('stars', s)} style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', padding: '4px 0' }}>
              <div style={{ width: 20, height: 20, borderRadius: 6, border: `2px solid ${filters.stars.includes(s) ? DS.primary : DS.n200}`, background: filters.stars.includes(s) ? DS.primary : DS.white, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s', flexShrink: 0 }}>
                {filters.stars.includes(s) && <svg width="12" height="9" viewBox="0 0 12 9"><path d="M1 4.5l3 3 6-7" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>}
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                {Array.from({ length: s }).map((_, i) => <Star key={i} size={16} fill={DS.warning} color={DS.warning} />)}
              </div>
            </label>
          ))}
        </div>
      </FilterSection>

      <FilterSection title="Tipe Akomodasi" open={sections.type} onToggle={() => toggle('type')}>
        {['Hotel', 'Resort', 'Villa', 'Hostel', 'Apartemen'].map(t => (
          <Checkbox key={t} label={t} checked={filters.types.includes(t)} onChange={() => toggleArr('types', t)} />
        ))}
      </FilterSection>

      <FilterSection title="Fasilitas" open={sections.amenity} onToggle={() => toggle('amenity')}>
        {['Pool', 'WiFi', 'Parkir', 'Gym', 'Spa', 'Sarapan', 'Restoran', 'AC', 'Pantai'].map(a => (
          <Checkbox key={a} label={a} checked={filters.amenities.includes(a)} onChange={() => toggleArr('amenities', a)} />
        ))}
      </FilterSection>

      <FilterSection title="Kebijakan" open={sections.policy} onToggle={() => toggle('policy')}>
        <Checkbox label="Bisa Dibatalkan Gratis" checked={filters.refundable} onChange={() => update({ refundable: !filters.refundable })} />
        <Checkbox label="Sarapan Gratis" checked={filters.breakfast} onChange={() => update({ breakfast: !filters.breakfast })} />
      </FilterSection>

      <div style={{ height: onApply ? 60 : 0 }}></div>
    </div>
  );
}

function HotelCard({ hotel, onClick, isMobile }: { hotel: Hotel; onClick: () => void; isMobile: boolean }) {
  const [hov, setHov] = useState(false);
  return (
    <div onClick={onClick} style={{ background: DS.white, borderRadius: 16, border: `1px solid ${hov ? DS.n200 : DS.n100}`, display: 'flex', flexDirection: isMobile ? 'column' : 'row', overflow: 'hidden', cursor: 'pointer', marginBottom: 16, boxShadow: hov ? DS.shadowLg : DS.shadowMd, transform: hov ? 'translateY(-2px)' : 'none', transition: 'all 0.22s', minHeight: 260 }}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}>
      <div style={{ width: isMobile ? '100%' : 240, height: isMobile ? 200 : 'auto', flexShrink: 0, position: 'relative', overflow: 'hidden' }}>
        <img src={hotel.img} alt={hotel.name} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: hov ? 'scale(1.06)' : 'scale(1)', transition: 'transform 0.4s ease' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, transparent 60%, rgba(0,0,0,0.08))' }} />
        {hotel.roomsLeft && hotel.roomsLeft <= 3 && (
          <div style={{ position: 'absolute', bottom: 10, left: 10, right: 10, background: 'rgba(229,57,53,0.92)', color: DS.white, borderRadius: 8, padding: '5px 8px', textAlign: 'center', fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
            <Zap size={11} fill={DS.white} color={DS.white} /> Sisa {hotel.roomsLeft} kamar!
          </div>
        )}
      </div>
      <div style={{ flex: 1, minWidth: 0, padding: '18px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ minWidth: 0 }}>
              <h3 style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 18, color: DS.dark, margin: '0 0 5px 0' }}>{hotel.name}</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <div style={{ display: 'flex', gap: 2 }}>{Array.from({ length: 5 }).map((_, i) => <Star key={i} size={12} fill={i < hotel.stars ? DS.warning : 'none'} color={i < hotel.stars ? DS.warning : DS.n200} strokeWidth={1.5} />)}</div>
                <span style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500 }}>{hotel.type}</span>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', flexShrink: 0, marginLeft: 12 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: DS.dark, fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 15, lineHeight: 1 }}>
                <Star size={14} fill={DS.warning} color={DS.warning} strokeWidth={1.5} />
                {hotel.rating.toFixed(1)}
              </div>
              <div style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500, marginTop: 6, whiteSpace: 'nowrap', fontWeight: 600 }}>{hotel.reviews.toLocaleString()} ulasan</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 10 }}>
            <MapPin size={13} color={DS.n400} />
            <span style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500 }}>{hotel.loc}</span>
            <span style={{ color: DS.n300 }}>·</span>
            <span style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n400 }}>{hotel.dist}</span>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
            {hotel.amenities.slice(0, 4).map(a => <span key={a} style={{ background: DS.n50, borderRadius: 99, padding: '3px 10px', fontFamily: 'Helvetica Neue', fontSize: 11, color: DS.n600, border: `1px solid ${DS.n100}` }}>{a}</span>)}
          </div>
          <div style={{ minHeight: 18, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {hotel.refundable && <span style={{ fontFamily: 'Helvetica Neue', fontSize: 11, color: DS.successText, fontWeight: 500 }}>✓ Bisa Dibatalkan</span>}
            {hotel.breakfast && <span style={{ fontFamily: 'Helvetica Neue', fontSize: 11, color: DS.successText, fontWeight: 500 }}>✓ Sarapan Gratis</span>}
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 14, paddingTop: 14, borderTop: `1px solid ${DS.n100}` }}>
          <div>
            {hotel.was && <div style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n400, textDecoration: 'line-through' }}>Rp {hotel.was.toLocaleString('id-ID')}</div>}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 22, color: DS.primary }}>Rp {hotel.price.toLocaleString('id-ID')}</span>
              <span style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n400 }}>/malam</span>
            </div>
          </div>
          <button onClick={e => { e.stopPropagation(); onClick(); }} style={{ padding: '10px 20px', borderRadius: 999, background: DS.primary, color: DS.white, border: 'none', fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
            Lihat Kamar →
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Main Page ───────────────────────────────────────── */
export default function HotelResultsPage({ dest, checkin, checkout, guests, onBack, onSelectHotel }: Props) {
  const { isMobile, isTablet } = useBreakpoint();
  const [sortBy, setSortBy] = useState<'recommended' | 'price_asc' | 'price_desc' | 'rating'>('recommended');
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [showSortSheet, setShowSortSheet] = useState(false);
  const [filters, setFilters] = useState<Filters>({
    maxPrice: 5000000,
    stars: [],
    types: [],
    amenities: [],
    refundable: false,
    breakfast: false,
  });

  const destinationQuery = normalizeHotelSearch((dest || '').split(',')[0]);

  const filteredHotels = useMemo(() => {
    return (HOTELS as Hotel[]).filter(hotel => {
      const searchable = normalizeHotelSearch(`${hotel.name} ${hotel.loc} ${hotel.type}`);
      if (destinationQuery && !searchable.includes(destinationQuery)) return false;
      if (hotel.price > filters.maxPrice) return false;
      if (filters.stars.length && !filters.stars.includes(hotel.stars)) return false;
      if (filters.types.length && !filters.types.includes(hotel.type)) return false;
      if (filters.amenities.length && !filters.amenities.every(a => hotel.amenities.includes(a))) return false;
      if (filters.refundable && !hotel.refundable) return false;
      if (filters.breakfast && !hotel.breakfast) return false;
      return true;
    });
  }, [destinationQuery, filters]);

  const sorted = useMemo(() => [...filteredHotels].sort((a, b) => {
    if (sortBy === 'price_asc') return a.price - b.price;
    if (sortBy === 'price_desc') return b.price - a.price;
    if (sortBy === 'rating') return b.rating - a.rating;
    return b.reviews - a.reviews;
  }), [filteredHotels, sortBy]);

  const resetFilters = () => setFilters({
    maxPrice: 5000000, stars: [], types: [], amenities: [], refundable: false, breakfast: false,
  });

  const dateStr = checkin ? new Date(checkin).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '';
  const guestsStr = `${guests?.rooms || 1} kamar, ${guests?.adults || 2} tamu`;

  useEffect(() => {
    if (showFilterSheet || showSortSheet) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'auto';
    return () => { document.body.style.overflow = 'auto'; };
  }, [showFilterSheet, showSortSheet]);

  const sortOptions: [string, string][] = [
    ['recommended', 'Direkomendasikan'],
    ['price_asc', 'Harga: Terendah'],
    ['price_desc', 'Harga: Tertinggi'],
    ['rating', 'Rating Tertinggi'],
  ];
  const selectedSortLabel = sortOptions.find(([value]) => value === sortBy)?.[1] || 'Direkomendasikan';

  return (
    <div style={{ minHeight: '100vh', background: DS.surface, paddingBottom: isMobile ? 80 : 0 }}>

      {/* Search Header */}
      <div style={{ background: DS.white, borderBottom: `1px solid ${DS.n100}`, position: 'sticky', top: 0, zIndex: 100, boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
        <div style={{ maxWidth: layout.container['2xl'], margin: '0 auto', padding: isMobile ? '12px 16px' : '16px 24px', display: 'flex', alignItems: 'center', gap: isMobile ? 12 : 20 }}>

          <button onClick={onBack} aria-label="Kembali" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 40, borderRadius: '50%', background: DS.n50, border: 'none', cursor: 'pointer', flexShrink: 0, transition: 'all 0.15s' }}
            onMouseEnter={e => (e.currentTarget.style.background = DS.n100)} onMouseLeave={e => (e.currentTarget.style.background = DS.n50)}>
            <ArrowLeft size={20} color={DS.dark} />
          </button>

          <div onClick={onBack} style={{ flex: 1, display: 'flex', flexDirection: 'column', cursor: 'pointer', padding: '6px 12px', borderRadius: 12, border: `1px solid ${DS.n100}`, background: DS.white, transition: 'border-color 0.2s' }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = DS.n300)} onMouseLeave={e => (e.currentTarget.style.borderColor = DS.n100)}>
            <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 14, color: DS.dark, marginBottom: 2 }}>{dest}</div>
            <div style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>{dateStr}</span> <span style={{ color: DS.n300 }}>•</span> <span>{guestsStr}</span>
            </div>
          </div>

          <div style={{ display: isMobile ? 'none' : 'block' }}>
            <button onClick={onBack} style={{ padding: '12px 24px', borderRadius: 999, border: `1px solid ${DS.primary}`, background: DS.white, color: DS.primary, fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 14, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'background 0.2s' }}
              onMouseEnter={e => (e.currentTarget.style.background = DS.primaryLight)} onMouseLeave={e => (e.currentTarget.style.background = DS.white)}>
              Ubah Pencarian
            </button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: layout.container['2xl'], margin: '0 auto', padding: isMobile ? '16px' : '28px 48px' }}>
        {/* Results Info & Sort */}
        <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center', marginBottom: 20, gap: 12 }}>
          <div>
            <h1 style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: isMobile ? 18 : 22, color: DS.dark, margin: 0 }}>
              {sorted.length} properti di {dest}
            </h1>
            <p style={{ fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.n500, margin: '4px 0 0 0' }}>Harga terbaik untuk tanggal pilihan Anda</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, alignSelf: isMobile ? 'stretch' : 'auto' }}>
            <div style={{ display: isMobile ? 'none' : 'block' }}>
              <span style={{ fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.n500 }}>Urutkan:</span>
            </div>
            <div style={{ display: isMobile ? 'flex' : 'none', flex: 1 }}>
              <button onClick={() => setShowSortSheet(true)} style={{ flex: 1, border: `1px solid ${DS.n200}`, borderRadius: 10, padding: '11px 14px', fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 13, color: DS.dark, background: DS.white, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Urutkan: {selectedSortLabel}</span>
                <ChevronDown size={16} color={DS.n400} />
              </button>
            </div>
            <div style={{ display: isMobile ? 'none' : 'block' }}>
              <select value={sortBy} onChange={e => setSortBy(e.target.value as any)} style={{ border: `1px solid ${DS.n200}`, borderRadius: 10, padding: '10px 14px', fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 13, color: DS.dark, background: DS.white, cursor: 'pointer', outline: 'none', appearance: 'none', paddingRight: 36, backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='8'><path d='M0 0l6 8 6-8z' fill='%23666'/></svg>\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 14px center' }}>
                {sortOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 24 }}>
          {/* Desktop Sidebar Filter */}
          <div style={{ width: 260, flexShrink: 0, display: (!isMobile && !isTablet) ? 'block' : 'none' }}>
            <div style={{ background: DS.white, borderRadius: 16, border: `1px solid ${DS.n100}`, overflow: 'hidden', position: 'sticky', top: 100, boxShadow: DS.shadowLg }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', borderBottom: `1px solid ${DS.n100}`, background: DS.n50 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <SlidersHorizontal size={18} color={DS.primary} />
                  <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 15, color: DS.dark }}>Filter</span>
                </div>
                <button onClick={resetFilters} style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.primary, fontWeight: 700 }}>Reset</button>
              </div>
              <FilterContent filters={filters} onFiltersChange={setFilters} />
            </div>
          </div>

          {/* Hotel List */}
          <div style={{ flex: 1 }}>
            {sorted.map(h => <HotelCard key={h.id} hotel={h as Hotel} onClick={() => onSelectHotel(h as Hotel)} isMobile={isMobile} />)}
            {sorted.length === 0 && (
              <div style={{ background: DS.white, border: `1px solid ${DS.n100}`, borderRadius: 16, padding: 32, textAlign: 'center', color: DS.n500, fontFamily: 'Helvetica Neue', fontSize: 14 }}>
                Tidak ada hotel yang cocok dengan filter saat ini.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Sticky Filter Button (FAB) */}
      <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 90, display: (isMobile || isTablet) ? 'block' : 'none' }}>
        <button onClick={() => setShowFilterSheet(true)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: DS.white, color: DS.dark, border: `1px solid ${DS.n100}`, borderRadius: '50%', width: 56, height: 56, boxShadow: '0 6px 20px rgba(0,0,0,0.15)', cursor: 'pointer', transition: 'transform 0.2s' }}
          onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.05)')}
          onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}>
          <Filter size={24} color={DS.dark} />
        </button>
      </div>

      {/* Mobile Bottom Sheet Modal - Filter */}
      {(isMobile || isTablet) && showFilterSheet && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
          <div onClick={() => setShowFilterSheet(false)} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)' }} />
          <div style={{ position: 'relative', background: DS.white, width: '100%', maxHeight: '85vh', borderTopLeftRadius: 24, borderTopRightRadius: 24, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px' }}>
              <div style={{ width: 40, height: 4, borderRadius: 2, background: DS.n200 }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', padding: '8px 20px 16px', borderBottom: `1px solid ${DS.n100}` }}>
              <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 18, color: DS.dark }}>Filter Pencarian</div>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', paddingBottom: 20 }}>
              <FilterContent filters={filters} onFiltersChange={setFilters} onApply={() => setShowFilterSheet(false)} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '0.7fr 1fr', gap: 12, padding: '16px 20px', borderTop: `1px solid ${DS.n100}`, background: DS.white, position: 'absolute', bottom: 0, left: 0, right: 0 }}>
              <button onClick={resetFilters} style={{ width: '100%', padding: '14px', borderRadius: 999, background: DS.white, color: DS.accent, border: `1.5px solid ${DS.accent}`, fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>
                Reset
              </button>
              <button onClick={() => setShowFilterSheet(false)} style={{ width: '100%', padding: '14px', borderRadius: 999, background: DS.accent, color: DS.white, border: 'none', fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 16, cursor: 'pointer', boxShadow: '0 4px 14px rgba(53,107,166,0.24)' }}>
                Terapkan Filter
              </button>
            </div>
            <style>{`
              @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
              @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
            `}</style>
          </div>
        </div>
      )}

      {/* Sort Sheet */}
      {isMobile && showSortSheet && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
          <div onClick={() => setShowSortSheet(false)} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)' }} />
          <div style={{ position: 'relative', background: DS.white, width: '100%', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: '12px 20px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'center', padding: '0 0 12px' }}><div style={{ width: 40, height: 4, borderRadius: 2, background: DS.n200 }} /></div>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 18, color: DS.dark }}>Urutkan Hasil</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {sortOptions.map(([value, label]) => (
                <button key={value} onClick={() => { setSortBy(value as any); setShowSortSheet(false); }}
                  style={{ minHeight: 48, borderRadius: 12, border: `1.5px solid ${sortBy === value ? DS.accent : DS.n100}`, background: sortBy === value ? DS.accentLight : DS.white, color: DS.dark, fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 14, cursor: 'pointer', textAlign: 'left', padding: '0 14px' }}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
