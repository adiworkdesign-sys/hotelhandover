'use client';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import * as telephoneData from 'country-telephone-data';
import { DS } from '../lib/ds';
import { HOTEL_PHOTOS } from '../lib/photos';
import { BedDouble, ChevronDown, ChevronLeft, Moon, Search, Users, User, Mail } from 'lucide-react';

/* ─── SSR-safe breakpoint ─────────────────────────── */
function useBreakpoint() {
  const [w, setW] = useState(1024);
  useEffect(() => {
    setW(window.innerWidth);
    const fn = () => setW(window.innerWidth);
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);
  return { isMobile: w < 768, isCompact: w < 1024, w };
}

/* ─── Phone countries ─────────────────────────────── */
const PHONE_COUNTRIES: { iso: string; name: string; dial: string }[] = (telephoneData as any).allCountries
  .map(({ name, iso2, dialCode }: any) => ({
    iso: (iso2 as string).toUpperCase(),
    name: (name as string).replace(/\s*\(.+\)\s*$/, ''),
    dial: `+${dialCode}`,
  }))
  .sort((a: any, b: any) => a.name.localeCompare(b.name));

const normalizePhone = (raw: string, iso = 'ID', dial = '+62') => {
  let d = raw.replace(/\D/g, '');
  if (iso === 'ID') { d = d.replace(/^62/, '').replace(/^0+/, ''); }
  else { const dd = dial.replace(/\D/g, ''); if (dd && d.startsWith(dd)) d = d.slice(dd.length); d = d.replace(/^0+/, ''); }
  if (!d) return '';
  if (iso !== 'ID') return d;
  if (d.startsWith('8')) return d;
  const i = d.indexOf('8'); return i >= 0 ? d.slice(i) : '';
};

/* ─── Types ───────────────────────────────────────── */
interface Hotel { id: number; name: string; stars: number; rating: number; reviews: number; loc: string; price: number; img: string; [key: string]: any; }
interface Room { name: string; price: number; breakfast: boolean; refundable: boolean; }
interface GuestState { rooms: number; adults: number; children: number; childAges: number[]; }
export interface BookerData {
  title: string; name: string;
  dialCode: string; phone: string; email: string;
  guestTitle: string; guestName: string;
  sameAsBooker: boolean; specialRequest: string; guestPhone: string; guestCountry: string;
}
interface Props {
  hotel: Hotel; room: Room;
  checkin: Date; checkout: Date; guests: GuestState;
  onBack: () => void;
  onContinue: (b: BookerData) => void;
}

/* ─── Validation ──────────────────────────────────── */
const validateFullName = (value: string, label = 'Nama lengkap') => {
  const name = value.trim().replace(/\s+/g, ' ');
  if (!name) return 'Wajib diisi';
  if (name.length < 3 || name.length > 60) return 'Harus terdiri atas 3-60 karakter';
  if (/\d/.test(name)) return `${label} tidak boleh berisi angka`;
  if (!/^[\p{L}\s'.-]+$/u.test(name)) return `${label} hanya boleh berisi huruf, spasi, apostrof, titik, atau tanda hubung`;
  return '';
};
const validatePhone = (value: string, iso: string, required = true) => {
  const p = value.trim();
  if (!p) return required ? 'Wajib diisi' : '';
  if (p.length < 6 || p.length > 15) return 'Nomor HP harus 6-15 digit';
  if (/^(\d)\1+$/.test(p)) return 'Nomor HP tidak valid';
  if (iso === 'ID') {
    if (!p.startsWith('8')) return 'Nomor HP Indonesia harus diawali 8';
    if (p.length < 9 || p.length > 13) return 'Nomor HP Indonesia harus 9-13 digit setelah 0/+62';
  }
  return '';
};
const validateEmail = (value: string) => {
  const e = value.trim();
  if (!e) return 'Wajib diisi';
  if (e.length > 254) return 'Email maksimal 254 karakter';
  if (/\s/.test(e)) return 'Email tidak boleh berisi spasi';
  if ((e.match(/@/g) || []).length !== 1) return 'Format email tidak valid';
  const [local, domain] = e.split('@');
  if (!local || !domain) return 'Format email tidak valid';
  if (local.length > 64) return 'Bagian sebelum @ maksimal 64 karakter';
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return 'Format email tidak valid';
  if (!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)) return 'Format email tidak valid';
  if (domain.includes('..') || domain.startsWith('-') || domain.endsWith('-')) return 'Format domain email tidak valid';
  if (!/^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(domain)) return 'Format domain email tidak valid';
  const tld = domain.split('.').pop()!;
  if (!/^[A-Za-z]{2,}$/.test(tld)) return 'Domain email tidak valid';
  return '';
};

/* ─── Country list (Asal Negara) ─────────────────── */
const ALL_COUNTRIES = [
  { code:'ID', name:'Indonesia' }, { code:'MY', name:'Malaysia' }, { code:'SG', name:'Singapura' },
  { code:'TH', name:'Thailand' }, { code:'VN', name:'Vietnam' }, { code:'PH', name:'Filipina' },
  { code:'MM', name:'Myanmar' }, { code:'KH', name:'Kamboja' }, { code:'LA', name:'Laos' },
  { code:'BN', name:'Brunei Darussalam' }, { code:'TL', name:'Timor Leste' }, { code:'JP', name:'Jepang' },
  { code:'KR', name:'Korea Selatan' }, { code:'CN', name:'Tiongkok' }, { code:'TW', name:'Taiwan' },
  { code:'HK', name:'Hong Kong' }, { code:'IN', name:'India' }, { code:'PK', name:'Pakistan' },
  { code:'BD', name:'Bangladesh' }, { code:'LK', name:'Sri Lanka' }, { code:'NP', name:'Nepal' },
  { code:'AU', name:'Australia' }, { code:'NZ', name:'Selandia Baru' }, { code:'US', name:'Amerika Serikat' },
  { code:'CA', name:'Kanada' }, { code:'GB', name:'Inggris Raya' }, { code:'FR', name:'Prancis' },
  { code:'DE', name:'Jerman' }, { code:'IT', name:'Italia' }, { code:'ES', name:'Spanyol' },
  { code:'NL', name:'Belanda' }, { code:'RU', name:'Rusia' }, { code:'SA', name:'Arab Saudi' },
  { code:'AE', name:'Uni Emirat Arab' }, { code:'QA', name:'Qatar' }, { code:'TR', name:'Turki' },
  { code:'EG', name:'Mesir' }, { code:'ZA', name:'Afrika Selatan' }, { code:'NG', name:'Nigeria' },
  { code:'BR', name:'Brasil' }, { code:'AR', name:'Argentina' }, { code:'MX', name:'Meksiko' },
];

/* ─── Input with icon ─────────────────────────────── */
function Input({ icon, error, ...props }: { icon?: React.ReactNode; error?: string; [k: string]: any }) {
  return (
    <div style={{ position: 'relative' }}>
      {icon && <div style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: DS.n400, pointerEvents: 'none' }}>{icon}</div>}
      <input className={`ds-input${error ? ' is-error' : ''}`} style={{ paddingLeft: icon ? 38 : 14 }} {...props} />
    </div>
  );
}

/* ─── Phone Country Input ─────────────────────────── */
function PhoneCountryInput({ label, required, value, countryIso, onCountryChange, onChange, error }: {
  label: string; required?: boolean; value: string; countryIso: string;
  onCountryChange: (iso: string) => void; onChange: (v: string) => void; error?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLLabelElement>(null);
  const selected = PHONE_COUNTRIES.find(c => c.iso === countryIso) || PHONE_COUNTRIES.find(c => c.iso === 'ID')!;
  const isCompact = typeof window !== 'undefined' && window.innerWidth < 1024;

  const filtered = PHONE_COUNTRIES.filter(c => {
    const q = query.trim().toLowerCase();
    return !q || c.name.toLowerCase().includes(q) || c.dial.includes(q);
  });
  const visibleCountries = query.trim() ? filtered : [selected, ...filtered.filter(c => c.iso !== selected.iso)];

  useEffect(() => {
    if (!open || isCompact) return;
    const h = (e: MouseEvent) => { if (!wrapRef.current?.contains(e.target as Node)) { setOpen(false); setQuery(''); } };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open, isCompact]);

  const countryList = (
    <div style={{ flex: 1, overflowY: 'auto' }}>
      {visibleCountries.map(country => (
        <button key={`${country.iso}-${country.dial}`} type="button"
          onClick={() => { onCountryChange(country.iso); setOpen(false); setQuery(''); }}
          style={{ width: '100%', padding: '14px 16px', border: 'none', borderBottom: `1px solid ${DS.n50}`, background: country.iso === selected.iso ? DS.accentLight : DS.white, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', textAlign: 'left' }}>
          <img src={`https://flagcdn.com/w40/${country.iso.toLowerCase()}.png`} alt="" style={{ width: 24, borderRadius: 2, flexShrink: 0 }} />
          <span style={{ fontFamily: 'Helvetica Neue', fontSize: 14, color: DS.dark, flex: 1 }}>{country.name}</span>
          <span style={{ fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.n500 }}>{country.dial}</span>
        </button>
      ))}
    </div>
  );

  return (
    <label className="ds-field phone-country-field" ref={wrapRef}>
      <span className="ds-field__label">{label}{required && <span className="ds-field__required"> *</span>}</span>
      <div className={`phone-country-input${error ? ' is-error' : ''}`}>
        <button type="button" className="phone-country-input__select" onClick={() => setOpen(v => !v)} aria-label="Pilih kode negara">
          <img src={`https://flagcdn.com/w40/${selected.iso.toLowerCase()}.png`} alt={selected.name} />
          <span>{selected.dial}</span>
          <ChevronDown size={14} aria-hidden />
        </button>
        <input
          value={value}
          onChange={e => onChange(normalizePhone(e.target.value, selected.iso, selected.dial))}
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="8XXXXXXXXXX"
          maxLength={15}
          aria-invalid={Boolean(error)}
        />
        {open && typeof window !== 'undefined' && (
          window.innerWidth < 1024
            ? createPortal(
              <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: DS.white, display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderBottom: `1px solid ${DS.n100}`, flexShrink: 0 }}>
                  <button type="button" onClick={() => { setOpen(false); setQuery(''); }}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center' }}>
                    <ChevronLeft size={22} color={DS.dark} />
                  </button>
                  <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 17, color: DS.dark }}>Pilih Kode Negara</span>
                </div>
                <div style={{ padding: '12px 16px', borderBottom: `1px solid ${DS.n100}`, flexShrink: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: DS.n50, borderRadius: 10, padding: '10px 12px' }}>
                    <Search size={16} color={DS.n400} />
                    <input value={query} onChange={e => setQuery(e.target.value)} autoFocus placeholder="Cari negara atau kode"
                      style={{ flex: 1, border: 'none', background: 'none', fontFamily: 'Helvetica Neue', fontSize: 14, color: DS.dark, outline: 'none' }} />
                    {query && <button type="button" onClick={() => setQuery('')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontSize: 18, color: DS.n400, lineHeight: 1 }}>×</button>}
                  </div>
                </div>
                {countryList}
              </div>,
              document.body
            )
            : (
              <div className="phone-country-menu">
                <div className="phone-country-menu__search">
                  <Search size={15} aria-hidden />
                  <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari negara atau kode" autoFocus />
                </div>
                <div className="phone-country-menu__list">
                  {visibleCountries.map(country => (
                    <button key={`${country.iso}-${country.dial}`} type="button"
                      className={country.iso === selected.iso ? 'is-active' : ''}
                      onClick={() => { onCountryChange(country.iso); setOpen(false); setQuery(''); }}>
                      <img src={`https://flagcdn.com/w40/${country.iso.toLowerCase()}.png`} alt="" style={{ width: 24, borderRadius: 2, flexShrink: 0 }} />
                      <span>{country.name} ({country.dial})</span>
                    </button>
                  ))}
                </div>
              </div>
            )
        )}
      </div>
      {error && <span className="ds-field__helper is-error">{error}</span>}
    </label>
  );
}

/* ─── Country Select (Asal Negara) ───────────────── */
function CountrySelect({ value, onChange, isCompact }: { value: string; onChange: (v: string) => void; isCompact: boolean }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const selected = ALL_COUNTRIES.find(c => c.name === value) || ALL_COUNTRIES[0];
  const filtered = query.trim() ? ALL_COUNTRIES.filter(c => c.name.toLowerCase().includes(query.toLowerCase())) : ALL_COUNTRIES;

  useEffect(() => {
    if (!open || isCompact) return;
    const h = (e: MouseEvent) => { if (containerRef.current && !containerRef.current.contains(e.target as Node)) { setOpen(false); setQuery(''); } };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open, isCompact]);

  const countryListItems = (
    <>
      {filtered.length === 0 && <div style={{ padding: 14, textAlign: 'center', color: DS.n400, fontSize: 13, fontFamily: 'Helvetica Neue' }}>Negara tidak ditemukan</div>}
      {filtered.map(c => (
        <div key={c.code} onClick={() => { onChange(c.name); setOpen(false); setQuery(''); }}
          style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', borderBottom: `1px solid ${DS.n50}`, background: c.name === value ? DS.accentLight : 'none' }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = DS.n50}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = c.name === value ? DS.accentLight : 'none'}>
          <img src={`https://flagcdn.com/w20/${c.code.toLowerCase()}.png`} width="20" alt={c.name} style={{ borderRadius: 2, flexShrink: 0 }} />
          <span style={{ fontSize: 13, color: DS.dark }}>{c.name}</span>
          {c.name === value && <span style={{ marginLeft: 'auto', color: DS.primary, fontSize: 14 }}>✓</span>}
        </div>
      ))}
    </>
  );

  const trigger = (
    <div ref={isCompact ? undefined : containerRef} style={{ position: 'relative' }}>
      <div className="ds-input" onClick={() => { setOpen(true); setQuery(''); if (!isCompact) setTimeout(() => inputRef.current?.focus(), 50); }}
        style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
        <img src={`https://flagcdn.com/w20/${selected.code.toLowerCase()}.png`} width="20" alt={selected.name} style={{ borderRadius: 2, flexShrink: 0 }} />
        <span style={{ color: DS.dark, flex: 1 }}>{selected.name}</span>
        <ChevronDown size={16} color={DS.n400} />
      </div>
      {!isCompact && open && (
        <div ref={containerRef} style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4, background: '#fff', border: `1px solid ${DS.n100}`, borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', zIndex: 200, display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '10px 12px', borderBottom: `1px solid ${DS.n100}` }}>
            <input ref={inputRef} value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari negara..."
              style={{ width: '100%', border: `1px solid ${DS.n100}`, borderRadius: 8, padding: '8px 12px', fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.dark, outline: 'none', boxSizing: 'border-box' }} />
          </div>
          <div style={{ maxHeight: 220, overflowY: 'auto' }}>{countryListItems}</div>
        </div>
      )}
    </div>
  );

  if (isCompact && open) {
    return (
      <>
        {trigger}
        {createPortal(
          <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: DS.white, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderBottom: `1px solid ${DS.n100}`, flexShrink: 0 }}>
              <button type="button" onClick={() => { setOpen(false); setQuery(''); }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center' }}>
                <ChevronLeft size={22} color={DS.dark} />
              </button>
              <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 17, color: DS.dark }}>Pilih Asal Negara</span>
            </div>
            <div style={{ padding: '12px 16px', borderBottom: `1px solid ${DS.n100}`, flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: DS.n50, borderRadius: 10, padding: '10px 12px' }}>
                <Search size={16} color={DS.n400} />
                <input value={query} onChange={e => setQuery(e.target.value)} autoFocus placeholder="Cari negara..."
                  style={{ flex: 1, border: 'none', background: 'none', fontFamily: 'Helvetica Neue', fontSize: 14, color: DS.dark, outline: 'none' }} />
                {query && <button type="button" onClick={() => setQuery('')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontSize: 18, color: DS.n400, lineHeight: 1 }}>×</button>}
              </div>
            </div>
            <div style={{ flex: 1, overflowY: 'auto' }}>{countryListItems}</div>
          </div>,
          document.body
        )}
      </>
    );
  }

  return trigger;
}

/* ─── Bottom sheet wrapper ────────────────────────── */
function SummarySheet({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="mobile-only">
      {open && <div className="res-sheet-backdrop" onClick={onClose} />}
      <div className={`res-sheet${open ? ' open' : ''}`}>
        <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 12, marginBottom: 8 }}>
          <div style={{ width: 40, height: 4, borderRadius: 99, background: '#DDD' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 20 }}>
          <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 18, color: '#1A1A2E' }}>{title}</span>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ─── Chevron ─────────────────────────────────────── */
function Chevron({ up }: { up: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
      style={{ transform: up ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.25s', flexShrink: 0 }}>
      <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ─── Main Component ──────────────────────────────── */
export default function BookingFormPage({ hotel, room, checkin, checkout, guests, onBack, onContinue }: Props) {
  const { isMobile, isCompact } = useBreakpoint();
  const h = hotel || { name: 'The Layar Seminyak', stars: 5, rating: 9.4, loc: 'Seminyak, Bali', img: HOTEL_PHOTOS.galleryMain } as any;
  const r = room || { name: 'Deluxe Garden View', price: 1850000, refundable: true, breakfast: true };

  const nights = useMemo(() => {
    if (checkin && checkout) {
      const diff = new Date(checkout).getTime() - new Date(checkin).getTime();
      return Math.max(1, Math.round(diff / (1000 * 60 * 60 * 24)));
    }
    return 2;
  }, [checkin, checkout]);

  const roomsCount = guests?.rooms || 1;
  const subtotal = r.price * nights * roomsCount;
  const tax = Math.round(subtotal * 0.11);
  const serviceFee = Math.round(subtotal * 0.05);
  const total = subtotal + tax + serviceFee;

  const [guestSameAsBooker, setGuestSameAsBooker] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [titleSheet, setTitleSheet] = useState<string | null>(null);
  const [form, setForm] = useState({
    bookerTitle: 'Tuan', bookerName: '',
    bookerPhoneCountry: 'ID', bookerPhone: '', bookerEmail: '',
    guestTitle: 'Tuan', guestName: '',
    guestPhoneCountry: 'ID', guestPhone: '', guestCountry: 'Indonesia',
    specialRequest: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const setField = (k: string, v: string) => { setForm(f => ({ ...f, [k]: v })); setErrors(er => ({ ...er, [k]: '' })); };

  const validate = () => {
    const e: Record<string, string> = {};
    const nameErr = validateFullName(form.bookerName, 'Nama lengkap');
    if (nameErr) e.bookerName = nameErr;
    const phoneErr = validatePhone(form.bookerPhone, form.bookerPhoneCountry);
    if (phoneErr) e.bookerPhone = phoneErr;
    const emailErr = validateEmail(form.bookerEmail);
    if (emailErr) e.bookerEmail = emailErr;
    if (!guestSameAsBooker) {
      const gErr = validateFullName(form.guestName, 'Nama tamu');
      if (gErr) e.guestName = gErr;
      const gpErr = validatePhone(form.guestPhone, form.guestPhoneCountry, false);
      if (gpErr) e.guestPhone = gpErr;
    }
    return e;
  };

  const handleSubmit = () => {
    const e = validate();
    if (Object.keys(e).length > 0) { setErrors(e); return; }
    const dial = (iso: string) => PHONE_COUNTRIES.find(c => c.iso === iso)?.dial || '+62';
    const withDial = (phone: string, iso: string) => phone.trim() ? `${dial(iso)} ${phone.trim()}` : '';
    onContinue({
      title: form.bookerTitle, name: form.bookerName,
      dialCode: dial(form.bookerPhoneCountry),
      phone: form.bookerPhone, email: form.bookerEmail,
      guestTitle: guestSameAsBooker ? form.bookerTitle : form.guestTitle,
      guestName: guestSameAsBooker ? form.bookerName : form.guestName,
      guestPhone: guestSameAsBooker ? withDial(form.bookerPhone, form.bookerPhoneCountry) : withDial(form.guestPhone, form.guestPhoneCountry),
      guestCountry: form.guestCountry,
      sameAsBooker: guestSameAsBooker,
      specialRequest: form.specialRequest,
    });
  };

  const titleOptions = ['Tuan', 'Nyonya', 'Nona'];

  /* Sapaan: mobile → bottom sheet, tablet+desktop → select */
  const titleSel = (id: 'bookerTitle' | 'guestTitle') => (
    isMobile ? (
      <label className="ds-field">
        <span className="ds-field__label">Sapaan<span className="ds-field__required"> *</span></span>
        <button type="button" onClick={() => setTitleSheet(id)}
          style={{ width: '100%', minHeight: 44, border: `1px solid ${DS.n200}`, borderRadius: 8, background: DS.white, padding: '0 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontFamily: 'Helvetica Neue', fontSize: 14, color: DS.dark, cursor: 'pointer' }}>
          <span>{form[id]}</span>
          <ChevronDown size={16} color={DS.n400} />
        </button>
      </label>
    ) : (
      <label className="ds-field">
        <span className="ds-field__label">Sapaan<span className="ds-field__required"> *</span></span>
        <select className="ds-input ds-select" value={form[id]} onChange={e => setField(id, e.target.value)}>
          {titleOptions.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      </label>
    )
  );

  const renderSummarySnapshot = () => (
    <>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 12 }}>
        <img src={h.img || HOTEL_PHOTOS.galleryMain} alt={h.name}
          style={{ width: 60, height: 60, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 13, color: DS.dark, marginBottom: 2, lineHeight: 1.3 }}>{h.name}</div>
          <div style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n600, marginBottom: 6 }}>{r.name}</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {r.refundable && <span style={{ fontFamily: 'Helvetica Neue', fontSize: 11, color: '#0d9469', background: '#edfaf5', borderRadius: 99, padding: '2px 8px', border: '1px solid #b6f0da' }}>✓ Bisa Dibatalkan</span>}
            {r.breakfast && <span style={{ fontFamily: 'Helvetica Neue', fontSize: 11, color: '#0d9469', background: '#edfaf5', borderRadius: 99, padding: '2px 8px', border: '1px solid #b6f0da' }}>✓ Sarapan Gratis</span>}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: checkin ? 10 : 0 }}>
        {[{ icon: <Moon size={13} />, label: `${nights} malam` }, { icon: <BedDouble size={13} />, label: `${roomsCount} kamar` }, { icon: <Users size={13} />, label: `${guests?.adults || 2} dewasa` }].map(({ icon, label }) => (
          <span key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n600 }}>{icon}{label}</span>
        ))}
      </div>
      {checkin && checkout && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: DS.n50, borderRadius: 8, padding: '8px 10px', marginTop: 4 }}>
          <span style={{ fontFamily: 'Helvetica Neue', fontSize: 11, color: DS.n600, flexShrink: 0 }}>Jadwal Inap</span>
          <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 11, color: DS.dark }}>
            {new Date(checkin).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
            {' – '}
            {new Date(checkout).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </div>
      )}
    </>
  );

  const renderPriceRows = () => (
    <>
      {[
        { label: `${r.name} × ${nights} malam × ${roomsCount} kamar`, value: subtotal },
        { label: 'Pajak (11%)', value: tax },
        { label: 'Biaya Layanan (5%)', value: serviceFee },
      ].map(item => (
        <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, gap: 8 }}>
          <span style={{ fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.n700, flex: 1 }}>{item.label}</span>
          <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 500, fontSize: 13, color: DS.dark, flexShrink: 0 }}>Rp {item.value.toLocaleString('id-ID')}</span>
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderTop: `2px solid ${DS.n100}`, marginTop: 4, marginBottom: 16 }}>
        <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 15, color: DS.dark }}>Total</span>
        <span style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 18, color: DS.primary }}>Rp {total.toLocaleString('id-ID')}</span>
      </div>
    </>
  );

  return (
    <div style={{ minHeight: '100vh', background: DS.surface }}>
      {/* Top nav */}
      <div style={{ background: DS.white, borderBottom: `1px solid ${DS.n100}`, padding: '12px 24px' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, color: DS.n500, fontFamily: 'Helvetica Neue', fontSize: 12 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M19 12H5M12 5l-7 7 7 7" stroke={DS.n400} strokeWidth="2" strokeLinecap="round" /></svg>
          Kembali ke detail hotel
        </button>
      </div>

      <div className="res-container" style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div className="res-flex-row">

          {/* ── LEFT: form ── */}
          <div style={{ flex: 1, minWidth: 0 }}>

            {/* Data Pemesan */}
            <div style={{ background: DS.white, borderRadius: 14, border: `1px solid ${DS.n100}`, marginBottom: 14 }}>
              <div style={{ padding: '16px 20px', borderBottom: `1px solid ${DS.n100}` }}>
                <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 15, color: DS.dark }}>Data Pemesan (Kontak Utama)</div>
              </div>
              <div style={{ padding: '16px 20px' }}>
                <div className="res-form-grid" style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '112px 1fr 1fr', gap: isMobile ? 12 : '0 16px', marginBottom: isMobile ? 0 : 16 }}>
                  {titleSel('bookerTitle')}
                  <label className="ds-field">
                    <span className="ds-field__label">Nama Lengkap<span className="ds-field__required"> *</span></span>
                    <Input icon={<User size={15} />} error={errors.bookerName} placeholder="Sesuai KTP/Paspor" value={form.bookerName} maxLength={60}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setField('bookerName', e.target.value)} />
                    {errors.bookerName && <span className="ds-field__helper is-error">{errors.bookerName}</span>}
                  </label>
                  <PhoneCountryInput
                    label="Nomor HP / WhatsApp" required
                    value={form.bookerPhone} countryIso={form.bookerPhoneCountry} error={errors.bookerPhone}
                    onCountryChange={iso => setField('bookerPhoneCountry', iso)}
                    onChange={v => setField('bookerPhone', v)}
                  />
                </div>
                <div style={{ marginTop: isMobile ? 12 : 0 }}>
                  <label className="ds-field">
                    <span className="ds-field__label">Email<span className="ds-field__required"> *</span></span>
                    <Input icon={<Mail size={15} />} error={errors.bookerEmail} type="email" placeholder="email@example.com" value={form.bookerEmail} maxLength={254}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setField('bookerEmail', e.target.value)} />
                    {errors.bookerEmail && <span className="ds-field__helper is-error">{errors.bookerEmail}</span>}
                  </label>
                </div>
              </div>
            </div>

            {/* Data Tamu */}
            <div style={{ background: DS.white, borderRadius: 14, border: `1px solid ${DS.n100}`, marginBottom: 14 }}>
              <div style={{ padding: '16px 20px', borderBottom: `1px solid ${DS.n100}` }}>
                <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 15, color: DS.dark }}>Data Tamu Menginap</div>
              </div>
              <div style={{ padding: '16px 20px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginBottom: 16 }}>
                  <div onClick={() => setGuestSameAsBooker(v => !v)}
                    style={{ width: 36, height: 20, borderRadius: 99, background: guestSameAsBooker ? DS.accent : DS.n200, position: 'relative', transition: 'background 0.2s', cursor: 'pointer', flexShrink: 0 }}>
                    <div style={{ position: 'absolute', top: 2, left: guestSameAsBooker ? 18 : 2, width: 16, height: 16, borderRadius: '50%', background: DS.white, transition: 'left 0.2s' }} />
                  </div>
                  <span style={{ fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.n600 }}>Sama dengan data pemesan</span>
                </label>

                {guestSameAsBooker ? (
                  <div style={{ background: DS.surface, borderRadius: 8, padding: '12px 16px', fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.n500, marginBottom: 16 }}>
                    Data tamu menginap akan mengikuti data pemesan di atas.
                  </div>
                ) : (
                  <>
                    <div className="res-form-grid" style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '112px 1fr 1fr', gap: isMobile ? 12 : '0 16px' }}>
                      {titleSel('guestTitle')}
                      <label className="ds-field">
                        <span className="ds-field__label">Nama Tamu Menginap<span className="ds-field__required"> *</span></span>
                        <Input icon={<User size={15} />} error={errors.guestName} placeholder="Sesuai KTP/Paspor" value={form.guestName} maxLength={60}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setField('guestName', e.target.value)} />
                        {errors.guestName && <span className="ds-field__helper is-error">{errors.guestName}</span>}
                      </label>
                      <PhoneCountryInput
                        label="No. HP / WhatsApp Tamu (Opsional)"
                        value={form.guestPhone} countryIso={form.guestPhoneCountry} error={errors.guestPhone}
                        onCountryChange={iso => setField('guestPhoneCountry', iso)}
                        onChange={v => setField('guestPhone', v)}
                      />
                    </div>
                  </>
                )}

                {/* Asal Negara — selalu tampil, tidak terpengaruh toggle */}
                <div style={{ marginTop: guestSameAsBooker ? 0 : (isMobile ? 12 : 16) }}>
                  <label style={{ display: 'block', fontFamily: 'Helvetica Neue', fontWeight: 500, fontSize: 12, color: DS.n600, marginBottom: 6 }}>Asal Negara/Wilayah</label>
                  <CountrySelect value={form.guestCountry} onChange={v => setField('guestCountry', v)} isCompact={isCompact} />
                </div>

                <div style={{ marginTop: 16 }}>
                  <label className="ds-field">
                    <span className="ds-field__label">Permintaan Khusus (opsional)</span>
                    <textarea className="ds-input ds-textarea" value={form.specialRequest}
                      onChange={e => setField('specialRequest', e.target.value)}
                      placeholder="Misalnya: kamar lantai atas, extra pillow, dll." rows={3} />
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* ── RIGHT: sticky summary (desktop only) ── */}
          <div className="res-summary-col" style={{ width: 340, flexShrink: 0 }}>
            <div style={{ position: 'sticky', top: 20, background: DS.white, borderRadius: 12, border: `1px solid ${DS.n100}`, boxShadow: '0 4px 20px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px', borderBottom: `1px solid ${DS.n100}` }}>
                <h3 style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 15, color: DS.dark, margin: '0 0 14px 0' }}>Rincian Pesanan</h3>
                {renderSummarySnapshot()}
              </div>
              <div style={{ padding: '16px 20px' }}>
                <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 600, fontSize: 12, color: DS.n500, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Rincian Harga</div>
                {renderPriceRows()}
                <button onClick={handleSubmit} className="ds-btn ds-btn--primary ds-btn--lg" style={{ width: '100%', marginBottom: 10 }}>
                  <span>Lanjut ke Pembayaran</span>
                </button>
                <div style={{ textAlign: 'center', fontFamily: 'Helvetica Neue', fontSize: 11, color: DS.n400 }}>Transaksi aman dan terenkripsi SSL</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Fixed bottom bar (mobile/tablet) ── */}
      <div className="mobile-only">
        <div className="res-bottom-bar">
          <div className="res-bottom-bar-price" onClick={() => setSheetOpen(v => !v)}>
            <div>
              <div style={{ fontFamily: 'Helvetica Neue', fontSize: 11, color: '#888', marginBottom: 2 }}>Total Pembayaran</div>
              <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 18, color: DS.primary }}>Rp {total.toLocaleString('id-ID')}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#888' }}>
              <span style={{ fontFamily: 'Helvetica Neue', fontSize: 12 }}>Lihat detail</span>
              <Chevron up={sheetOpen} />
            </div>
          </div>
          <button onClick={handleSubmit} className="ds-btn ds-btn--primary ds-btn--lg"><span>Lanjut ke Pembayaran</span></button>
        </div>
      </div>

      {/* ── Bottom sheet: Rincian Pesanan ── */}
      <SummarySheet title="Rincian Pesanan" open={sheetOpen} onClose={() => setSheetOpen(false)}>
        <div style={{ paddingBottom: 16, borderBottom: `1px solid ${DS.n100}`, marginBottom: 16 }}>
          {renderSummarySnapshot()}
        </div>
        <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 600, fontSize: 12, color: DS.n500, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Rincian Harga</div>
        {renderPriceRows()}
      </SummarySheet>

      {/* ── Bottom sheet: Pilih Sapaan ── */}
      <SummarySheet title="Pilih Sapaan" open={Boolean(titleSheet)} onClose={() => setTitleSheet(null)}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {titleOptions.map(option => (
            <button key={option} type="button" onClick={() => {
              if (titleSheet) setField(titleSheet, option);
              setTitleSheet(null);
            }}
              style={{ minHeight: 46, borderRadius: 10, border: `1.5px solid ${titleSheet && form[titleSheet as keyof typeof form] === option ? DS.accent : DS.n100}`, background: titleSheet && form[titleSheet as keyof typeof form] === option ? DS.accentLight : DS.white, color: DS.dark, fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 14, cursor: 'pointer', textAlign: 'left', padding: '0 14px' }}>
              {option}
            </button>
          ))}
        </div>
      </SummarySheet>
    </div>
  );
}
