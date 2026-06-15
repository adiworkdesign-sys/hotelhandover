import { HOTEL_PHOTOS } from './photos';

export const HOTELS = [
  { id:1, name:"The Layar Seminyak", type:"Villa", stars:5, rating:9.4, reviews:1284, loc:"Seminyak, Bali", dist:"2.1 km dari pantai", price:1850000, was:2400000, amenities:["Pool","WiFi","Parkir","Spa"], badge:"preferred", roomsLeft:2, tag:"Editor's Choice", refundable:true, breakfast:true, img: HOTEL_PHOTOS.hotelLayar },
  { id:2, name:"Alaya Resort Ubud", type:"Resort", stars:4, rating:9.1, reviews:876, loc:"Ubud, Bali", dist:"0.8 km dari Monkey Forest", price:920000, was:1200000, amenities:["Pool","WiFi","Sarapan","Restoran"], badge:null, roomsLeft:null, tag:null, refundable:true, breakfast:true, img: HOTEL_PHOTOS.hotelAlaya },
  { id:3, name:"Kuta Beach Club Hotel", type:"Hotel", stars:4, rating:8.6, reviews:2341, loc:"Kuta, Bali", dist:"150 m dari pantai Kuta", price:480000, was:null, amenities:["Pool","WiFi","Parkir"], badge:null, roomsLeft:3, tag:null, refundable:false, breakfast:false, img: HOTEL_PHOTOS.hotelKuta },
  { id:4, name:"Sanur Paradise Plaza", type:"Hotel", stars:4, rating:8.3, reviews:1102, loc:"Sanur, Bali", dist:"0.3 km dari pantai Sanur", price:650000, was:780000, amenities:["Pool","WiFi","Sarapan","Gym"], badge:null, roomsLeft:null, tag:null, refundable:true, breakfast:true, img: HOTEL_PHOTOS.hotelSanur },
  { id:5, name:"Nusa Dua Grand Hyatt", type:"Resort", stars:5, rating:9.6, reviews:3201, loc:"Nusa Dua, Bali", dist:"Di kawasan BTDC", price:3200000, was:4100000, amenities:["Pool","WiFi","Spa","Restoran","Gym"], badge:"preferred", roomsLeft:null, tag:"Top Rated", refundable:true, breakfast:true, img: HOTEL_PHOTOS.hotelNusaDua },
  { id:6, name:"Canggu Surf Hostel", type:"Hostel", stars:2, rating:8.0, reviews:445, loc:"Canggu, Bali", dist:"0.5 km dari Batu Bolong", price:185000, was:220000, amenities:["WiFi","Pool","Dapur"], badge:null, roomsLeft:null, tag:null, refundable:false, breakfast:false, img: HOTEL_PHOTOS.hotelCanggu },
];

export const INDONESIA_CITIES = [
  'Ambon','Balikpapan','Banda Aceh','Bandar Lampung','Bandung','Banjar','Banjarbaru','Banjarmasin','Batam','Batu','Baubau','Bekasi','Bengkulu','Bima','Binjai','Bitung','Blitar','Bogor','Bontang','Bukittinggi','Cilegon','Cimahi','Cirebon','Denpasar','Depok','Dumai','Gorontalo','Gunungsitoli','Jakarta','Jambi','Jayapura','Kediri','Kendari','Kotamobagu','Kupang','Langsa','Lhokseumawe','Lubuklinggau','Madiun','Magelang','Makassar','Malang','Manado','Mataram','Medan','Metro','Mojokerto','Padang','Padang Panjang','Padangsidimpuan','Pagar Alam','Palangka Raya','Palembang','Palopo','Palu','Pangkalpinang','Parepare','Pariaman','Pasuruan','Payakumbuh','Pekalongan','Pekanbaru','Pematangsiantar','Pontianak','Prabumulih','Probolinggo','Sabang','Salatiga','Samarinda','Sawahlunto','Semarang','Serang','Sibolga','Singkawang','Solok','Sorong','Subulussalam','Sukabumi','Sungai Penuh','Surabaya','Surakarta','Tangerang','Tangerang Selatan','Tanjungbalai','Tanjungpinang','Tarakan','Tasikmalaya','Tebing Tinggi','Tegal','Ternate','Tidore Kepulauan','Tomohon','Tual','Yogyakarta',
  'Bali','Lombok','Labuan Bajo','Ubud','Kuta','Sanur','Nusa Dua','Canggu','Seminyak',
];

export const normalizeHotelSearch = (value = '') =>
  value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

export const HOTEL_SEARCH_OPTIONS = [
  ...HOTELS.map(hotel => ({
    type: 'hotel',
    icon: 'hotel',
    name: hotel.name,
    value: hotel.name,
    sub: `${hotel.type} di ${hotel.loc}`,
  })),
  ...INDONESIA_CITIES.map(city => ({
    type: 'city',
    icon: 'city',
    name: city,
    value: city,
    sub: 'Kota di Indonesia',
  })),
];
