'use client';
import React, { useState, useEffect } from 'react';
import { DS } from '../lib/ds';

/* ─── SSR-safe breakpoint ────────────────────────────── */
function useBreakpoint() {
  const [w, setW] = useState(1024);
  useEffect(() => {
    setW(window.innerWidth);
    const fn = () => setW(window.innerWidth);
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);
  return { isMobile: w < 768, isTablet: w >= 768 && w < 1024 };
}

/* ─── Types ──────────────────────────────────────────── */
interface Hotel { id: number; name: string; stars: number; img: string; loc?: string; location?: string; [key: string]: any; }
interface Room { name: string; price: number; breakfast: boolean; refundable: boolean; }
interface GuestState { rooms: number; adults: number; children: number; childAges: number[]; }
interface BookerData { title: string; name: string; dialCode: string; phone: string; email: string; guestTitle: string; guestName: string; sameAsBooker: boolean; specialRequest: string; guestPhone: string; guestCountry: string; }

interface Props {
  hotel: Hotel; room: Room;
  checkin: Date; checkout: Date; guests: GuestState;
  booker: BookerData; orderId: string;
  onDone: () => void;
}

/* ─── Helpers ────────────────────────────────────────── */
const formatDate = (d: Date | string | null | undefined) => {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
};

const formatDateShort = (d: Date | string | null | undefined) => {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
};

/* ─── Main Component ─────────────────────────────────── */
export default function ConfirmationPage({ hotel, room, checkin, checkout, guests, booker, orderId, onDone }: Props) {
  const { isMobile } = useBreakpoint();
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const h = hotel || { name: 'The Layar Seminyak', loc: 'Seminyak, Bali' };
  const r = room || { name: 'Deluxe Garden View', price: 1850000, refundable: true, breakfast: true };

  const nights = React.useMemo(() => {
    if (checkin && checkout) {
      const diff = new Date(checkout).getTime() - new Date(checkin).getTime();
      return Math.max(1, Math.round(diff / (1000 * 60 * 60 * 24)));
    }
    return 2;
  }, [checkin, checkout]);

  const roomsCount = guests?.rooms || 1;
  const adults = guests?.adults || 2;
  const subtotal = r.price * nights * roomsCount;
  const tax = Math.round(subtotal * 0.11);
  const serviceFee = Math.round(subtotal * 0.05);
  const total = subtotal + tax + serviceFee;

  const bookerName = booker ? `${booker.title} ${booker.name}`.trim() : '-';
  const guestName = booker?.sameAsBooker
    ? bookerName
    : booker ? `${booker.guestTitle} ${booker.guestName}`.trim() : '-';
  const bookerPhone = booker ? `${booker.dialCode} ${booker.phone}` : '-';
  const hotelLocation = h.loc || h.location || '-';

  const sectionTitleStyle: React.CSSProperties = {
    background: DS.n50, borderTop: `1px solid ${DS.n100}`, borderBottom: `1px solid ${DS.n100}`,
    padding: '9px 16px', fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 12,
    color: DS.dark, textTransform: 'uppercase',
  };
  const infoLabelStyle: React.CSSProperties = { fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.n400, marginBottom: 4 };
  const infoValueStyle: React.CSSProperties = { fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 13, color: DS.dark, wordBreak: 'break-word' };

  const handleDownload = async () => {
    setGeneratingPdf(true);
    try {
      const { jsPDF } = await import('jspdf');
      const pdf = new (jsPDF as any)({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const colors: Record<string, number[]> = {
        page: [245, 247, 249], white: [255, 255, 255], dark: [15, 23, 42],
        n50: [248, 250, 252], n100: [241, 245, 249], n200: [226, 232, 240],
        n400: [148, 163, 184], n500: [100, 116, 139],
        primary: [53, 107, 166], primaryLight: [232, 240, 248],
        successBg: [236, 251, 243], successText: [32, 138, 76],
        warningBg: [254, 249, 231], warningBorder: [245, 193, 7], warningText: [122, 92, 0],
      };
      const money = (v: number) => `Rp ${Number(v || 0).toLocaleString('id-ID')}`;
      const pageW = 210; const x = 10; const w = 190;
      let y = 10;
      const fillRect = (x1: number, y1: number, w1: number, h1: number, color: number[]) => {
        pdf.setFillColor(...color); pdf.rect(x1, y1, w1, h1, 'F');
      };
      const drawLine = (x1: number, y1: number, x2: number, y2: number, color = colors.n200) => {
        pdf.setDrawColor(...color); pdf.line(x1, y1, x2, y2);
      };
      const drawRect = (x1: number, y1: number, w1: number, h1: number, color = colors.n200, radius = 1.5) => {
        pdf.setDrawColor(...color); pdf.roundedRect(x1, y1, w1, h1, radius, radius, 'S');
      };
      const addText = (value: string, x1: number, y1: number, opts: { size?: number; color?: number[]; bold?: boolean; maxWidth?: number } = {}) => {
        const { size = 9, color = colors.dark, bold = false, maxWidth } = opts;
        pdf.setFont('helvetica', bold ? 'bold' : 'normal'); pdf.setFontSize(size); pdf.setTextColor(...color);
        if (maxWidth) pdf.text(pdf.splitTextToSize(String(value), maxWidth), x1, y1);
        else pdf.text(String(value), x1, y1);
      };
      const section = (label: string) => {
        fillRect(x, y, w, 7.5, colors.n50);
        drawLine(x, y, x + w, y, colors.n100);
        drawLine(x, y + 7.5, x + w, y + 7.5, colors.n100);
        addText(label.toUpperCase(), x + 3, y + 5, { size: 8, bold: true });
        y += 7.5;
      };
      const info = (label: string, value: string, x1: number, y1: number, width: number) => {
        addText(label, x1, y1, { size: 7.5, color: colors.n400 });
        addText(value || '-', x1, y1 + 4.2, { size: 8.5, bold: true, maxWidth: width });
      };

      fillRect(0, 0, pageW, 297, colors.page);
      pdf.setFillColor(...colors.white); pdf.setDrawColor(...colors.n200);
      pdf.roundedRect(x, y, w, 184, 1.8, 1.8, 'FD');

      addText('Hotel Voucher', x + 6, y + 12, { size: 17, bold: true });
      addText('Voucher Hotel', x + 6, y + 17.5, { size: 8, color: colors.n400 });
      fillRect(x + w - 58, y + 6, 52, 8, colors.primaryLight);
      addText(`Order ID: ${orderId}`, x + w - 55, y + 11.2, { size: 7.5, color: colors.primary, bold: true });
      fillRect(x + w - 22, y + 15.5, 16, 6.6, colors.successBg);
      drawRect(x + w - 22, y + 15.5, 16, 6.6, [186, 230, 202], 3.3);
      addText('Paid', x + w - 18.3, y + 20, { size: 7.5, color: colors.successText, bold: true });
      y += 25;

      section('Detail Pemesan');
      info('Nama Lengkap', bookerName, x + 6, y + 8, 46);
      info('Email', booker?.email || '-', x + 70, y + 8, 48);
      info('Nomor HP', bookerPhone, x + 142, y + 8, 40);
      y += 19;

      section('Detail Hotel');
      addText(h.name, x + 6, y + 12, { size: 13, bold: true });
      addText(hotelLocation, x + 6, y + 18, { size: 8.5, maxWidth: 120 });
      fillRect(x + w - 24, y + 6, 18, 7, colors.warningBg);
      drawRect(x + w - 24, y + 6, 18, 7, colors.warningBorder, 3.5);
      addText(`${nights} malam`, x + w - 20.5, y + 10.7, { size: 7.5, color: colors.warningText, bold: true });
      pdf.setDrawColor(...colors.primary); pdf.setLineWidth(0.8);
      pdf.line(x + 6, y + 26, x + 6, y + 39);
      pdf.line(x + 95, y + 26, x + 95, y + 39);
      pdf.setLineWidth(0.2);
      info('Check-in', formatDateShort(checkin), x + 10, y + 29, 52);
      addText('Mulai 14:00', x + 10, y + 38, { size: 7.5, color: colors.primary });
      info('Check-out', formatDateShort(checkout), x + 99, y + 29, 52);
      addText('Sebelum 12:00', x + 99, y + 38, { size: 7.5, color: colors.primary });
      y += 45;

      section('Detail Booking');
      const tableX = x + 6;
      const cols = [10, 50, 50, 46, 24];
      const heads = ['No', 'Nama Kamar', 'Tamu', 'Tamu per Kamar', 'Sarapan'];
      let cx = tableX;
      heads.forEach((head, i) => { addText(head, cx, y + 7, { size: 8, color: colors.n500, bold: true }); cx += cols[i]; });
      drawLine(tableX, y + 10, x + w - 6, y + 10);
      cx = tableX;
      ['1', r.name, guestName, `${adults} dewasa`, r.breakfast ? 'Ya' : 'Tidak'].forEach((value, i) => {
        addText(value, cx, y + 18, { size: 8, bold: i === 1 || i === 2, maxWidth: cols[i] - 2 });
        cx += cols[i];
      });
      drawLine(tableX, y + 22, x + w - 6, y + 22);
      y += 28;

      section('Detail Pembayaran');
      const leftX = x + 6; const leftW = 108;
      const rightX = x + 126; const rightW = 58;
      drawRect(leftX, y + 6, leftW, 44);
      fillRect(leftX, y + 6, leftW, 9, colors.n50);
      addText('No', leftX + 3, y + 12, { size: 7.5, bold: true, color: colors.n500 });
      addText('Deskripsi', leftX + 15, y + 12, { size: 7.5, bold: true, color: colors.n500 });
      addText('Qty', leftX + 75, y + 12, { size: 7.5, bold: true, color: colors.n500 });
      addText('Total', leftX + 96, y + 12, { size: 7.5, bold: true, color: colors.n500 });
      addText('1', leftX + 3, y + 23, { size: 8 });
      addText('Hotel', leftX + 15, y + 23, { size: 8, bold: true });
      addText(`${h.name}, ${r.name}, ${nights} malam`, leftX + 15, y + 28, { size: 7.5, color: colors.n500, maxWidth: 50 });
      addText(String(roomsCount), leftX + 76, y + 23, { size: 8, bold: true });
      addText(money(subtotal), leftX + 90, y + 23, { size: 8, bold: true });
      drawRect(rightX, y + 6, rightW, 44);
      ([['Subtotal', subtotal], ['Pajak', tax], ['Biaya layanan', serviceFee]] as [string, number][]).forEach(([label, value], i) => {
        const rowY = y + 13 + i * 9;
        addText(label, rightX + 3, rowY, { size: 8, color: colors.n500 });
        addText(money(value), rightX + 34, rowY, { size: 8, bold: true });
        drawLine(rightX, rowY + 3.5, rightX + rightW, rowY + 3.5, colors.n100);
      });
      fillRect(rightX, y + 39, rightW, 11, colors.n50);
      addText('Total Pembayaran', rightX + 3, y + 46, { size: 8, bold: true });
      addText(money(total), rightX + 33, y + 46, { size: 10, bold: true, color: colors.primary });
      y += 56;

      section('Ketentuan');
      ['Tunjukkan voucher dan identitas asli saat check-in.', 'Waktu check-in dan check-out mengikuti kebijakan hotel.'].forEach((item, i) => {
        addText(`- ${item}`, x + 8, y + 9 + i * 6, { size: 7.5, maxWidth: 78 });
      });
      [r.refundable ? 'Reservasi dapat dibatalkan sesuai batas waktu kebijakan hotel.' : 'Reservasi ini tidak dapat dibatalkan.', 'Perubahan jadwal bergantung pada ketersediaan kamar.'].forEach((item, i) => {
        addText(`- ${item}`, x + 100, y + 9 + i * 6, { size: 7.5, maxWidth: 80 });
      });

      pdf.save(`e-voucher-${orderId}.pdf`);
      setDownloaded(true);
    } finally {
      setGeneratingPdf(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: DS.surface, padding: isMobile ? '16px 12px 72px' : '32px 20px 80px' }}>
      <div style={{ maxWidth: 960, margin: '0 auto' }}>
        {/* Success banner */}
        <div style={{ background: DS.white, border: `1px solid ${DS.n100}`, borderRadius: 8, padding: isMobile ? '18px 16px' : '22px 28px', marginBottom: 18, display: 'flex', alignItems: isMobile ? 'flex-start' : 'center', flexDirection: isMobile ? 'column' : 'row', gap: 16, boxShadow: '0 6px 18px rgba(15,23,42,0.04)' }}>
          <div style={{ width: 44, height: 44, borderRadius: '50%', background: DS.successBg, color: DS.successText, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
          <div>
            <h1 style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: isMobile ? 20 : 24, color: DS.dark, margin: '0 0 4px' }}>Hotel berhasil dipesan</h1>
            <p style={{ fontFamily: 'Helvetica Neue', fontSize: 14, color: DS.n500, margin: 0, lineHeight: 1.45 }}>
              E-Voucher dan detail pembayaran telah dikirim ke <strong style={{ color: DS.dark }}>{booker?.email || 'email@example.com'}</strong>
            </p>
          </div>
        </div>

        {/* Voucher card */}
        <div style={{ background: DS.white, border: `1px solid ${DS.n200}`, borderRadius: 8, overflow: 'hidden', boxShadow: '0 8px 24px rgba(15,23,42,0.06)' }}>
          {/* Header */}
          <div style={{ padding: isMobile ? '22px 18px 18px' : '32px 32px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexDirection: isMobile ? 'column' : 'row', gap: 18, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: isMobile ? 24 : 30, color: DS.dark, marginBottom: 4 }}>Hotel Voucher</div>
              <div style={{ fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.n400, fontStyle: 'italic' }}>Voucher Hotel</div>
            </div>
            <div style={{ textAlign: isMobile ? 'left' : 'right', width: isMobile ? '100%' : 'auto' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', background: DS.primaryLight, color: DS.primary, borderRadius: 6, padding: '9px 14px', fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 13, marginBottom: 10 }}>
                Order ID: {orderId}
              </div>
              <div>
                <span style={{ display: 'inline-flex', background: DS.successBg, color: DS.successText, border: `1px solid ${DS.success}33`, borderRadius: 999, padding: '5px 10px', fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 12 }}>
                  Paid
                </span>
              </div>
            </div>
          </div>

          {/* Detail Pemesan */}
          <div style={sectionTitleStyle}>Detail Pemesan</div>
          <div style={{ padding: isMobile ? '16px 18px 18px' : '18px 32px 20px', display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, minmax(0, 1fr))', gap: isMobile ? 14 : 28 }}>
            <div><div style={infoLabelStyle}>Nama Lengkap</div><div style={infoValueStyle}>{bookerName}</div></div>
            <div><div style={infoLabelStyle}>Email</div><div style={infoValueStyle}>{booker?.email || '-'}</div></div>
            <div><div style={infoLabelStyle}>Nomor HP</div><div style={infoValueStyle}>{bookerPhone}</div></div>
          </div>

          {/* Detail Hotel */}
          <div style={sectionTitleStyle}>Detail Hotel</div>
          <div style={{ padding: isMobile ? '18px' : '22px 32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 24, marginBottom: 22, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 22, color: DS.dark, marginBottom: 6 }}>{h.name}</div>
                <div style={{ fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.n600, lineHeight: 1.5, maxWidth: 560 }}>{hotelLocation}</div>
              </div>
              <div style={{ fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 13, color: DS.warningText, background: DS.warningBg, border: `1px solid ${DS.warning}`, borderRadius: 999, padding: '6px 12px' }}>
                {nights} malam
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: isMobile ? 16 : 36 }}>
              <div style={{ borderLeft: `4px solid ${DS.primary}`, paddingLeft: 12 }}>
                <div style={infoLabelStyle}>Check-in</div>
                <div style={infoValueStyle}>{formatDate(checkin)}</div>
                <div style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.primary, marginTop: 4 }}>Mulai 14:00</div>
              </div>
              <div style={{ borderLeft: `4px solid ${DS.primary}`, paddingLeft: 12 }}>
                <div style={infoLabelStyle}>Check-out</div>
                <div style={infoValueStyle}>{formatDate(checkout)}</div>
                <div style={{ fontFamily: 'Helvetica Neue', fontSize: 12, color: DS.primary, marginTop: 4 }}>Sebelum 12:00</div>
              </div>
            </div>
          </div>

          {/* Detail Booking */}
          <div style={sectionTitleStyle}>Detail Booking</div>
          <div style={{ padding: isMobile ? '0 18px 18px' : '0 32px 20px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.dark }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${DS.n200}` }}>
                  {['No', 'Nama Kamar', 'Tamu', 'Tamu per Kamar', 'Sarapan'].map(label => (
                    <th key={label} style={{ textAlign: 'left', padding: '13px 12px', fontWeight: 700, color: DS.n600 }}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: `1px solid ${DS.n200}` }}>
                  <td style={{ padding: '13px 12px' }}>1</td>
                  <td style={{ padding: '13px 12px', fontWeight: 700 }}>{r.name}</td>
                  <td style={{ padding: '13px 12px', fontWeight: 700 }}>{guestName}</td>
                  <td style={{ padding: '13px 12px' }}>{adults} dewasa</td>
                  <td style={{ padding: '13px 12px' }}>{r.breakfast ? 'Ya' : 'Tidak'}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Detail Pembayaran */}
          <div style={sectionTitleStyle}>Detail Pembayaran</div>
          <div style={{ padding: isMobile ? '18px 18px 24px' : '20px 32px 32px', display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'minmax(0, 1fr) 320px', gap: isMobile ? 16 : 28, alignItems: 'start' }}>
            <div style={{ border: `1px solid ${DS.n200}`, borderRadius: 6, overflow: 'hidden', minHeight: 132 }}>
              <div style={{ overflowX: 'auto' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '52px 1fr 72px 132px', minWidth: 360, background: DS.n50, borderBottom: `1px solid ${DS.n200}`, fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 12, color: DS.n600 }}>
                  {['No', 'Deskripsi', 'Qty', 'Total'].map((label, i) => (
                    <div key={label} style={{ padding: '10px 8px', textAlign: i >= 2 ? (i === 3 ? 'right' : 'center') : 'left' }}>{label}</div>
                  ))}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '52px 1fr 72px 132px', minWidth: 360, fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.dark }}>
                  <div style={{ padding: '12px 8px' }}>1</div>
                  <div style={{ padding: '12px 8px' }}><strong>Hotel</strong><div style={{ color: DS.n500, marginTop: 4 }}>{h.name}, {r.name}, {nights} malam</div></div>
                  <div style={{ padding: '12px 8px', textAlign: 'center' }}>{roomsCount}</div>
                  <div style={{ padding: '12px 8px', textAlign: 'right' }}>Rp {subtotal.toLocaleString('id-ID')}</div>
                </div>
              </div>
            </div>
            <div style={{ border: `1px solid ${DS.n200}`, borderRadius: 6, overflow: 'hidden', fontFamily: 'Helvetica Neue', fontSize: 13 }}>
              {([['Subtotal', subtotal], ['Pajak', tax], ['Biaya layanan', serviceFee]] as [string, number][]).map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '12px 14px', borderBottom: `1px solid ${DS.n100}` }}>
                  <span style={{ color: DS.n600 }}>{label}</span>
                  <strong style={{ color: DS.dark }}>Rp {Number(value).toLocaleString('id-ID')}</strong>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '16px 14px', background: DS.n50 }}>
                <span style={{ fontWeight: 700, color: DS.dark }}>Total Pembayaran</span>
                <strong style={{ color: DS.primary, fontSize: 16 }}>Rp {total.toLocaleString('id-ID')}</strong>
              </div>
            </div>
          </div>

          {/* Ketentuan */}
          <div style={sectionTitleStyle}>Ketentuan</div>
          <div style={{ padding: isMobile ? '18px 18px 24px' : '20px 32px 30px', display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: isMobile ? 0 : 32, fontFamily: 'Helvetica Neue', fontSize: 13, color: DS.n700, lineHeight: 1.7 }}>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              <li>Tunjukkan voucher dan identitas asli saat check-in.</li>
              <li>Waktu check-in dan check-out mengikuti kebijakan hotel.</li>
            </ul>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              <li>{r.refundable ? 'Reservasi dapat dibatalkan sesuai batas waktu kebijakan hotel.' : 'Reservasi ini tidak dapat dibatalkan.'}</li>
              <li>Perubahan jadwal bergantung pada ketersediaan kamar.</li>
            </ul>
          </div>
        </div>

        {/* Action buttons */}
        <div style={{ marginTop: isMobile ? 20 : 32, display: 'flex', gap: 12, justifyContent: 'center', flexDirection: isMobile ? 'column' : 'row', flexWrap: 'wrap' }}>
          <button onClick={handleDownload} disabled={generatingPdf}
            style={{ width: isMobile ? '100%' : 'auto', padding: '14px 28px', borderRadius: 999, border: `1.5px solid ${DS.primary}`, background: DS.white, color: DS.primary, cursor: generatingPdf ? 'not-allowed' : 'pointer', opacity: generatingPdf ? 0.7 : 1, fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 14 }}>
            {generatingPdf ? 'Menyiapkan PDF...' : downloaded ? 'E-Voucher Tersimpan ✓' : 'Unduh E-Voucher'}
          </button>
          <button onClick={onDone}
            style={{ width: isMobile ? '100%' : 'auto', padding: '14px 28px', borderRadius: 999, border: 'none', background: DS.accent, color: DS.white, cursor: 'pointer', fontFamily: 'Helvetica Neue', fontWeight: 700, fontSize: 14, boxShadow: `0 4px 16px rgba(53,107,166,0.24)` }}
            onMouseEnter={e => (e.currentTarget.style.background = DS.primaryDark)}
            onMouseLeave={e => (e.currentTarget.style.background = DS.accent)}>
            Selesai & Ke Beranda
          </button>
        </div>
      </div>
    </div>
  );
}
