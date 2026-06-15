'use client';
import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { DS } from '../lib/ds';
import { CalendarIcon, ChevronDown, PersonIcon } from './Icons';

/* ─── Hooks ─── */
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    setIsMobile(window.innerWidth < 768);
    const fn = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);
  return isMobile;
}

function useIsNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    setNarrow(window.innerWidth < 1024);
    const fn = () => setNarrow(window.innerWidth < 1024);
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);
  return narrow;
}

/* ─── SheetShell ─── */
function SheetShell({ title, children, onClose, onBack, id }: {
  title: string; children: React.ReactNode;
  onClose: () => void; onBack?: () => void; id?: string;
}) {
  return createPortal(
    <div id={id} style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(15,23,42,0.46)' }} />
      <div style={{ position: 'relative', background: DS.white, borderRadius: '22px 22px 0 0', maxHeight: '86vh', overflowY: 'auto', padding: '12px 18px 20px', boxShadow: '0 -12px 34px rgba(15,23,42,0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'center', padding: '2px 0 12px' }}>
          <div style={{ width: 42, height: 4, borderRadius: 99, background: DS.n200 }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 14, gap: 4 }}>
          {onBack && (
            <button onClick={onBack} style={{ background: 'none', border: 0, padding: '4px 8px 4px 0', cursor: 'pointer', flexShrink: 0, display: 'flex', alignItems: 'center' }}>
              <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={DS.dark} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          )}
          <div style={{ fontFamily: DS.fontBody, fontWeight: 700, fontSize: 18, color: DS.dark, flex: 1 }}>{title}</div>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

/* ─── GuestCounter ─── */
function GuestCounter({ label, sub, value, onDec, onInc, min = 0, max }: {
  label: string; sub?: string; value: number;
  onDec: () => void; onInc: () => void; min?: number; max?: number;
}) {
  const incDisabled = max !== undefined && value >= max;
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: `1px solid ${DS.n100}` }}>
      <div>
        <div style={{ fontFamily: DS.fontBody, fontWeight: 500, fontSize: 13, color: DS.dark }}>{label}</div>
        {sub && <div style={{ fontFamily: DS.fontBody, fontSize: 11, color: DS.n400 }}>{sub}</div>}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={onDec} disabled={value <= min}
          style={{ width: 28, height: 28, borderRadius: '50%', border: `1.5px solid ${value <= min ? DS.n200 : DS.accent}`, background: 'none', cursor: value <= min ? 'default' : 'pointer', color: value <= min ? DS.n300 : DS.accent, fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}>−</button>
        <span style={{ fontFamily: DS.fontBody, fontWeight: 700, fontSize: 14, color: DS.dark, minWidth: 16, textAlign: 'center' }}>{value}</span>
        <button onClick={onInc} disabled={incDisabled}
          style={{ width: 28, height: 28, borderRadius: '50%', border: `1.5px solid ${incDisabled ? DS.n200 : DS.accent}`, background: incDisabled ? DS.n100 : DS.accent, cursor: incDisabled ? 'default' : 'pointer', color: incDisabled ? DS.n300 : DS.white, fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}>+</button>
      </div>
    </div>
  );
}

/* ─── DatePicker ─── */
const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const DAYS_SHORT   = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'];

interface DatePickerProps {
  label: string;
  value: Date | null;
  onChange: (d: Date) => void;
  minDate?: Date;
  openSignal?: number;
}

export function DatePicker({ label, value, onChange, minDate, openSignal = 0 }: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos]   = useState({ top: 0, left: 0, width: 0 });
  const triggerRef      = useRef<HTMLDivElement>(null);
  const isMobile        = useIsMobile();
  const today           = new Date();
  const [displayMonth, setDisplayMonth]     = useState(today.getMonth());
  const [displayYear, setDisplayYear]       = useState(today.getFullYear());
  const [yearPickerOpen, setYearPickerOpen] = useState(false);
  const [yearRangeStart, setYearRangeStart] = useState(Math.floor(today.getFullYear() / 12) * 12);

  const daysInMonth = new Date(displayYear, displayMonth + 1, 0).getDate();
  const firstDay    = new Date(displayYear, displayMonth, 1).getDay();
  const days: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

  const updatePosition = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + window.scrollY + 8, left: rect.left + window.scrollX, width: rect.width });
    }
  };

  const handleOpen = () => { updatePosition(); setOpen(o => !o); };

  useEffect(() => {
    if (!openSignal) return;
    const id = window.requestAnimationFrame(() => { updatePosition(); setOpen(true); });
    return () => window.cancelAnimationFrame(id);
  }, [openSignal]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (triggerRef.current && !triggerRef.current.contains(e.target as Node)) {
        const portal = document.getElementById('datepicker-portal');
        if (portal && portal.contains(e.target as Node)) return;
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const handleDayClick = (day: number | null) => {
    if (!day) return;
    const d = new Date(displayYear, displayMonth, day);
    onChange(d);
    setOpen(false);
  };

  const isSelected = (day: number | null) => {
    if (!day || !value) return false;
    return value.getDate() === day && value.getMonth() === displayMonth && value.getFullYear() === displayYear;
  };

  const isDisabled = (day: number | null) => {
    if (!day) return false;
    const d = new Date(displayYear, displayMonth, day);
    const floor = minDate
      ? new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate())
      : new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return d < floor;
  };

  const formatDate = (d: Date) =>
    `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;

  const calendarBody = (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <button onClick={() => { if (displayMonth === 0) { setDisplayMonth(11); setDisplayYear(y => y - 1); } else setDisplayMonth(m => m - 1); }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', width: 28, height: 28, borderRadius: 6, color: DS.n600, fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>‹</button>
        <button onClick={() => { setYearPickerOpen(v => !v); setYearRangeStart(Math.floor(displayYear / 12) * 12); }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: DS.fontBody, fontWeight: 700, fontSize: 14, color: DS.dark, padding: '2px 8px', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
          {MONTHS_SHORT[displayMonth]} {displayYear}
          <svg width="10" height="6" viewBox="0 0 10 6" fill="none">
            <path d={yearPickerOpen ? 'M1 5l4-4 4 4' : 'M1 1l4 4 4-4'} stroke={DS.n500} strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
        <button onClick={() => { if (displayMonth === 11) { setDisplayMonth(0); setDisplayYear(y => y + 1); } else setDisplayMonth(m => m + 1); }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', width: 28, height: 28, borderRadius: 6, color: DS.n600, fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>›</button>
      </div>
      {yearPickerOpen ? (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <button onClick={() => setYearRangeStart(s => s - 12)} style={{ background: 'none', border: 'none', cursor: 'pointer', width: 28, height: 28, borderRadius: 6, color: DS.n600, fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>‹</button>
            <span style={{ fontFamily: DS.fontBody, fontSize: 12, color: DS.n500 }}>{yearRangeStart} – {yearRangeStart + 11}</span>
            <button onClick={() => setYearRangeStart(s => s + 12)} style={{ background: 'none', border: 'none', cursor: 'pointer', width: 28, height: 28, borderRadius: 6, color: DS.n600, fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>›</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 6, marginBottom: 4 }}>
            {Array.from({ length: 12 }, (_, i) => yearRangeStart + i).map(y => (
              <button key={y} onClick={() => { setDisplayYear(y); setYearPickerOpen(false); }}
                style={{ height: 34, borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: DS.fontBody, fontSize: 13, fontWeight: y === displayYear ? 700 : 400, background: y === displayYear ? DS.accent : 'none', color: y === displayYear ? DS.white : y === today.getFullYear() ? DS.primary : DS.dark, transition: 'background 0.1s' }}
                onMouseEnter={e => { if (y !== displayYear) (e.currentTarget as HTMLElement).style.background = DS.surface; }}
                onMouseLeave={e => { if (y !== displayYear) (e.currentTarget as HTMLElement).style.background = 'none'; }}>
                {y}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2, marginBottom: 6 }}>
            {DAYS_SHORT.map(d => (
              <div key={d} style={{ textAlign: 'center', fontSize: 10, color: DS.n400, fontFamily: DS.fontBody, fontWeight: 700, padding: '2px 0' }}>{d}</div>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2 }}>
            {days.map((day, i) => (
              <button key={i} onClick={() => handleDayClick(day)} disabled={!day || isDisabled(day)}
                style={{ height: 34, borderRadius: 8, border: 'none', cursor: day && !isDisabled(day) ? 'pointer' : 'default', background: isSelected(day) ? DS.accent : 'none', color: !day ? 'transparent' : isSelected(day) ? DS.white : isDisabled(day) ? DS.n200 : DS.dark, fontFamily: DS.fontBody, fontSize: 13, fontWeight: isSelected(day) ? 700 : 400, transition: 'background 0.1s' }}
                onMouseEnter={e => { if (day && !isDisabled(day) && !isSelected(day)) (e.currentTarget as HTMLElement).style.background = DS.surface; }}
                onMouseLeave={e => { if (!isSelected(day)) (e.currentTarget as HTMLElement).style.background = 'none'; }}>
                {day || ''}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );

  const calendar = open
    ? isMobile
      ? <SheetShell id="datepicker-portal" title={label} onClose={() => setOpen(false)}>{calendarBody}</SheetShell>
      : createPortal(
        <div id="datepicker-portal" style={{ position: 'absolute', top: pos.top, left: pos.left, zIndex: 9999, background: DS.white, borderRadius: 12, padding: 16, boxShadow: '0 8px 32px rgba(0,0,0,0.15)', minWidth: 290, border: `1px solid ${DS.n100}` }}>
          {calendarBody}
        </div>,
        document.body
      )
    : null;

  return (
    <div style={{ position: 'relative', flex: 1 }}>
      <div ref={triggerRef} onClick={handleOpen}
        style={{ display: 'flex', alignItems: 'center', gap: 12, borderRadius: 8, background: 'transparent', cursor: 'pointer', transition: 'all 0.15s', border: 'none', width: '100%', height: '100%' }}>
        <CalendarIcon color={DS.white} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 11, color: DS.white, fontFamily: DS.fontBody, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 }}>{label}</div>
          <div style={{ fontSize: 14, color: value ? DS.white : DS.dark, fontFamily: DS.fontBody, fontWeight: 700 }}>
            {value ? formatDate(value) : 'Pilih tanggal'}
          </div>
        </div>
        <ChevronDown color={DS.white} />
      </div>
      {calendar}
    </div>
  );
}

/* ─── GuestPicker ─── */
interface GuestPickerProps {
  rooms: number; adults: number; children: number; childAges: number[];
  onChange: (rooms: number, adults: number, children: number, childAges: number[]) => void;
  label?: string; hideRooms?: boolean;
}

export function GuestPicker({ rooms, adults, children, childAges = [], onChange, label = 'Tamu & Kamar', hideRooms = false }: GuestPickerProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos]   = useState({ top: 0, left: 0 });
  const [view, setView] = useState<'main' | 'childAge'>('main');
  const [ageIndex, setAgeIndex] = useState<number | null>(null);
  const ref      = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const isNarrow = useIsNarrow();

  const MAX_CHILDREN = 10, MAX_ROOMS = 8, MAX_ADULTS = 32;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!ref.current || ref.current.contains(e.target as Node)) return;
      const portal = document.getElementById('guestpicker-portal');
      if (portal && portal.contains(e.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleClose = () => { setOpen(false); setView('main'); setAgeIndex(null); };

  const handleOpen = () => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      setPos({ top: rect.bottom + window.scrollY + 8, left: rect.left + window.scrollX });
    }
    if (!open) setView('main');
    setOpen(o => !o);
  };

  const guestSummary = hideRooms
    ? `${adults} Dewasa${children > 0 ? `, ${children} Anak` : ''}`
    : `${rooms} Kamar, ${adults} Dewasa${children > 0 ? `, ${children} Anak` : ''}`;

  const guestBody = (
    <>
      {!hideRooms && (
        <GuestCounter label="Kamar" value={rooms} min={1} max={MAX_ROOMS}
          onDec={() => onChange(Math.max(1, rooms - 1), Math.max(adults, Math.max(1, rooms - 1)), children, childAges)}
          onInc={() => onChange(rooms + 1, Math.max(adults, rooms + 1), children, childAges)} />
      )}
      <GuestCounter label="Dewasa" sub="Usia 18+" value={adults} min={hideRooms ? 1 : rooms} max={MAX_ADULTS}
        onDec={() => onChange(rooms, hideRooms ? Math.max(1, adults - 1) : Math.max(rooms, adults - 1), children, childAges)}
        onInc={() => onChange(rooms, adults + 1, children, childAges)} />
      <GuestCounter label="Anak" sub="Usia 0-16" value={children} min={0} max={MAX_CHILDREN}
        onDec={() => onChange(rooms, adults, Math.max(0, children - 1), childAges.slice(0, Math.max(0, children - 1)))}
        onInc={() => onChange(rooms, adults, children + 1, [...childAges, 5])} />
      {children > 0 && (
        <div style={{ padding: '12px 0', borderBottom: `1px solid ${DS.n100}` }}>
          <div style={{ fontFamily: DS.fontBody, fontWeight: 700, fontSize: 13, color: DS.dark, marginBottom: 8 }}>Usia Anak</div>
          <div style={{ display: 'grid', gridTemplateColumns: isNarrow ? '1fr' : '1fr 1fr', gap: 8 }}>
            {Array.from({ length: children }).map((_, i) =>
              isNarrow ? (
                <button key={i} type="button" onClick={() => { setAgeIndex(i); setView('childAge'); }}
                  style={{ minHeight: 44, padding: '10px 12px', borderRadius: 8, border: `1px solid ${DS.n200}`, background: DS.white, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: DS.fontBody, fontSize: 13, color: DS.dark, cursor: 'pointer' }}>
                  <span>Anak {i + 1}</span>
                  <strong>{(childAges[i] ?? 5) === 0 ? '< 1 tahun' : `${childAges[i] ?? 5} tahun`}</strong>
                </button>
              ) : (
                <select key={i} value={childAges[i] ?? 5} onChange={e => {
                  const newAges = [...childAges]; newAges[i] = +e.target.value;
                  onChange(rooms, adults, children, newAges);
                }} style={{ padding: '8px', borderRadius: 6, border: `1px solid ${DS.n200}`, fontFamily: DS.fontBody, fontSize: 12, outline: 'none', cursor: 'pointer', background: DS.white }}>
                  {Array.from({ length: 17 }).map((_, age) => (
                    <option key={age} value={age}>{age === 0 ? '< 1 tahun' : `${age} tahun`}</option>
                  ))}
                </select>
              )
            )}
          </div>
          <div style={{ fontFamily: DS.fontBody, fontSize: 10, color: DS.n900, marginTop: 6 }}>Usia anak diperlukan untuk menemukan harga yang sesuai.</div>
        </div>
      )}
      <button onClick={() => setOpen(false)}
        style={{ marginTop: 12, width: '100%', height: 40, borderRadius: 8, border: 'none', background: DS.accent, color: DS.white, fontFamily: DS.fontBody, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
        Selesai
      </button>
    </>
  );

  const agePickerBody = ageIndex !== null ? (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
      {Array.from({ length: 17 }).map((_, age) => (
        <button key={age} type="button" onClick={() => {
          const newAges = [...childAges]; newAges[ageIndex] = age;
          onChange(rooms, adults, children, newAges);
          setView('main'); setAgeIndex(null);
        }}
          style={{ minHeight: 44, borderRadius: 10, border: `1px solid ${(childAges[ageIndex] ?? 5) === age ? DS.accent : DS.n200}`, background: (childAges[ageIndex] ?? 5) === age ? DS.accentLight : DS.white, color: DS.dark, fontFamily: DS.fontBody, fontWeight: (childAges[ageIndex] ?? 5) === age ? 700 : 500, cursor: 'pointer' }}>
          {age === 0 ? '< 1 th' : `${age} th`}
        </button>
      ))}
    </div>
  ) : null;

  const sheetTitle = view === 'main' ? label : `Usia Anak ${ageIndex !== null ? ageIndex + 1 : ''}`;

  const dropdown = open
    ? isNarrow
      ? <SheetShell id="guestpicker-portal" title={sheetTitle} onClose={handleClose} onBack={view === 'childAge' ? () => { setView('main'); setAgeIndex(null); } : undefined}>
          {view === 'main' ? guestBody : agePickerBody}
        </SheetShell>
      : createPortal(
        <div id="guestpicker-portal" style={{ position: 'absolute', top: pos.top, left: pos.left, zIndex: 9999, background: DS.white, borderRadius: 12, padding: '4px 16px 12px', boxShadow: '0 8px 32px rgba(0,0,0,0.15)', minWidth: 280, border: `1px solid ${DS.n100}` }}>
          {guestBody}
        </div>,
        document.body
      )
    : null;

  return (
    <div ref={ref} style={{ position: 'relative', flex: 1 }}>
      <div onClick={handleOpen}
        style={{ display: 'flex', alignItems: 'center', gap: 12, borderRadius: 8, background: 'transparent', cursor: 'pointer', transition: 'all 0.15s', border: 'none', width: '100%', height: '100%' }}>
        <PersonIcon color={DS.white} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 11, color: DS.white, fontFamily: DS.fontBody, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 }}>{label}</div>
          <div style={{ fontSize: 14, color: DS.white, fontFamily: DS.fontBody, fontWeight: 700 }}>{guestSummary}</div>
        </div>
        <ChevronDown color={DS.white} />
      </div>
      {dropdown}
    </div>
  );
}

/* ─── PhoneCountryInput (for booking form) ─── */
const PHONE_COUNTRIES = [
  { name: 'Indonesia', dialCode: '+62', iso2: 'id' },
  { name: 'Malaysia', dialCode: '+60', iso2: 'my' },
  { name: 'Singapore', dialCode: '+65', iso2: 'sg' },
  { name: 'Australia', dialCode: '+61', iso2: 'au' },
  { name: 'United States', dialCode: '+1', iso2: 'us' },
  { name: 'United Kingdom', dialCode: '+44', iso2: 'gb' },
  { name: 'Japan', dialCode: '+81', iso2: 'jp' },
  { name: 'South Korea', dialCode: '+82', iso2: 'kr' },
  { name: 'China', dialCode: '+86', iso2: 'cn' },
  { name: 'India', dialCode: '+91', iso2: 'in' },
  { name: 'Saudi Arabia', dialCode: '+966', iso2: 'sa' },
  { name: 'UAE', dialCode: '+971', iso2: 'ae' },
  { name: 'Netherlands', dialCode: '+31', iso2: 'nl' },
  { name: 'Germany', dialCode: '+49', iso2: 'de' },
  { name: 'France', dialCode: '+33', iso2: 'fr' },
];

interface PhoneCountryInputProps {
  dialCode: string; phone: string;
  onDialCodeChange: (c: string) => void; onPhoneChange: (v: string) => void;
  error?: string; placeholder?: string;
}

export function PhoneCountryInput({ dialCode, phone, onDialCodeChange, onPhoneChange, error, placeholder = 'Nomor telepon' }: PhoneCountryInputProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  const selected = PHONE_COUNTRIES.find(c => c.dialCode === dialCode) || PHONE_COUNTRIES[0];
  const filtered = PHONE_COUNTRIES.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) || c.dialCode.includes(search)
  );

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="phone-country-field" ref={ref}>
      <div className={`phone-country-input${error ? ' is-error' : ''}`}>
        <button type="button" className="phone-country-input__select" onClick={() => { setOpen(!open); setSearch(''); }}>
          <img src={`https://flagcdn.com/w40/${selected.iso2}.png`} alt={selected.iso2} />
          <span>{selected.dialCode}</span>
          <ChevronDown size={12} />
        </button>
        <input type="tel" value={phone} onChange={e => onPhoneChange(e.target.value)} placeholder={placeholder} />
      </div>
      {open && (
        <div className="phone-country-menu">
          <div className="phone-country-menu__search">
            <span>🔍</span>
            <input autoFocus value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari negara..." />
          </div>
          <div className="phone-country-menu__list">
            {filtered.map(c => (
              <button key={c.iso2} type="button" className={c.dialCode === dialCode ? 'is-active' : ''} onClick={() => { onDialCodeChange(c.dialCode); setOpen(false); }}>
                <img src={`https://flagcdn.com/w40/${c.iso2}.png`} alt={c.iso2} />
                <span>{c.name}</span>
                <span style={{ marginLeft: 'auto', color: DS.n400, fontSize: 13 }}>{c.dialCode}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {error && <div style={{ fontSize: 11, color: DS.error, marginTop: 4, fontFamily: DS.fontBody }}>{error}</div>}
    </div>
  );
}
