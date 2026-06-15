'use client';
import React, { useState, useCallback } from 'react';
import { DS } from '../lib/ds';
import { HOTELS } from '../lib/hotels';
import { createOrderId } from '../lib/orderId';
import HotelSearchPage from '../pages/HotelSearchPage';
import HotelResultsPage from '../pages/HotelResultsPage';
import HotelDetailPage from '../pages/HotelDetailPage';
import BookingFormPage from '../pages/BookingFormPage';
import PaymentPage from '../pages/PaymentPage';
import ConfirmationPage from '../pages/ConfirmationPage';

type HotelPage = 'search' | 'results' | 'detail' | 'booking' | 'payment' | 'confirmation';

interface GuestState { rooms: number; adults: number; children: number; childAges: number[]; }
interface SearchParams { dest: string; checkin: Date; checkout: Date; guests: GuestState; }
interface Room { name: string; price: number; breakfast: boolean; refundable: boolean; }
interface BookerData {
  title: string; name: string;
  dialCode: string; phone: string; email: string;
  guestTitle: string; guestName: string;
  sameAsBooker: boolean; specialRequest: string; guestPhone: string; guestCountry: string;
}

const HOTEL_STEPS: Record<HotelPage, { label: string; step: number }> = {
  search:       { label: 'Cari Hotel',       step: 0 },
  results:      { label: 'Pilih Hotel',       step: 1 },
  detail:       { label: 'Detail Hotel',      step: 2 },
  booking:      { label: 'Data Pemesan',      step: 3 },
  payment:      { label: 'Pembayaran',        step: 4 },
  confirmation: { label: 'E-Tiket',           step: 5 },
};

const STEPS = ['Cari Hotel', 'Hasil Pencarian', 'Detail Hotel', 'Pemesanan', 'Pembayaran', 'E-Voucher'];
const SUCCESS = '#2ECC71';
const SUCCESS_BG = '#ECFBF3';
const SUCCESS_TEXT = '#208A4C';

function Breadcrumb({ page }: { page: HotelPage }) {
  const current = HOTEL_STEPS[page].step;
  if (page === 'search') return null;
  return (
    <div className="breadcrumb-nav hide-scrollbar" style={{
      background: DS.white, borderBottom: `1px solid ${DS.n100}`,
      padding: '0 80px', height: 52,
      display: 'flex', alignItems: 'center', gap: 6,
      overflowX: 'auto', whiteSpace: 'nowrap',
      position: 'sticky', top: 0, zIndex: 90,
    }}>
      <style>{`.hide-scrollbar::-webkit-scrollbar { display: none; }`}</style>
      {STEPS.map((step, i) => {
        const isActive = i === current;
        const isDone = i < current;
        const dotBg = isDone ? SUCCESS_BG : isActive ? DS.primary : DS.n50;
        const dotColor = isDone ? SUCCESS_TEXT : isActive ? DS.white : DS.n600;
        const dotBorder = isDone ? SUCCESS : isActive ? DS.primary : DS.n200;
        const labelColor = isActive ? DS.n900 : isDone ? SUCCESS_TEXT : DS.n600;
        const connectorColor = i < current ? SUCCESS : DS.n300;
        return (
          <div key={step} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 20, height: 20, borderRadius: '50%', background: dotBg, border: `1px solid ${dotBorder}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: dotColor, fontWeight: 700, fontFamily: 'Helvetica Neue', flexShrink: 0 }}>
                {isDone ? '✓' : i + 1}
              </div>
              <span style={{ fontFamily: 'Helvetica Neue', fontWeight: isActive ? 700 : 500, fontSize: 12, color: labelColor }}>{step}</span>
            </div>
            {i < STEPS.length - 1 && (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M9 18l6-6-6-6" stroke={connectorColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function Home() {
  const [page, setPage] = useState<HotelPage>('search');
  const [search, setSearch] = useState<SearchParams | null>(null);
  const [hotel, setHotel] = useState<any>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [booker, setBooker] = useState<BookerData | null>(null);
  const [orderId] = useState(() => createOrderId('hotel', new Date()));

  const navigate = useCallback((p: HotelPage) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const defaultGuests: GuestState = { rooms: 1, adults: 2, children: 0, childAges: [] };
  const currentSearch = search || { dest: '', checkin: new Date(), checkout: new Date(Date.now() + 86400000), guests: defaultGuests };

  return (
    <>
<div className="app-shell">
        <Breadcrumb page={page} />

        {page === 'search' && (
          <HotelSearchPage
            onSearch={params => {
              setSearch({
                dest: params.destination,
                checkin: params.checkIn || new Date(),
                checkout: params.checkOut || new Date(Date.now() + 86400000),
                guests: { rooms: params.rooms, adults: params.adults, children: params.children, childAges: params.childAges },
              });
              navigate('results');
            }}
          />
        )}

        {page === 'results' && (
          <HotelResultsPage
            dest={currentSearch.dest}
            checkin={currentSearch.checkin}
            checkout={currentSearch.checkout}
            guests={currentSearch.guests}
            onBack={() => navigate('search')}
            onSelectHotel={h => {
              setHotel(h);
              navigate('detail');
            }}
          />
        )}

        {page === 'detail' && hotel && (
          <HotelDetailPage
            hotel={hotel}
            checkin={currentSearch.checkin}
            checkout={currentSearch.checkout}
            guests={currentSearch.guests}
            onBack={() => navigate('results')}
            onBook={r => {
              setRoom(r);
              navigate('booking');
            }}
          />
        )}

        {page === 'booking' && hotel && room && (
          <BookingFormPage
            hotel={hotel}
            room={room}
            checkin={currentSearch.checkin}
            checkout={currentSearch.checkout}
            guests={currentSearch.guests}
            onBack={() => navigate('detail')}
            onContinue={b => {
              setBooker(b);
              navigate('payment');
            }}
          />
        )}

        {page === 'payment' && hotel && room && booker && (
          <PaymentPage
            hotel={hotel}
            room={room}
            checkin={currentSearch.checkin}
            checkout={currentSearch.checkout}
            guests={currentSearch.guests}
            booker={booker}
            orderId={orderId}
            onBack={() => navigate('booking')}
            onPaid={() => navigate('confirmation')}
          />
        )}

        {page === 'confirmation' && hotel && room && booker && (
          <ConfirmationPage
            hotel={hotel}
            room={room}
            checkin={currentSearch.checkin}
            checkout={currentSearch.checkout}
            guests={currentSearch.guests}
            booker={booker}
            orderId={orderId}
            onDone={() => {
              setPage('search');
              setSearch(null);
              setHotel(null);
              setRoom(null);
              setBooker(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </div>
    </>
  );
}
