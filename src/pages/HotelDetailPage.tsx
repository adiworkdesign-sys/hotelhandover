'use client';
import React, { useState, useEffect } from 'react';
import { DS, layout } from '../lib/ds';
import { HOTEL_PHOTOS } from '../lib/photos';
import { Star, MapPin, Ruler, BedSingle, Users, X, Share2, ArrowLeft } from 'lucide-react';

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
  hotel: Hotel;
  checkin: Date;
  checkout: Date;
  guests: { rooms: number; adults: number; children: number; childAges: number[] };
  onBack: () => void;
  onBook: (room: { name: string; price: number; breakfast: boolean; refundable: boolean }) => void;
}

/* ─── Data ────────────────────────────────────────────── */
const roomTypes = [
  { id: 1, name: 'Deluxe Garden View', size: '32 m²', bed: '1 King Bed', capacity: 2, price: 1850000, originalPrice: 2400000, refundable: true, breakfastIncluded: true, amenities: ['WiFi', 'AC', 'TV', 'Mini Bar', 'Safe Box'] },
  { id: 2, name: 'Superior Pool View', size: '40 m²', bed: '2 Queen Beds', capacity: 4, price: 2200000, originalPrice: null, refundable: true, breakfastIncluded: false, amenities: ['WiFi', 'AC', 'TV', 'Bathtub', 'Mini Bar'] },
  { id: 3, name: 'Signature Villa Suite', size: '85 m²', bed: '1 King Bed + Living Room', capacity: 2, price: 4500000, originalPrice: 5800000, refundable: true, breakfastIncluded: true, amenities: ['WiFi', 'AC', 'TV', 'Private Pool', 'Bathtub', 'Outdoor Shower', 'Pantry'] },
];

const reviews = [
  { id: 1, name: 'Rina S.', avatar: 'R', date: 'April 2026', rating: 9.6, text: 'Vila yang sangat indah dengan privasi terjaga. Kolam renang private-nya luar biasa, kami menghabiskan hampir seluruh waktu di sana. Staff sangat ramah dan responsif.', categories: { kebersihan: 10, lokasi: 9, kenyamanan: 10, pelayanan: 10 } },
  { id: 2, name: 'Budi T.', avatar: 'B', date: 'Maret 2026', rating: 8.8, text: 'Sangat sesuai untuk liburan keluarga. Area kolam renang luas dan aman untuk anak-anak. Sarapan sangat enak.', categories: { kebersihan: 9, lokasi: 8, kenyamanan: 9, pelayanan: 9 } },
  { id: 3, name: 'Maya L.', avatar: 'M', date: 'Februari 2026', rating: 9.2, text: 'Retreat sempurna untuk relaksasi. Spa-nya world-class. Room service cepat dan berkualitas.', categories: { kebersihan: 10, lokasi: 8, kenyamanan: 10, pelayanan: 9 } },
];

const ROOM_PHOTOS = [
  HOTEL_PHOTOS.roomDeluxe,
  HOTEL_PHOTOS.roomSuperior,
  HOTEL_PHOTOS.roomSuite,
];

const GALLERY_SLOTS = [
  { label: 'Main Building', img: HOTEL_PHOTOS.galleryMain, row: 'span 2', col: 'span 2' },
  { label: 'Pool', img: HOTEL_PHOTOS.galleryPool, row: '', col: '' },
  { label: 'Room', img: HOTEL_PHOTOS.galleryRoom, row: '', col: '' },
  { label: 'Garden', img: HOTEL_PHOTOS.galleryGarden, row: '', col: '' },
  { label: 'Restaurant', img: HOTEL_PHOTOS.galleryRestaurant, row: '', col: '' },
];

/* ─── Lightbox ────────────────────────────────────────── */
function GalleryLightbox({ lightbox, setLightbox }: { lightbox: number | null; setLightbox: (n: number | null) => void }) {
  if (lightbox === null) return null;
  return (
    <div onClick={() => setLightbox(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.92)', zIndex: 1000, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <div onClick={e => e.stopPropagation()} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', maxWidth: '90vw', height: '85vh' }}>
        <div style={{ fontFamily: 'Helvetica Neue', color: DS.white, fontSize: 15, marginBottom: 16, fontWeight: 500 }}>
          {lightbox + 1} / {GALLERY_SLOTS.length} - {GALLERY_SLOTS[lightbox].label}
        </div>
        <div style={{ flex: 1, minHeight: 0, width: '100%', maxWidth: layout.container['2xl'], display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
          <img src={GALLERY_SLOTS[lightbox].img} alt="Gallery" style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: 12, boxShadow: '0 24px 80px rgba(0,0,0,0.5)' }} />
        </div>
        <div style={{ display: 'flex', gap: 12, overflowX: 'auto', maxWidth: '100%', padding: '4px', flexShrink: 0 }}>
          {GALLERY_SLOTS.map((s, i) => (
            <div key={i} onClick={() => setLightbox(i)} style={{ width: 80, height: 56, flexShrink: 0, borderRadius: 8, overflow: 'hidden', outline: lightbox === i ? `2px solid ${DS.primary}` : '2px solid transparent', outlineOffset: 2, cursor: 'pointer', transition: 'all 0.2s', opacity: lightbox === i ? 1 : 0.4, transform: lightbox === i ? 'scale(1.05)' : 'scale(1)' }}
              onMouseEnter={e => (e.currentTarget.style.opacity = '1')} onMouseLeave={e => { if (lightbox !== i) e.currentTarget.style.opacity = '0.4'; }}>
              <img src={s.img} alt={s.label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          ))}
        </div>
      </div>
      <button onClick={() => setLightbox(null)} style={{ position: 'absolute', top: 24, right: 24, background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '50%', width: 44, height: 44, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }}>
        <X size={20} color={DS.white} />
      </button>
    </div>
  );
}

function RoomCard({ room, onBook, isMobile }: { room: typeof roomTypes[0]; onBook: (r: any) => void; isMobile: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const discount = room.originalPrice ? Math.round((1 - room.price / room.originalPrice) * 100) : 0;
  return (
    <div style={{ background: DS.white, borderRadius: 12, border: `1px solid ${DS.n100}`, overflow: 'hidden', marginBottom: 12 }}>
      <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row' }}>
        <div style={{ width: isMobile ? '100%' : 200, flexShrink: 0, overflow: 'hidden', minHeight: 140 }}>
          <img src={ROOM_PHOTOS[(room.id - 1) % ROOM_PHOTOS.length]} alt={room.name} style={{ width: '100%', height: '100%', objectFit: 'cover', minHeight: 140 }} />
        </div>
        <div style={{ flex: 1, padding: 16 }}>
          <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ marginBottom: isMobile ? 16 : 0 }}>
              <h3 style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 15, color: DS.dark, margin: '0 0 6px 0' }}>{room.name}</h3>
              <div style={{ display: 'flex', gap: 12, marginBottom: 8, flexWrap: 'wrap' }}>
                <span style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500, display: 'flex', alignItems: 'center', gap: 4 }}><Ruler size={12} strokeWidth={1.5} /> {room.size}</span>
                <span style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500, display: 'flex', alignItems: 'center', gap: 4 }}><BedSingle size={12} strokeWidth={1.5} /> {room.bed}</span>
                <span style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500, display: 'flex', alignItems: 'center', gap: 4 }}><Users size={12} strokeWidth={1.5} /> Maks {room.capacity} tamu</span>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                {room.amenities.slice(0, expanded ? undefined : 4).map(a => <span key={a} style={{ background: DS.surface, borderRadius: 99, padding: '2px 8px', fontFamily: 'Helvetica Neue', fontSize: 11, color: DS.n500 }}>{a}</span>)}
                {!expanded && room.amenities.length > 4 && <button onClick={() => setExpanded(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'Helvetica Neue', fontSize: 11, color: DS.accent }}>+{room.amenities.length - 4} lagi</button>}
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                {room.refundable && <span style={{ fontFamily: 'Helvetica Neue', fontSize: 11, color: DS.successText }}>✓ Bisa Dibatalkan</span>}
                {room.breakfastIncluded && <span style={{ fontFamily: 'Helvetica Neue', fontSize: 11, color: DS.successText }}>✓ Sarapan Gratis</span>}
              </div>
            </div>
            <div style={{ textAlign: isMobile ? 'left' : 'right', flexShrink: 0, marginLeft: isMobile ? 0 : 16, width: isMobile ? '100%' : 'auto' }}>
              {room.originalPrice && <div style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n400, textDecoration: 'line-through' }}>Rp {room.originalPrice.toLocaleString('id-ID')}</div>}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: isMobile ? 'flex-start' : 'flex-end' }}>
                <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 20, color: DS.primary }}>Rp {room.price.toLocaleString('id-ID')}</span>
                {discount > 0 && <span style={{ background: DS.error, color: DS.white, borderRadius: 99, padding: '2px 6px', fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 10 }}>−{discount}%</span>}
              </div>
              <div style={{ fontFamily: 'Helvetica Neue', fontSize: 11, color: DS.n400, marginBottom: 10 }}>/kamar/malam</div>
              <button onClick={() => onBook(room)} style={{ width: isMobile ? '100%' : 'auto', padding: '10px 20px', borderRadius: 999, border: 'none', background: DS.accent, color: DS.white, cursor: 'pointer', fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap' }}
                onMouseEnter={e => (e.currentTarget.style.background = DS.primary)}
                onMouseLeave={e => (e.currentTarget.style.background = DS.accent)}>
                Pilih Kamar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Location Icon ───────────────────────────────────── */
function LocationIcon({ size = 13, color = DS.n400 }: { size?: number; color?: string }) {
  return <MapPin size={size} color={color} />;
}

/* ─── Main Page ───────────────────────────────────────── */
export default function HotelDetailPage({ hotel, checkin, checkout, guests, onBack, onBook }: Props) {
  const { isMobile } = useBreakpoint();
  const [activeTab, setActiveTab] = useState('overview');
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const tabs = ['overview', 'rooms', 'amenities', 'reviews', 'location', 'policies'];
  const tabLabels: Record<string, string> = { overview: 'Ikhtisar', rooms: 'Kamar', amenities: 'Fasilitas', reviews: 'Ulasan', location: 'Lokasi', policies: 'Kebijakan' };
  const h = hotel || { name: 'Mercure Convention Center Ancol', stars: 4, rating: 4.4, reviewCount: 2437, location: 'Ancol, North Jakarta', type: 'Hotel' };

  const handleBook = (room: any) => {
    onBook({ name: room.name, price: room.price, breakfast: room.breakfastIncluded, refundable: room.refundable });
  };

  return (
    <div style={{ minHeight: '100vh', background: DS.surface, paddingBottom: isMobile ? 80 : 0 }}>
      <GalleryLightbox lightbox={lightbox} setLightbox={setLightbox} />

      {/* ─── DESKTOP HEADER & GALLERY ─── */}
      <div style={{ display: isMobile ? 'none' : 'block' }}>
        <div style={{ background: DS.white, borderBottom: `1px solid ${DS.n100}`, padding: '12px 24px' }}>
          <button onClick={onBack} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, color: DS.n500, fontFamily: 'Helvetica Neue', fontSize: 12 }}>
            <ArrowLeft size={16} color={DS.n400} />
            Kembali ke Hasil Pencarian
          </button>
        </div>
        <div style={{ maxWidth: layout.container['2xl'], margin: '0 auto', padding: '24px 80px' }}>
          <div style={{ position: 'relative' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gridTemplateRows: '220px 220px', gap: 4, borderRadius: 16, overflow: 'hidden' }}>
              {GALLERY_SLOTS.map((s, i) => (
                <div key={i} onClick={() => setLightbox(i)} style={{ gridRow: s.row || 'auto', gridColumn: s.col || 'auto', position: 'relative', cursor: 'pointer', overflow: 'hidden' }}>
                  <img src={s.img} alt={s.label} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s ease' }} onMouseEnter={e => ((e.currentTarget as HTMLImageElement).style.transform = 'scale(1.06)')} onMouseLeave={e => ((e.currentTarget as HTMLImageElement).style.transform = 'scale(1)')} />
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.28) 0%, transparent 55%)' }} />
                  {i === 4 && <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 15, color: DS.white }}>Lihat Semua</span></div>}
                </div>
              ))}
            </div>
          </div>

          {/* Desktop Title */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', margin: '24px 0 20px' }}>
            <div>
              <h1 style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 28, color: DS.dark, margin: '0 0 8px 0' }}>{h.name}</h1>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: 2 }}>{Array.from({ length: h.stars }).map((_, i) => <Star key={i} size={14} fill={DS.warning} color={DS.warning} />)}</div>
                <span style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500 }}>{h.type}</span>
                <span style={{ color: DS.n300 }}>·</span>
                <LocationIcon size={13} color={DS.n400} />
                <span style={{ fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.n500 }}>{(h as any).location || (h as any).loc}</span>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: 5, color: DS.dark, fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 18, lineHeight: 1 }}>
                <Star size={18} fill={DS.warning} color={DS.warning} strokeWidth={1.5} />
                {Number(h.rating || 0).toFixed(1)}
              </div>
              <div style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500, marginTop: 6, fontWeight: 600 }}>{((h as any).reviews || (h as any).reviewCount || 0).toLocaleString()} ulasan</div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── MOBILE GALLERY & TITLE ─── */}
      <div style={{ display: isMobile ? 'block' : 'none', background: DS.white, marginBottom: 12 }}>
        <div style={{ position: 'relative', width: '100%' }}>
          <div style={{ position: 'absolute', top: 16, left: 16, right: 16, display: 'flex', justifyContent: 'space-between', zIndex: 10 }}>
            <button onClick={onBack} style={{ width: 40, height: 40, borderRadius: '50%', background: DS.white, border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.15)', cursor: 'pointer' }}>
              <ArrowLeft size={20} color={DS.dark} />
            </button>
            <button aria-label="Bagikan hotel" style={{ width: 40, height: 40, borderRadius: '50%', background: DS.white, border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.15)', cursor: 'pointer' }}>
              <Share2 size={20} color={DS.dark} />
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gridTemplateRows: '250px 90px', gap: 2 }}>
            <div onClick={() => setLightbox(0)} style={{ gridColumn: 'span 3', cursor: 'pointer' }}>
              <img src={GALLERY_SLOTS[0].img} alt="main" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div onClick={() => setLightbox(1)} style={{ cursor: 'pointer' }}>
              <img src={GALLERY_SLOTS[1].img} alt="pool" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div onClick={() => setLightbox(2)} style={{ cursor: 'pointer' }}>
              <img src={GALLERY_SLOTS[2].img} alt="room" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div onClick={() => setLightbox(3)} style={{ position: 'relative', cursor: 'pointer' }}>
              <img src={GALLERY_SLOTS[3].img} alt="garden" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 13, color: DS.white }}>Lihat Semua</span>
              </div>
            </div>
          </div>
        </div>
        <div style={{ padding: '20px 16px' }}>
          <h1 style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 24, color: DS.dark, margin: '0 0 10px 0', lineHeight: 1.2 }}>{h.name}</h1>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
            <div style={{ display: 'flex', gap: 2 }}>{Array.from({ length: h.stars }).map((_, i) => <Star key={i} size={14} fill={DS.warning} color={DS.warning} />)}</div>
            <span style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500 }}>{h.type}</span>
            <span style={{ color: DS.n300 }}>·</span>
            <LocationIcon size={13} color={DS.n400} />
            <span style={{ fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.n500 }}>{(h as any).location || (h as any).loc}</span>
          </div>
          <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 16, color: DS.dark }}>
              <Star size={16} fill={DS.warning} color={DS.warning} strokeWidth={1.5} />
              {Number(h.rating || 0).toFixed(1)}
            </span>
            <span style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500, marginTop: 5, fontWeight: 600 }}>{((h as any).reviews || (h as any).reviewCount || 0).toLocaleString()} ulasan</span>
          </div>
        </div>
      </div>

      {/* ─── TABS & CONTENT ─── */}
      <div style={{ maxWidth: layout.container['2xl'], margin: '0 auto', padding: isMobile ? '0 16px' : '0 80px' }}>
        <div style={{ position: 'sticky', top: 0, zIndex: 50, background: isMobile ? DS.surface : DS.white, borderBottom: `2px solid ${DS.n100}`, marginBottom: 24, borderRadius: '8px 8px 0 0', overflowX: 'visible' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', minWidth: '0', overflowX: 'visible', whiteSpace: 'normal', gap: isMobile ? '0 4px' : 0 }}>
            {tabs.map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{ flex: '0 0 auto', width: 'fit-content', padding: isMobile ? '12px 10px' : '14px 20px', border: 'none', background: 'none', cursor: 'pointer', fontFamily: 'Helvetica Neue', fontWeight: activeTab === tab ? 700 : 400, fontSize: 13, color: activeTab === tab ? DS.accent : DS.n500, borderBottom: activeTab === tab ? `2px solid ${DS.accent}` : '2px solid transparent', marginBottom: -2, transition: 'all 0.15s', whiteSpace: 'nowrap' }}>
                {tabLabels[tab]}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: 24 }}>
          <div style={{ flex: 1 }}>
            {(activeTab === 'overview' || activeTab === 'rooms') && (
              <div>
                {activeTab === 'overview' && (
                  <div style={{ background: DS.white, borderRadius: 12, padding: isMobile ? 16 : 24, marginBottom: 20, border: `1px solid ${DS.n100}` }}>
                    <h2 style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 18, color: DS.dark, margin: '0 0 12px 0' }}>Tentang Hotel</h2>
                    <p style={{ fontFamily: 'Helvetica Neue', fontSize: 14, color: DS.n700, lineHeight: 1.7, letterSpacing: 0, margin: 0 }}>The Layar Seminyak adalah koleksi villa mewah yang terinspirasi dari arsitektur Bali tradisional dengan sentuhan kontemporer. Terletak di jantung Seminyak, setiap villa dilengkapi kolam renang private, taman tropis yang lush, dan pemandangan sawah yang memukau.</p>
                  </div>
                )}
                <h2 id="pilih-kamar" style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 18, color: DS.dark, margin: '0 0 16px 0', scrollMarginTop: 100 }}>Pilih Kamar</h2>
                {roomTypes.map(room => <RoomCard key={room.id} room={room} onBook={handleBook} isMobile={isMobile} />)}
              </div>
            )}
            {activeTab === 'reviews' && (
              <div>
                <div style={{ background: DS.white, borderRadius: 12, padding: 24, border: `1px solid ${DS.n100}`, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 24 }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 48, color: DS.dark, lineHeight: 1 }}>{Number(h.rating || 0).toFixed(1)}</div>
                    <div style={{ display: 'flex', gap: 2, justifyContent: 'center', margin: '8px 0' }}>{Array.from({ length: 5 }).map((_, i) => <Star key={i} size={16} fill={DS.warning} color={DS.warning} />)}</div>
                    <div style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500 }}>Dari {((h as any).reviews || (h as any).reviewCount || 0).toLocaleString('id-ID')} ulasan</div>
                  </div>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[5, 4, 3, 2, 1].map(s => (
                      <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500, width: 12 }}>{s}</div>
                        <div style={{ flex: 1, height: 6, background: DS.n50, borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{ height: '100%', background: DS.warning, width: s === 5 ? '80%' : s === 4 ? '15%' : '2%' }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                {reviews.map(r => (
                  <div key={r.id} style={{ background: DS.white, borderRadius: 12, padding: 20, border: `1px solid ${DS.n100}`, marginBottom: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 40, height: 40, borderRadius: '50%', background: DS.accentLight, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 16, color: DS.primary }}>{r.avatar}</div>
                        <div>
                          <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 13, color: DS.dark }}>{r.name}</div>
                          <div style={{ fontFamily: 'Helvetica Neue', fontSize: 11, color: DS.n400 }}>{r.date}</div>
                        </div>
                      </div>
                      <div style={{ background: r.rating >= 9 ? DS.success : DS.accent, color: DS.white, borderRadius: '8px 8px 8px 0', padding: '4px 8px', fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 14 }}>{r.rating}</div>
                    </div>
                    <p style={{ fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.n700, lineHeight: 1.6, margin: 0 }}>{r.text}</p>
                  </div>
                ))}
              </div>
            )}
            {activeTab === 'location' && (
              <div style={{ background: DS.white, borderRadius: 12, padding: isMobile ? 16 : 24, border: `1px solid ${DS.n100}` }}>
                <h2 style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 18, color: DS.dark, margin: '0 0 16px 0' }}>Lokasi Akomodasi</h2>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{ background: DS.primaryLight, padding: 10, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <MapPin size={24} color={DS.primary} />
                  </div>
                  <div>
                    <h3 style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 15, color: DS.dark, margin: '0 0 6px 0' }}>{h.name}</h3>
                    <p style={{ fontFamily: 'Helvetica Neue', fontSize: 14, color: DS.n700, margin: 0, lineHeight: 1.5 }}>
                      Jl. Kayu Aya No.104X, Seminyak, Kec. Kuta Utara, Kabupaten Badung, Bali 80361<br />
                      <span style={{ color: DS.n500, fontSize: 13 }}>Berada di pusat Seminyak, dekat dengan Seminyak Square dan Pantai Petitenget.</span>
                    </p>
                  </div>
                </div>
              </div>
            )}
            {activeTab === 'amenities' && (
              <div style={{ background: DS.white, borderRadius: 12, padding: isMobile ? 16 : 24, border: `1px solid ${DS.n100}` }}>
                <h2 style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 18, color: DS.dark, margin: '0 0 20px 0' }}>Fasilitas Hotel</h2>
                {[{ cat: 'Kolam & Relaksasi', items: ['Kolam Renang Outdoor', 'Kolam Renang Private', 'Spa & Wellness Center', 'Jacuzzi'] }, { cat: 'Makan & Minum', items: ['Restoran', 'Bar/Lounge', 'Room Service 24 Jam'] }, { cat: 'Konektivitas', items: ['WiFi Gratis', 'Smart TV'] }, { cat: 'Layanan', items: ['Resepsionis 24 Jam', 'Concierge', 'Laundry', 'Parkir Gratis'] }].map((cat, i) => (
                  <div key={i} style={{ marginBottom: 16 }}>
                    <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 13, color: DS.dark, marginBottom: 8 }}>{cat.cat}</div>
                    {cat.items.map(item => <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}><span style={{ color: DS.success }}>✓</span><span style={{ fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.n700 }}>{item}</span></div>)}
                  </div>
                ))}
              </div>
            )}
            {activeTab === 'policies' && (
              <div style={{ background: DS.white, borderRadius: 12, padding: isMobile ? 16 : 24, border: `1px solid ${DS.n100}` }}>
                <h2 style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 18, color: DS.dark, margin: '0 0 20px 0' }}>Kebijakan Hotel</h2>
                {[{ title: 'Check-in / Check-out', items: ['Check-in: Mulai pukul 14.00 WITA', 'Check-out: Hingga pukul 12.00 WITA'] }, { title: 'Pembatalan', items: ['Gratis batalkan hingga 48 jam sebelum check-in'] }, { title: 'Hewan Peliharaan', items: ['Hewan peliharaan tidak diperbolehkan'] }].map(section => (
                  <div key={section.title} style={{ marginBottom: 16, paddingBottom: 12, borderBottom: `1px solid ${DS.n100}` }}>
                    <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 14, color: DS.dark, marginBottom: 8 }}>{section.title}</div>
                    {section.items.map(item => <div key={item} style={{ display: 'flex', gap: 8, marginBottom: 4 }}><span style={{ color: DS.n400 }}>•</span><span style={{ fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.n700 }}>{item}</span></div>)}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Booking sidebar */}
          <div style={{ width: isMobile ? '100%' : 280, flexShrink: 0 }}>
            <div style={{ position: isMobile ? 'fixed' : 'sticky', top: isMobile ? 'auto' : 60, bottom: isMobile ? 0 : 'auto', left: isMobile ? 0 : 'auto', right: isMobile ? 0 : 'auto', background: DS.white, borderRadius: isMobile ? '16px 16px 0 0' : 12, padding: isMobile ? '16px 20px' : 20, border: isMobile ? 'none' : `1px solid ${DS.n100}`, boxShadow: isMobile ? '0 -4px 20px rgba(0,0,0,0.1)' : '0 4px 20px rgba(0,0,0,0.06)', zIndex: 90 }}>

              <div style={{ display: isMobile ? 'none' : 'block' }}>
                <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 13, color: DS.n500, marginBottom: 4 }}>Mulai dari</div>
                <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 24, color: DS.primary, marginBottom: 2 }}>Rp {roomTypes[0].price.toLocaleString('id-ID')}</div>
                <div style={{ fontFamily: 'Helvetica Neue', fontSize: 11, color: DS.n400, marginBottom: 16 }}>/kamar/malam · belum termasuk pajak</div>
                {checkin && checkout && (
                  <div style={{ background: DS.n50, borderRadius: 8, padding: 12, marginBottom: 16, border: `1px solid ${DS.n100}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500 }}>Check-in</span>
                      <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 12, color: DS.dark }}>{new Date(checkin).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500 }}>Check-out</span>
                      <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 12, color: DS.dark }}>{new Date(checkout).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, marginTop: 4 }}>
                      <span style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500 }}>Durasi & Tamu</span>
                      <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 12, color: DS.dark }}>
                        {Math.max(1, Math.round((new Date(checkout).getTime() - new Date(checkin).getTime()) / (1000 * 60 * 60 * 24)))} malam, {guests?.rooms || 1} kamar
                      </span>
                    </div>
                  </div>
                )}
                <button onClick={() => { setActiveTab('rooms'); setTimeout(() => document.getElementById('pilih-kamar')?.scrollIntoView({ behavior: 'smooth' }), 10); }} style={{ width: '100%', padding: '14px 0', borderRadius: 999, border: 'none', background: DS.accent, color: DS.white, cursor: 'pointer', fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 14, boxShadow: `0 4px 12px rgba(53,107,166,0.24)`, marginBottom: 10 }}
                  onMouseEnter={e => (e.currentTarget.style.background = DS.primary)}
                  onMouseLeave={e => (e.currentTarget.style.background = DS.accent)}>
                  Lihat Kamar
                </button>
              </div>

              <div style={{ display: isMobile ? 'block' : 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div>
                    <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 20, color: DS.primary }}>Rp {roomTypes[0].price.toLocaleString('id-ID')}</div>
                    <div style={{ fontFamily: 'Helvetica Neue', fontSize: 11, color: DS.n400 }}>/kamar/malam · belum termasuk pajak</div>
                  </div>
                  <button onClick={() => setDetailOpen(v => !v)} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, color: DS.accent, fontFamily: 'Helvetica Neue', fontSize: 12, fontWeight: 600 }}>
                    Lihat detail
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ transform: detailOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.25s' }}><path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </button>
                </div>
                <button onClick={() => { setActiveTab('rooms'); setTimeout(() => document.getElementById('pilih-kamar')?.scrollIntoView({ behavior: 'smooth' }), 10); }} style={{ width: '100%', padding: '14px 0', borderRadius: 999, border: 'none', background: DS.accent, color: DS.white, cursor: 'pointer', fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 14, boxShadow: `0 4px 12px rgba(53,107,166,0.24)` }}>
                  Lihat Kamar
                </button>
              </div>

              {/* Detail sheet (mobile) */}
              {isMobile && detailOpen && (
                <>
                  <div onClick={() => setDetailOpen(false)} className="res-sheet-backdrop" />
                  <div className="res-sheet open">
                    <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 12, marginBottom: 8 }}>
                      <div style={{ width: 40, height: 4, borderRadius: 99, background: '#DDD' }} />
                    </div>
                    <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 18, color: DS.dark, marginBottom: 16 }}>Detail Pemesanan</div>
                    <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 13, color: DS.n500, marginBottom: 4 }}>Mulai dari</div>
                    <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 24, color: DS.primary, marginBottom: 2 }}>Rp {roomTypes[0].price.toLocaleString('id-ID')}</div>
                    <div style={{ fontFamily: 'Helvetica Neue', fontSize: 11, color: DS.n400, marginBottom: 16 }}>/kamar/malam · belum termasuk pajak</div>
                    {checkin && checkout && (
                      <div style={{ background: DS.n50, borderRadius: 8, padding: 12, border: `1px solid ${DS.n100}` }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                          <span style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500 }}>Check-in</span>
                          <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 12, color: DS.dark }}>{new Date(checkin).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                          <span style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500 }}>Check-out</span>
                          <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 12, color: DS.dark }}>{new Date(checkout).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, marginTop: 4 }}>
                          <span style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n500 }}>Durasi & Tamu</span>
                          <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 12, color: DS.dark }}>
                            {Math.max(1, Math.round((new Date(checkout).getTime() - new Date(checkin).getTime()) / (1000 * 60 * 60 * 24)))} malam, {guests?.rooms || 1} kamar
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
