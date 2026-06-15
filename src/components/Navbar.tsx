'use client';
import { useState } from 'react';
import { DS, layout } from '../lib/ds';

const TABS = [
  { id: 'tour',    label: 'Tours' },
  { id: 'flight',  label: 'Flight' },
  { id: 'hotel',   label: 'Hotel' },
  { id: 'train',   label: 'Train' },
  { id: 'visa',    label: 'Visa & Document', disabled: true },
  { id: 'promo',   label: 'Promo',           disabled: true },
];

type Props = { activeTab?: string; onTabChange?: (tab: string) => void };

export default function Navbar({ activeTab = 'hotel', onTabChange }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="navbar-container" style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000,
      background: 'rgba(24, 47, 74, 0.85)',
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      borderBottom: '1px solid rgba(255,255,255,0.08)',
      height: 72,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    }}>
      <div className="navbar-inner" style={{
        maxWidth: layout.container['2xl'],
        width: '100%',
        margin: '0 auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
      }}>

        {/* Logo */}
        <button
          className="navbar-brand"
          onClick={() => onTabChange?.('hotel')}
          style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, padding: '4px 8px', borderRadius: 8, transition: 'background 0.2s' }}
          onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
        >
          <svg width="36" height="36" viewBox="0 0 40 40" fill="none">
            <path d="M20 4 C20 4 10 16 10 26 C10 31.5228 14.4772 36 20 36 C25.5228 36 30 31.5228 30 26 C30 20 25 15 20 4 Z" fill="transparent" stroke="white" strokeWidth="2.5"/>
            <circle cx="20" cy="27" r="3" fill="white"/>
            <path d="M14 26 C14 22.6863 16.6863 20 20 20" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
          </svg>
          <span style={{ color: '#fff', fontFamily: 'Helvetica Neue, sans-serif', fontWeight: 800, fontSize: 18, letterSpacing: '-0.5px' }}>
            BeningMata
          </span>
        </button>

        {/* Nav tabs — desktop */}
        <div className="nav-links hide-on-mobile" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {TABS.map(({ id, label, disabled }) => {
            const isActive = activeTab === id;
            return (
              <button key={id}
                className="nav-link-btn"
                onClick={() => !disabled && onTabChange?.(id)}
                style={{
                  background: isActive ? 'rgba(255,255,255,0.12)' : 'transparent',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: 999,
                  color: isActive ? '#fff' : disabled ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.7)',
                  fontFamily: 'Helvetica Neue, sans-serif',
                  fontSize: 14,
                  fontWeight: isActive ? 600 : 500,
                  cursor: disabled ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s ease',
                  transform: isActive ? 'scale(1.02)' : 'scale(1)',
                }}
                onMouseEnter={e => {
                  if (!disabled && !isActive) {
                    (e.currentTarget as HTMLElement).style.color = '#fff';
                    (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.06)';
                  }
                }}
                onMouseLeave={e => {
                  if (!isActive && !disabled) {
                    (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.7)';
                    (e.currentTarget as HTMLElement).style.background = 'transparent';
                  }
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Right actions */}
        <div className="navbar-actions" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="hide-on-mobile" style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'transparent', border: '1px solid #fff', borderRadius: 999,
            padding: '8px 16px', color: '#fff',
            fontFamily: 'Helvetica Neue', fontSize: 13, fontWeight: 500, cursor: 'pointer',
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
              <path d="M3 3v5h5"/>
            </svg>
            <span>Instant Service</span>
          </button>

          {/* Mobile hamburger */}
          <button className="mobile-only" onClick={() => setMenuOpen(true)}
            style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', cursor: 'pointer', padding: 8, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {menuOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,30,50,0.96)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)', zIndex: 9999, display: 'flex', flexDirection: 'column', animation: 'fadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
          <div style={{ height: 72, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px' }}>
            <div style={{ color: '#fff', fontFamily: 'Helvetica Neue', fontWeight: 800, fontSize: 18, letterSpacing: '-0.5px' }}>BeningMata</div>
            <button onClick={() => setMenuOpen(false)}
              style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', cursor: 'pointer', padding: 8, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
          <div style={{ padding: '32px 24px', display: 'flex', flexDirection: 'column', gap: 24, flex: 1 }}>
            {TABS.map(({ id, label, disabled }) => {
              const isActive = activeTab === id;
              return (
                <button key={id} onClick={() => { if (!disabled) { onTabChange?.(id); setMenuOpen(false); } }}
                  style={{
                    background: 'none', border: 'none', textAlign: 'left',
                    color: isActive ? '#fff' : disabled ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.7)',
                    fontFamily: 'Helvetica Neue', fontSize: 32, fontWeight: 700, letterSpacing: '-1px',
                    padding: 0, cursor: disabled ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  }}>
                  {label}
                  {isActive && <div style={{ width: 10, height: 10, borderRadius: '50%', background: DS.accent, boxShadow: `0 0 12px ${DS.accent}` }} />}
                </button>
              );
            })}
            <div style={{ marginTop: 'auto', paddingTop: 24, paddingBottom: 24 }}>
              <button style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                background: 'linear-gradient(135deg, #FF6B00, #FF8C00)', color: '#fff', border: 'none', borderRadius: 16,
                padding: '16px', width: '100%', fontFamily: 'Helvetica Neue', fontSize: 16, fontWeight: 700,
                cursor: 'pointer', boxShadow: '0 8px 24px rgba(255,107,0,0.3)',
              }}>
                Instant Service
              </button>
            </div>
          </div>
          <style>{`@keyframes fadeIn { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: scale(1); } }`}</style>
        </div>
      )}
    </nav>
  );
}
